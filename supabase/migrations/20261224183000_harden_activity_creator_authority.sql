-- ============================================================================
-- PROPOSED MIGRATION — NOT YET APPLIED TO REMOTE SUPABASE
-- File: 20261224183000_harden_activity_creator_authority.sql
--
-- Purpose:
--   1. Enforce server-side creator/supervisor authority on `public.activities`
--      via BEFORE INSERT / BEFORE UPDATE trigger AND SECURITY DEFINER RPCs
--      deriving identity strictly from `auth.uid()` and `public.profiles`.
--   2. Preserve original creator/supervisor during ordinary edits (both admin
--      and organizer accounts).
--   3. Restrict organizer reassignment strictly to active, approved admins via
--      the dedicated `public.assign_activity_organizer` RPC.
--   4. Block any NEW Base64 `data:` URLs from being stored in `cover_image_url`
--      (using NOT VALID so existing legacy rows stay readable until migrated).
--   5. Preserve existing RLS policies and publication/approval workflows.
--
-- IMPORTANT:
--   - This repository did not contain any prior `supabase/migrations/*.sql`
--     files. Before applying this migration, review your deployed schema,
--     existing `activities` triggers, RLS policies, and any existing
--     `save_activity` function definitions in the Supabase Dashboard.
--   - Do NOT apply blindly over an existing incompatible `save_activity`
--     signature without checking dependent callers.
-- ============================================================================

-- 1. Prevent NEW Base64 data URLs in cover_image_url (leaves legacy rows intact)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'activities_no_base64_cover_image'
      AND conrelid = 'public.activities'::regclass
  ) THEN
    ALTER TABLE public.activities
      ADD CONSTRAINT activities_no_base64_cover_image
      CHECK (
        cover_image_url IS NULL
        OR cover_image_url !~* '^\s*data:'
      ) NOT VALID;
  END IF;
END;
$$;

-- 2. Defense-in-depth trigger: enforce creator authority, supervisor immutability,
--    and read-only participants_count even on direct PostgREST inserts/updates.
CREATE OR REPLACE FUNCTION public.enforce_activity_creator_authority()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid;
  v_profile record;
  v_meta jsonb;
  v_sup_json jsonb;
  v_allow_reassign boolean;
  v_allow_count_update boolean;
BEGIN
  -- Allow trusted postgres/service maintenance migrations when no JWT uid exists.
  v_uid := auth.uid();
  IF v_uid IS NULL AND current_setting('role', true) IN ('service_role', 'postgres') THEN
    RETURN NEW;
  END IF;

  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to modify activities.'
      USING ERRCODE = '42501';
  END IF;

  SELECT id, full_name, email, role, auth_status, membership_status
    INTO v_profile
    FROM public.profiles
   WHERE id = v_uid;

  IF NOT FOUND
     OR v_profile.auth_status <> 'active'
     OR v_profile.membership_status <> 'approved'
     OR v_profile.role NOT IN ('organizer', 'admin') THEN
    RAISE EXCEPTION 'Active approved organizer or admin account required.'
      USING ERRCODE = '42501';
  END IF;

  v_meta := COALESCE(
    CASE
      WHEN jsonb_typeof(NEW.description::jsonb) = 'object' THEN NEW.description::jsonb
      ELSE '{}'::jsonb
    END,
    '{}'::jsonb
  );

  IF TG_OP = 'INSERT' THEN
    -- ALWAYS derive creator/supervisor strictly from auth.uid() (both admin & organizer).
    NEW.organizer_id := v_uid;
    NEW.participants_count := 0;

    v_sup_json := jsonb_build_object(
      'ar', COALESCE(NULLIF(trim(v_profile.full_name), ''), v_profile.email, 'مشرف النشاط'),
      'en', COALESCE(NULLIF(trim(v_profile.full_name), ''), v_profile.email, 'Activity Supervisor')
    );

    v_meta := jsonb_set(v_meta, '{supervisor}', v_sup_json, true);
    v_meta := jsonb_set(
      v_meta,
      '{supervisorEmail}',
      COALESCE(to_jsonb(NULLIF(trim(v_profile.email), '')), 'null'::jsonb),
      true
    );
    NEW.description := v_meta;

    -- Organizers cannot self-publish directly.
    IF v_profile.role <> 'admin' AND NEW.status NOT IN ('draft', 'pending_approval') THEN
      NEW.status := 'pending_approval';
    END IF;

    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    v_allow_reassign := COALESCE(current_setting('app.allow_organizer_reassign', true), '') = 'true';
    v_allow_count_update := COALESCE(current_setting('app.allow_participant_count_update', true), '') = 'true';

    -- Preserve participants_count unless updated by enrollment trigger/RPC.
    IF NOT v_allow_count_update THEN
      NEW.participants_count := OLD.participants_count;
    END IF;

    -- Preserve original creator/supervisor unless executing explicit admin reassignment.
    IF NOT v_allow_reassign THEN
      NEW.organizer_id := OLD.organizer_id;

      IF OLD.description IS NOT NULL AND jsonb_typeof(OLD.description::jsonb) = 'object' THEN
        IF (OLD.description::jsonb) ? 'supervisor' THEN
          v_meta := jsonb_set(v_meta, '{supervisor}', (OLD.description::jsonb)->'supervisor', true);
        ELSE
          v_meta := v_meta - 'supervisor';
        END IF;

        IF (OLD.description::jsonb) ? 'supervisorEmail' THEN
          v_meta := jsonb_set(v_meta, '{supervisorEmail}', (OLD.description::jsonb)->'supervisorEmail', true);
        ELSE
          v_meta := v_meta - 'supervisorEmail';
        END IF;
      END IF;
      NEW.description := v_meta;
    END IF;

    -- Organizers cannot alter publication status to published/archived directly.
    IF v_profile.role <> 'admin' THEN
      IF NEW.organizer_id IS DISTINCT FROM v_uid THEN
        RAISE EXCEPTION 'Organizers can only edit their own activities.'
          USING ERRCODE = '42501';
      END IF;
      IF NEW.status IS DISTINCT FROM OLD.status
         AND NOT (OLD.status IN ('draft', 'rejected') AND NEW.status IN ('draft', 'pending_approval')) THEN
        RAISE EXCEPTION 'Organizers cannot directly change publication status.'
          USING ERRCODE = '42501';
      END IF;
    END IF;

    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_activity_creator_authority ON public.activities;
CREATE TRIGGER trg_enforce_activity_creator_authority
  BEFORE INSERT OR UPDATE ON public.activities
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_activity_creator_authority();

-- 3. Dedicated admin-only organizer reassignment RPC
CREATE OR REPLACE FUNCTION public.assign_activity_organizer(
  p_activity_id uuid,
  p_new_organizer_id uuid
)
RETURNS public.activities
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_uid uuid;
  v_actor record;
  v_target record;
  v_existing public.activities%ROWTYPE;
  v_meta jsonb;
  v_updated public.activities%ROWTYPE;
BEGIN
  v_actor_uid := auth.uid();
  IF v_actor_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.'
      USING ERRCODE = '42501';
  END IF;

  SELECT id, role, auth_status, membership_status
    INTO v_actor
    FROM public.profiles
   WHERE id = v_actor_uid;

  IF NOT FOUND
     OR v_actor.role <> 'admin'
     OR v_actor.auth_status <> 'active'
     OR v_actor.membership_status <> 'approved' THEN
    RAISE EXCEPTION 'Only active, approved admins can reassign activity organizers.'
      USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_existing
    FROM public.activities
   WHERE id = p_activity_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Activity not found.'
      USING ERRCODE = 'P0002';
  END IF;

  v_meta := COALESCE(
    CASE
      WHEN jsonb_typeof(v_existing.description::jsonb) = 'object' THEN v_existing.description::jsonb
      ELSE '{}'::jsonb
    END,
    '{}'::jsonb
  );

  IF p_new_organizer_id IS NULL THEN
    v_meta := jsonb_set(
      v_meta,
      '{supervisor}',
      jsonb_build_object('ar', 'لجنة الإشراف — نادي إرث', 'en', 'Club Supervision Committee'),
      true
    );
    v_meta := jsonb_set(v_meta, '{supervisorEmail}', 'null'::jsonb, true);
  ELSE
    SELECT id, full_name, email, role, auth_status, membership_status
      INTO v_target
      FROM public.profiles
     WHERE id = p_new_organizer_id;

    IF NOT FOUND
       OR v_target.auth_status <> 'active'
       OR v_target.membership_status <> 'approved'
       OR v_target.role NOT IN ('organizer', 'admin') THEN
      RAISE EXCEPTION 'Target organizer must be an active, approved organizer or admin account.'
        USING ERRCODE = '22023';
    END IF;

    v_meta := jsonb_set(
      v_meta,
      '{supervisor}',
      jsonb_build_object(
        'ar', COALESCE(NULLIF(trim(v_target.full_name), ''), v_target.email),
        'en', COALESCE(NULLIF(trim(v_target.full_name), ''), v_target.email)
      ),
      true
    );
    v_meta := jsonb_set(
      v_meta,
      '{supervisorEmail}',
      COALESCE(to_jsonb(NULLIF(trim(v_target.email), '')), 'null'::jsonb),
      true
    );
  END IF;

  -- Scoped strictly to this transaction via SET LOCAL semantics (is_local = true).
  PERFORM set_config('app.allow_organizer_reassign', 'true', true);

  UPDATE public.activities
     SET organizer_id = p_new_organizer_id,
         description = v_meta,
         updated_at = now()
   WHERE id = p_activity_id
   RETURNING * INTO v_updated;

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.assign_activity_organizer(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assign_activity_organizer(uuid, uuid) TO authenticated;

-- 4. Server-authoritative save_activity RPC (ignores any client-supplied creator/supervisor)
--    NOTE: Check whether your deployed project already has a `public.save_activity`
--    with a different parameter list before applying.
CREATE OR REPLACE FUNCTION public.save_activity(
  p_activity_id uuid,
  p_title text,
  p_summary text,
  p_description jsonb,
  p_category text,
  p_cover_image_url text,
  p_status text,
  p_capacity integer,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_registration_ends_at timestamptz,
  p_location text
)
RETURNS public.activities
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid;
  v_profile record;
  v_safe_status text;
  v_clean_cover text;
  v_sanitized_meta jsonb;
  v_existing public.activities%ROWTYPE;
  v_result public.activities%ROWTYPE;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.'
      USING ERRCODE = '42501';
  END IF;

  SELECT id, full_name, email, role, auth_status, membership_status
    INTO v_profile
    FROM public.profiles
   WHERE id = v_uid;

  IF NOT FOUND
     OR v_profile.auth_status <> 'active'
     OR v_profile.membership_status <> 'approved'
     OR v_profile.role NOT IN ('organizer', 'admin') THEN
    RAISE EXCEPTION 'Active approved organizer or admin account required.'
      USING ERRCODE = '42501';
  END IF;

  v_clean_cover := NULLIF(trim(COALESCE(p_cover_image_url, '')), '');
  IF v_clean_cover IS NOT NULL AND v_clean_cover ~* '^\s*data:' THEN
    RAISE EXCEPTION 'Base64 data URLs are not allowed in cover_image_url. Upload to Storage.'
      USING ERRCODE = '22023';
  END IF;

  IF p_capacity IS NULL OR p_capacity < 1 OR p_capacity > 2000 THEN
    RAISE EXCEPTION 'Capacity must be between 1 and 2000.'
      USING ERRCODE = '22023';
  END IF;

  -- Strip any untrusted creator/supervisor keys supplied in JSONB.
  v_sanitized_meta := COALESCE(p_description, '{}'::jsonb)
    - 'supervisor'
    - 'supervisorEmail'
    - 'organizerId'
    - 'organizer_id';

  IF p_activity_id IS NULL THEN
    -- CREATE: bind strictly to auth.uid() (enforced here AND by BEFORE INSERT trigger).
    IF v_profile.role = 'admin' THEN
      v_safe_status := CASE
        WHEN p_status IN ('draft', 'pending_approval', 'published', 'rejected', 'archived')
          THEN p_status
        ELSE 'published'
      END;
    ELSE
      v_safe_status := CASE
        WHEN p_status = 'draft' THEN 'draft'
        ELSE 'pending_approval'
      END;
    END IF;

    INSERT INTO public.activities (
      organizer_id,
      title,
      summary,
      description,
      category,
      cover_image_url,
      status,
      capacity,
      starts_at,
      ends_at,
      registration_ends_at,
      location
    ) VALUES (
      v_uid,
      p_title,
      p_summary,
      v_sanitized_meta,
      p_category,
      v_clean_cover,
      v_safe_status,
      p_capacity,
      p_starts_at,
      p_ends_at,
      p_registration_ends_at,
      p_location
    )
    RETURNING * INTO v_result;

    RETURN v_result;
  END IF;

  -- UPDATE: preserve original creator/supervisor strictly.
  SELECT * INTO v_existing
    FROM public.activities
   WHERE id = p_activity_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Activity not found.'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_profile.role <> 'admin' THEN
    IF v_existing.organizer_id IS DISTINCT FROM v_uid THEN
      RAISE EXCEPTION 'Organizers can only edit their own activities.'
        USING ERRCODE = '42501';
    END IF;
    IF v_existing.status NOT IN ('draft', 'rejected') THEN
      RAISE EXCEPTION 'Published or pending activities require an admin edit request.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  UPDATE public.activities
     SET title = p_title,
         summary = p_summary,
         description = v_sanitized_meta,
         category = p_category,
         cover_image_url = v_clean_cover,
         capacity = GREATEST(v_existing.participants_count, p_capacity),
         starts_at = p_starts_at,
         ends_at = p_ends_at,
         registration_ends_at = p_registration_ends_at,
         location = p_location,
         updated_at = now()
   WHERE id = p_activity_id
   RETURNING * INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.save_activity(
  uuid, text, text, jsonb, text, text, text, integer, timestamptz, timestamptz, timestamptz, text
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_activity(
  uuid, text, text, jsonb, text, text, text, integer, timestamptz, timestamptz, timestamptz, text
) TO authenticated;
