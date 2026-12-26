-- ============================================================================
-- PROPOSED MIGRATION — NOT YET APPLIED TO REMOTE SUPABASE
-- File: 20261224183100_create_activity_images_storage.sql
--
-- Purpose:
--   Create a controlled Supabase Storage bucket (`activity-images`) for
--   activity cover images so no large Base64 blobs are stored in Postgres.
--
-- Access model:
--   - `public = true`: Published activity images can be rendered cleanly for
--     visitors via `/storage/v1/object/public/activity-images/<uid>/<file>`
--     without signed-URL round trips.
--   - Directory listing (`SELECT` on `storage.objects`) is restricted to the
--     authenticated file owner or active, approved admins (prevents anonymous
--     bucket enumeration).
--   - `INSERT`: Only active, approved `organizer` or `admin` users, strictly
--     scoped to their own `{auth.uid()}/` folder prefix.
--   - `UPDATE` / `DELETE`: Only the file owner (within `{auth.uid()}/`) or an
--     active, approved `admin`.
--   - Limits: 2 MB max file size, PNG / JPEG / WebP MIME types only (no SVG).
--
-- PRIVATE BUCKET ALTERNATIVE:
--   If draft activity images must remain unreadable before publication even to
--   someone who guesses a UUID filename, change `public` below from `true` to
--   `false`, allow `SELECT` on `storage.objects` only for published activity
--   references + owner + admin, and switch the client helper to batch
--   `createSignedUrls()`.
-- ============================================================================

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'activity-images',
  'activity-images',
  true,
  2097152,
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- SELECT on storage.objects: owner or active approved admin only (blocks anon listing)
DROP POLICY IF EXISTS "activity_images_select_owner_or_admin" ON storage.objects;
CREATE POLICY "activity_images_select_owner_or_admin"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'activity-images'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'admin'
        AND p.auth_status = 'active'
        AND p.membership_status = 'approved'
    )
  )
);

-- INSERT: active approved organizer or admin, strictly into own UID folder
DROP POLICY IF EXISTS "activity_images_insert_own_folder" ON storage.objects;
CREATE POLICY "activity_images_insert_own_folder"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'activity-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role IN ('organizer', 'admin')
      AND p.auth_status = 'active'
      AND p.membership_status = 'approved'
  )
);

-- UPDATE: owner within own folder OR active approved admin
DROP POLICY IF EXISTS "activity_images_update_owner_or_admin" ON storage.objects;
CREATE POLICY "activity_images_update_owner_or_admin"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'activity-images'
  AND (
    (
      (storage.foldername(name))[1] = auth.uid()::text
      AND EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.role IN ('organizer', 'admin')
          AND p.auth_status = 'active'
          AND p.membership_status = 'approved'
      )
    )
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'admin'
        AND p.auth_status = 'active'
        AND p.membership_status = 'approved'
    )
  )
)
WITH CHECK (
  bucket_id = 'activity-images'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'admin'
        AND p.auth_status = 'active'
        AND p.membership_status = 'approved'
    )
  )
);

-- DELETE: owner within own folder OR active approved admin
DROP POLICY IF EXISTS "activity_images_delete_owner_or_admin" ON storage.objects;
CREATE POLICY "activity_images_delete_owner_or_admin"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'activity-images'
  AND (
    (
      (storage.foldername(name))[1] = auth.uid()::text
      AND EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.role IN ('organizer', 'admin')
          AND p.auth_status = 'active'
          AND p.membership_status = 'approved'
      )
    )
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'admin'
        AND p.auth_status = 'active'
        AND p.membership_status = 'approved'
    )
  )
);
