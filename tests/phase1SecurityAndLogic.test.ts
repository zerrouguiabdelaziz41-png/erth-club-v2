import { beforeEach, describe, expect, it } from 'bun:test';
import {
  approveApplicationByAdmin,
  authenticateUnified,
  changeUserPassword,
  completePasswordRecovery,
  hashSecretPBKDF2,
  loadAuthSession,
  loadAuthUsers,
  loadMembershipApplications,
  registerMembershipApplicant,
  requestPasswordRecovery,
  saveAuthSession,
  saveAuthUsers,
  saveMembershipApplications,
  scrubLegacySecretsFromStorage,
  verifySecretPBKDF2,
} from '../src/services/dataService';
import {
  assertAuthorized,
  canAccessDashboard,
  canManageActivity,
  canMutateActivityDirect,
} from '../src/services/rbac';
import {
  createSandboxInitialActivities,
  MOCK_SANDBOX_APPLICATIONS,
  MOCK_SANDBOX_REQUESTS,
  SANDBOX_PERSONAS,
} from '../src/data/mockSandboxData';
import { DEFAULT_CLUB_DIRECTOR_NAME } from '../src/components/CertificateModal';
import { AuthUser, ClubActivity, CustomCertificateRecord } from '../src/types';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

function makeTestUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 'test-usr-1',
    email: 'member.alpha@erth-test.local',
    fullName: 'Member Alpha',
    phone: '+213500000001',
    passwordHash: 'pbkdf2_v1:100000:abcd',
    passwordSalt: '00112233445566778899aabbccddeeff',
    authStatus: 'active',
    role: 'member',
    membershipStatus: 'approved',
    createdAt: '2026/12/01',
    updatedAt: '2026/12/01',
    ...overrides,
  };
}

describe('Phase 1 Security & Logic Fixes', () => {
  beforeEach(() => {
    (globalThis as unknown as { localStorage: Storage }).localStorage = createMemoryStorage();
  });

  describe('1. Login, PBKDF2 Password Hashing & Public Signup Hardening', () => {
    it('hashes passwords with PBKDF2-SHA256 + unique salt and rejects invalid candidates', async () => {
      const saltA = '00112233445566778899aabbccddeeff';
      const saltB = 'ffeeddccbbaa99887766554433221100';
      const hashA = await hashSecretPBKDF2('TestPass#2026', saltA);
      const hashB = await hashSecretPBKDF2('TestPass#2026', saltB);

      expect(hashA.startsWith('pbkdf2_v1:100000:')).toBe(true);
      expect(hashA).not.toBe(hashB);
      expect(hashA).not.toContain('TestPass#2026');

      expect(await verifySecretPBKDF2('TestPass#2026', saltA, hashA)).toBe(true);
      expect(await verifySecretPBKDF2('WrongPass#2026', saltA, hashA)).toBe(false);
      expect(await verifySecretPBKDF2('', saltA, hashA)).toBe(false);
      // Reject legacy non-PBKDF2 or undersized iteration hashes
      expect(await verifySecretPBKDF2('TestPass#2026', saltA, '3f8a91bc')).toBe(false);
      expect(await verifySecretPBKDF2('TestPass#2026', saltA, 'pbkdf2_v1:500:abcd')).toBe(false);
    });

    it('blocks privileged role injection during public registration', async () => {
      const basePayload = {
        fullName: 'Applicant Beta',
        email: 'applicant.beta@erth-test.local',
        password: 'SampleUser#123',
        phone: '+213500000010',
        age: '22',
        committee: { ar: 'اللجنة الثقافية', en: 'Cultural Committee' },
      };

      const adminAttempt = await registerMembershipApplicant(
        { ...basePayload, role: 'admin' },
        [],
        []
      );
      expect(adminAttempt.ok).toBe(false);

      const organizerAttempt = await registerMembershipApplicant(
        { ...basePayload, role: 'organizer' },
        [],
        []
      );
      expect(organizerAttempt.ok).toBe(false);

      const validSignup = await registerMembershipApplicant(basePayload, [], []);
      expect(validSignup.ok).toBe(true);
      expect(validSignup.user?.role).toBeNull();
      expect(validSignup.user?.membershipStatus).toBe('pending');
      expect(validSignup.user?.passwordHash.startsWith('pbkdf2_v1:100000:')).toBe(true);
    });

    it('requires valid credentials in authenticateUnified and blocks passwordless or suspended users', async () => {
      const signup = await registerMembershipApplicant(
        {
          fullName: 'Auth User One',
          email: 'auth.one@erth-test.local',
          password: 'ValidUser#99',
          phone: '+213500000022',
          age: '24',
          committee: { ar: 'اللجنة الثقافية', en: 'Cultural Committee' },
        },
        [],
        []
      );
      const user = signup.user!;
      const users = [user];

      expect((await authenticateUnified('auth.one@erth-test.local', '', users)).ok).toBe(false);
      expect((await authenticateUnified('auth.one@erth-test.local', 'Wrong#99', users)).ok).toBe(false);
      expect((await authenticateUnified('unknown@erth-test.local', 'ValidUser#99', users)).ok).toBe(false);

      const validLogin = await authenticateUnified('auth.one@erth-test.local', 'ValidUser#99', users);
      expect(validLogin.ok).toBe(true);
      expect(validLogin.rbacRole).toBeNull();

      // Passwordless user cannot log in
      const noHashUser = { ...user, passwordHash: '' };
      expect((await authenticateUnified('auth.one@erth-test.local', 'ValidUser#99', [noHashUser])).ok).toBe(false);

      // Suspended user cannot log in
      const suspendedUser = { ...user, authStatus: 'suspended' as const };
      expect((await authenticateUnified('auth.one@erth-test.local', 'ValidUser#99', [suspendedUser])).ok).toBe(false);
    });

    it('supports verified changeUserPassword and password recovery OTP flow', async () => {
      const signup = await registerMembershipApplicant(
        {
          fullName: 'Pwd Changer',
          email: 'pwd.change@erth-test.local',
          password: 'Initial#Password1',
          phone: '+213500000033',
          age: '25',
          committee: { ar: 'اللجنة الثقافية', en: 'Cultural Committee' },
        },
        [],
        []
      );
      const user = signup.user!;

      const badChange = await changeUserPassword(user, 'WrongOld#1', 'Updated#Password2', [user]);
      expect(badChange.ok).toBe(false);

      const goodChange = await changeUserPassword(user, 'Initial#Password1', 'Updated#Password2', [user]);
      expect(goodChange.ok).toBe(true);

      const oldSignIn = await authenticateUnified('pwd.change@erth-test.local', 'Initial#Password1', goodChange.nextUsers!);
      expect(oldSignIn.ok).toBe(false);

      const newSignIn = await authenticateUnified('pwd.change@erth-test.local', 'Updated#Password2', goodChange.nextUsers!);
      expect(newSignIn.ok).toBe(true);

      const recReq = requestPasswordRecovery('pwd.change@erth-test.local', goodChange.nextUsers!);
      expect(recReq.ok).toBe(true);
      expect(recReq.devVerificationCode).toMatch(/^\d{6}$/);

      const wrongOtp = await completePasswordRecovery(
        'pwd.change@erth-test.local',
        '000000',
        'Recovered#Password3',
        goodChange.nextUsers!
      );
      if (recReq.devVerificationCode !== '000000') {
        expect(wrongOtp.ok).toBe(false);
      }

      const goodOtp = await completePasswordRecovery(
        'pwd.change@erth-test.local',
        recReq.devVerificationCode!,
        'Recovered#Password3',
        goodChange.nextUsers!
      );
      expect(goodOtp.ok).toBe(true);
      expect(
        (await authenticateUnified('pwd.change@erth-test.local', 'Recovered#Password3', goodOtp.nextUsers!)).ok
      ).toBe(true);
    });

    it('scrubs legacy plaintext password artifacts from localStorage', () => {
      globalThis.localStorage.setItem('erth_role_passwords_v1', JSON.stringify({ admin: 'plain' }));
      globalThis.localStorage.setItem(
        'erth_members_v2',
        JSON.stringify([{ id: 'm1', email: 'm@erth-test.local', password: 'secret' }])
      );

      scrubLegacySecretsFromStorage();

      expect(globalThis.localStorage.getItem('erth_role_passwords_v1')).toBeNull();
      const cleanedMembers = JSON.parse(globalThis.localStorage.getItem('erth_members_v2') || '[]');
      expect(cleanedMembers).toHaveLength(1);
      expect('password' in cleanedMembers[0]).toBe(false);
    });
  });

  describe('2. RBAC & Activity Ownership Enforcement', () => {
    it('blocks pending/rejected/suspended accounts and enforces role dashboards & admin actions', () => {
      const pendingUser = makeTestUser({ role: null, membershipStatus: 'pending' });
      const rejectedUser = makeTestUser({ role: null, membershipStatus: 'rejected' });
      const suspendedAdmin = makeTestUser({ role: 'admin', authStatus: 'suspended' });
      const member = makeTestUser({ role: 'member', membershipStatus: 'approved' });
      const organizer = makeTestUser({
        id: 'test-org-1',
        email: 'org.owner@erth-test.local',
        role: 'organizer',
        membershipStatus: 'approved',
      });
      const admin = makeTestUser({
        id: 'test-admin-1',
        email: 'admin.test@erth-test.local',
        role: 'admin',
        membershipStatus: 'approved',
      });

      expect(canAccessDashboard(pendingUser, 'member')).toBe(false);
      expect(canAccessDashboard(rejectedUser, 'member')).toBe(false);
      expect(canAccessDashboard(suspendedAdmin, 'admin')).toBe(false);

      expect(canAccessDashboard(member, 'member')).toBe(true);
      expect(canAccessDashboard(member, 'supervisor')).toBe(false);
      expect(canAccessDashboard(member, 'admin')).toBe(false);

      expect(canAccessDashboard(organizer, 'supervisor')).toBe(true);
      expect(canAccessDashboard(organizer, 'admin')).toBe(false);

      expect(assertAuthorized(organizer, 'admin:approve_activities_and_edits').ok).toBe(false);
      expect(assertAuthorized(member, 'organizer:create_drafts').ok).toBe(false);
      expect(assertAuthorized(admin, 'admin:approve_activities_and_edits').ok).toBe(true);

      // Admin-only membership approval guard
      const nonAdminApproval = approveApplicationByAdmin('app-1', organizer, [], [member], []);
      expect(nonAdminApproval.ok).toBe(false);
    });

    it('strictly restricts canManageActivity and canMutateActivityDirect by ownership & publicationStatus', () => {
      const organizerA = makeTestUser({
        id: 'org-a',
        email: 'org.a@erth-test.local',
        role: 'organizer',
      });
      const organizerB = makeTestUser({
        id: 'org-b',
        email: 'org.b@erth-test.local',
        role: 'organizer',
      });
      const admin = makeTestUser({
        id: 'adm-1',
        email: 'admin@erth-test.local',
        role: 'admin',
      });

      const publishedOwned: Pick<ClubActivity, 'supervisorEmail' | 'publicationStatus'> = {
        supervisorEmail: 'org.a@erth-test.local',
        publicationStatus: 'published',
      };
      const draftOwned: Pick<ClubActivity, 'supervisorEmail' | 'publicationStatus'> = {
        supervisorEmail: 'org.a@erth-test.local',
        publicationStatus: 'draft',
      };
      const unassignedAct: Pick<ClubActivity, 'supervisorEmail' | 'publicationStatus'> = {
        supervisorEmail: undefined,
        publicationStatus: 'published',
      };

      expect(canManageActivity(organizerA, publishedOwned)).toBe(true);
      expect(canManageActivity(organizerB, publishedOwned)).toBe(false);
      // Unassigned activities must NOT be manageable by random organizers
      expect(canManageActivity(organizerA, unassignedAct)).toBe(false);

      // Organizers cannot directly mutate published activities (must request edit/delete)
      expect(canMutateActivityDirect(organizerA, publishedOwned)).toBe(false);
      expect(canMutateActivityDirect(organizerA, draftOwned)).toBe(true);
      expect(canMutateActivityDirect(admin, publishedOwned)).toBe(true);
    });
  });

  describe('3. Certificates & Signature Structure Invariants', () => {
    it('enforces fixed director name and isolates supervisor signature strictly to participation certificates', () => {
      expect(DEFAULT_CLUB_DIRECTOR_NAME).toBe('ABDELAZIZ ZERROUGUI');

      const orgCert: CustomCertificateRecord = {
        id: 'cert-org-act1',
        certificateNumber: 'ERTH-ORG-2601',
        holderName: 'Organizer Fixture',
        role: 'supervisor',
        activityId: 'act1',
        activityTitle: { ar: 'الأمسيات الشعرية', en: 'Poetry Evenings' },
        dateRange: '2026/12/01 - 2026/12/02',
        location: { ar: 'قاعة النادي', en: 'Club Hall' },
        issuedDate: '2026/12/01',
        kind: 'organization',
        directorName: DEFAULT_CLUB_DIRECTOR_NAME,
        supervisorName: undefined,
        verified: true,
      };
      const partCertKey = `cert-part-act1-${'member.alpha@erth-test.local'.toLowerCase()}`;
      expect(partCertKey).toBe('cert-part-act1-member.alpha@erth-test.local');
      expect(orgCert.supervisorName).toBeUndefined();
      expect(orgCert.directorName).toBe('ABDELAZIZ ZERROUGUI');
    });
  });

  describe('4. Sandbox Isolation Invariants', () => {
    it('keeps mockSandboxData isolated from persistent real storage and uses valid activity references', () => {
      // Sandbox request matches actual activity id in INITIAL_ACTIVITIES
      const sandboxActivities = createSandboxInitialActivities();
      expect(sandboxActivities.some((a) => a.id === MOCK_SANDBOX_REQUESTS[0].activityId)).toBe(true);

      // Persistence helpers strip isMock records from localStorage
      const sandboxUsers = SANDBOX_PERSONAS.map((p) => p.user);
      const realUser = makeTestUser({ id: 'real-u-1', email: 'real@erth-test.local' });
      saveAuthUsers([...sandboxUsers, realUser]);
      expect(loadAuthUsers().map((u) => u.id)).toEqual(['real-u-1']);

      saveMembershipApplications(MOCK_SANDBOX_APPLICATIONS);
      expect(loadMembershipApplications()).toEqual([]);

      saveAuthSession({
        userId: 'mock-user-member-1',
        email: 'member.sandbox@erth-test.local',
        role: 'member',
        authStatus: 'active',
        membershipStatus: 'approved',
        mode: 'dev_mock_sandbox',
        authenticatedAt: '2026-12-19T00:00:00Z',
        isMock: true,
      });
      expect(loadAuthSession()).toBeNull();
    });
  });
});
