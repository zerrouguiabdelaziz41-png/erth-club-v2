import { describe, expect, it } from 'bun:test';
import {
  buildCreateActivityPayload,
  buildUpdateActivityPayload,
  assignActivityOrganizerInSupabase,
  mapActivityRowToDomain,
  type ActivityDbRow,
} from '../src/services/activitySupabase';
import {
  ACTIVITY_IMAGES_BUCKET,
  MAX_ACTIVITY_IMAGE_BYTES,
  buildActivityImagePath,
  isBase64DataUrl,
  isSafeActivityImageRefForWrite,
  isSafeStoragePath,
  resolveActivityImageUrl,
  validateActivityImageFile,
} from '../src/services/activityStorage';
import type { ActivityProposedChanges, AuthUser, ClubActivity } from '../src/types';

/**
 * CLIENT-SIDE SECURITY HARDENING UNIT TESTS
 * ---------------------------------------------------------------------------
 * IMPORTANT: These tests verify CLIENT-SIDE payload construction, tampering
 * rejection, role gating, and Storage path validation ONLY.
 * They do NOT verify deployed Postgres triggers, RLS policies, or RPC SQL
 * bodies on the remote Supabase project.
 */

const ADMIN_ID = '11111111-1111-4111-8111-111111111111';
const ORGANIZER_A_ID = '22222222-2222-4222-8222-222222222222';
const ORGANIZER_B_ID = '33333333-3333-4333-8333-333333333333';
const MEMBER_ID = '44444444-4444-4444-8444-444444444444';
const ACTIVITY_ID = '55555555-5555-4555-8555-555555555555';

function makeActor(overrides: Partial<AuthUser>): AuthUser {
  return {
    id: ORGANIZER_A_ID,
    email: 'org-a@erth.club',
    fullName: 'Organizer Alpha',
    passwordHash: '',
    passwordSalt: '',
    authStatus: 'active',
    role: 'organizer',
    membershipStatus: 'approved',
    createdAt: '2026/01/01',
    updatedAt: '2026/01/01',
    ...overrides,
  };
}

function makeExistingActivity(overrides: Partial<ClubActivity> = {}): ClubActivity {
  return {
    id: ACTIVITY_ID,
    organizerId: ORGANIZER_A_ID,
    category: 'cultural',
    title: { ar: 'نادي القراءة', en: 'Reading Club' },
    description: { ar: 'وصف النشاط الأصلي', en: 'Original activity description' },
    schedule: { ar: 'كل السبت • 10:00', en: 'Every Saturday • 10:00' },
    dateRange: '2026/12/24 - 2027/01/24',
    supervisor: { ar: 'Organizer Alpha', en: 'Organizer Alpha' },
    supervisorEmail: 'org-a@erth.club',
    participantsCount: 12,
    capacity: 40,
    image: '',
    location: { ar: 'مقر النادي', en: 'Club HQ' },
    status: 'active',
    publicationStatus: 'draft',
    ...overrides,
  };
}

function makeProposedChanges(
  overrides: Partial<ActivityProposedChanges> = {}
): ActivityProposedChanges {
  return {
    title: { ar: 'نادي القراءة المحدث', en: 'Updated Reading Club' },
    category: 'cultural',
    description: { ar: 'وصف محدث', en: 'Updated description' },
    schedule: { ar: 'كل السبت • 11:00', en: 'Every Saturday • 11:00' },
    dateRange: '2026/12/24 - 2027/02/01',
    location: { ar: 'مقر النادي', en: 'Club HQ' },
    capacity: 45,
    image: '',
    ...overrides,
  };
}

describe('Activity Security Hardening (Client-Side Unit Tests)', () => {
  describe('1. Creator identity tampering prevention on CREATE', () => {
    it('strips spoofed organizerId/supervisor/supervisorEmail for Organizer accounts', () => {
      const organizer = makeActor({
        id: ORGANIZER_A_ID,
        role: 'organizer',
        email: 'org-a@erth.club',
        fullName: 'Organizer Alpha',
      });

      const res = buildCreateActivityPayload(
        {
          ...makeExistingActivity(),
          // Attempted identity spoofing:
          organizerId: ORGANIZER_B_ID,
          supervisor: { ar: 'Impersonated Admin', en: 'Impersonated Admin' },
          supervisorEmail: 'admin@erth.club',
          publicationStatus: 'published', // Attempted self-publish
        },
        organizer
      );

      expect(res.ok).toBe(true);
      if (!res.ok) return;

      expect(res.payload.organizer_id).toBe(ORGANIZER_A_ID);
      expect(res.payload.status).toBe('pending_approval');
      expect('participants_count' in res.payload).toBe(false);

      const meta = res.payload.description as Record<string, unknown>;
      expect(meta.supervisor).toEqual({ ar: 'Organizer Alpha', en: 'Organizer Alpha' });
      expect(meta.supervisorEmail).toBe('org-a@erth.club');
    });

    it('binds creator strictly to authenticated Admin on CREATE (no spoofed supervisor override)', () => {
      const admin = makeActor({
        id: ADMIN_ID,
        role: 'admin',
        email: 'admin@erth.club',
        fullName: 'Site Admin',
      });

      const res = buildCreateActivityPayload(
        {
          ...makeExistingActivity(),
          organizerId: ORGANIZER_B_ID,
          supervisor: { ar: 'Someone Else', en: 'Someone Else' },
          supervisorEmail: 'other@erth.club',
          publicationStatus: 'published',
        },
        admin
      );

      expect(res.ok).toBe(true);
      if (!res.ok) return;

      expect(res.payload.organizer_id).toBe(ADMIN_ID);
      expect(res.payload.status).toBe('published');
      expect('participants_count' in res.payload).toBe(false);

      const meta = res.payload.description as Record<string, unknown>;
      expect(meta.supervisor).toEqual({ ar: 'Site Admin', en: 'Site Admin' });
      expect(meta.supervisorEmail).toBe('admin@erth.club');
    });
  });

  describe('2. Supervisor preservation on ordinary UPDATE', () => {
    it('preserves original supervisor and omits organizer_id & participants_count even when Admin tampers in changes', () => {
      const admin = makeActor({
        id: ADMIN_ID,
        role: 'admin',
        email: 'admin@erth.club',
        fullName: 'Site Admin',
      });
      const existing = makeExistingActivity({
        organizerId: ORGANIZER_A_ID,
        supervisor: { ar: 'Original Organizer', en: 'Original Organizer' },
        supervisorEmail: 'org-a@erth.club',
        publicationStatus: 'published',
      });

      const res = buildUpdateActivityPayload(
        makeProposedChanges({
          organizerId: ORGANIZER_B_ID,
          supervisor: { ar: 'Spoofed Supervisor', en: 'Spoofed Supervisor' },
          supervisorEmail: 'spoof@erth.club',
        }),
        existing,
        admin
      );

      expect(res.ok).toBe(true);
      if (!res.ok) return;

      expect('organizer_id' in res.payload).toBe(false);
      expect('participants_count' in res.payload).toBe(false);

      const meta = res.payload.description as Record<string, unknown>;
      expect(meta.supervisor).toEqual({ ar: 'Original Organizer', en: 'Original Organizer' });
      expect(meta.supervisorEmail).toBe('org-a@erth.club');
    });

    it('strips status, organizer_id, and participants_count for Organizer draft edits', () => {
      const organizer = makeActor({
        id: ORGANIZER_A_ID,
        role: 'organizer',
        email: 'org-a@erth.club',
        fullName: 'Organizer Alpha',
      });
      const existing = makeExistingActivity({ publicationStatus: 'draft' });

      const res = buildUpdateActivityPayload(
        makeProposedChanges({
          organizerId: ORGANIZER_B_ID,
          supervisor: { ar: 'Hijacked', en: 'Hijacked' },
        }),
        existing,
        organizer
      );

      expect(res.ok).toBe(true);
      if (!res.ok) return;

      expect('organizer_id' in res.payload).toBe(false);
      expect('status' in res.payload).toBe(false);
      expect('participants_count' in res.payload).toBe(false);
    });
  });

  describe('3. Unauthorized organizer reassignment blocking', () => {
    const existing = makeExistingActivity({ publicationStatus: 'published' });
    const target = {
      id: ORGANIZER_B_ID,
      name: { ar: 'Organizer Beta', en: 'Organizer Beta' },
      email: 'org-b@erth.club',
    };

    it('blocks unauthenticated callers', async () => {
      const res = await assignActivityOrganizerInSupabase(existing, target, null);
      expect(res.ok).toBe(false);
    });

    it('blocks members', async () => {
      const member = makeActor({ id: MEMBER_ID, role: 'member', email: 'member@erth.club' });
      const res = await assignActivityOrganizerInSupabase(existing, target, member);
      expect(res.ok).toBe(false);
    });

    it('blocks organizers from reassigning activities', async () => {
      const org = makeActor({ id: ORGANIZER_A_ID, role: 'organizer', email: 'org-a@erth.club' });
      const res = await assignActivityOrganizerInSupabase(existing, target, org);
      expect(res.ok).toBe(false);
    });

    it('blocks suspended or unapproved admins', async () => {
      const suspendedAdmin = makeActor({
        id: ADMIN_ID,
        role: 'admin',
        authStatus: 'suspended',
        email: 'admin@erth.club',
      });
      const unapprovedAdmin = makeActor({
        id: ADMIN_ID,
        role: 'admin',
        membershipStatus: 'pending',
        email: 'admin@erth.club',
      });
      expect((await assignActivityOrganizerInSupabase(existing, target, suspendedAdmin)).ok).toBe(false);
      expect((await assignActivityOrganizerInSupabase(existing, target, unapprovedAdmin)).ok).toBe(false);
    });

    it('blocks invalid non-UUID activity IDs even for admins', async () => {
      const admin = makeActor({ id: ADMIN_ID, role: 'admin', email: 'admin@erth.club' });
      const res = await assignActivityOrganizerInSupabase(
        makeExistingActivity({ id: 'act-local-123' }),
        target,
        admin
      );
      expect(res.ok).toBe(false);
    });
  });

  describe('4. Supabase Storage validation & Base64 blocking', () => {
    it('rejects Base64 data URLs in CREATE and UPDATE database payloads', () => {
      const admin = makeActor({ id: ADMIN_ID, role: 'admin', email: 'admin@erth.club' });
      const base64 = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';

      expect(isBase64DataUrl(base64)).toBe(true);
      expect(isSafeActivityImageRefForWrite(base64)).toBe(false);

      const createRes = buildCreateActivityPayload(
        { ...makeExistingActivity(), image: base64 },
        admin
      );
      expect(createRes.ok).toBe(false);

      const updateRes = buildUpdateActivityPayload(
        makeProposedChanges({ image: base64 }),
        makeExistingActivity({ image: '' }),
        admin
      );
      expect(updateRes.ok).toBe(false);
    });

    it('stores clean relative Storage path in cover_image_url and resolves it to public object URL on read', () => {
      const admin = makeActor({ id: ADMIN_ID, role: 'admin', email: 'admin@erth.club' });
      const path = buildActivityImagePath(ADMIN_ID, 'image/webp', 'cover_01');
      expect(path).toBe(`${ADMIN_ID}/cover_01.webp`);
      expect(isSafeStoragePath(path)).toBe(true);

      const createRes = buildCreateActivityPayload(
        {
          ...makeExistingActivity(),
          image: `https://tsuqevlgkbvheenauplv.supabase.co/storage/v1/object/public/${ACTIVITY_IMAGES_BUCKET}/${path}`,
          imagePath: path!,
        },
        admin
      );
      expect(createRes.ok).toBe(true);
      if (!createRes.ok) return;
      expect(createRes.payload.cover_image_url).toBe(path);

      const row = {
        id: ACTIVITY_ID,
        organizer_id: ADMIN_ID,
        title: 'Test',
        slug: null,
        summary: 'Summary',
        description: {},
        category: 'cultural',
        cover_image_url: path,
        status: 'published',
        capacity: 30,
        participants_count: 5,
        starts_at: null,
        ends_at: null,
        registration_starts_at: null,
        registration_ends_at: null,
        location: 'Club HQ',
        attendance_threshold: null,
        published_at: null,
        published_by: null,
        archived_at: null,
        archived_by: null,
        archive_reason: null,
        created_at: null,
        updated_at: null,
      } satisfies ActivityDbRow;

      const domain = mapActivityRowToDomain(row);
      expect(domain.imagePath).toBe(path!);
      expect(domain.image).toContain(`/storage/v1/object/public/${ACTIVITY_IMAGES_BUCKET}/${path}`);
    });

    it('blocks path traversal, invalid schemes, oversized files, and SVG/HTML uploads', () => {
      expect(isSafeStoragePath(`../${ADMIN_ID}/x.png`)).toBe(false);
      expect(isSafeStoragePath(`/${ADMIN_ID}/x.png`)).toBe(false);
      expect(isSafeStoragePath(`${ADMIN_ID}\\x.png`)).toBe(false);
      expect(isSafeStoragePath(`${ADMIN_ID}/x.svg`)).toBe(false);
      expect(resolveActivityImageUrl('javascript:alert(1)')).toBe('');
      expect(resolveActivityImageUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe('');

      // Read-only compatibility preserved for legacy raster Base64 rows already in DB
      const legacyJpeg = 'data:image/jpeg;base64,/9j/4AAQ';
      expect(resolveActivityImageUrl(legacyJpeg)).toBe(legacyJpeg);

      expect(validateActivityImageFile({ type: 'image/svg+xml', size: 1000, name: 'x.svg' }, false).valid).toBe(false);
      expect(validateActivityImageFile({ type: 'image/png', size: 1000, name: 'fake.exe' }, false).valid).toBe(false);
      expect(validateActivityImageFile({ type: 'image/png', size: MAX_ACTIVITY_IMAGE_BYTES + 1, name: 'big.png' }, false).valid).toBe(false);
      expect(validateActivityImageFile({ type: 'image/webp', size: 102400, name: 'ok.webp' }, false).valid).toBe(true);
    });
  });
});
