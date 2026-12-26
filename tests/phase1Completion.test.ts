import { beforeEach, describe, expect, it } from 'bun:test';
import { isApprovedActiveClubMemberProfile } from '../src/services/supabaseAuth';
import {
  ActivityEnrollmentWorkflowState,
  DualModeStoreSlice,
  canMutateOwnProfile,
  getMemberEnrolledActivityIds,
  getMemberScopedNotifications,
  getMemberScopedRequests,
  resolveMemberScopedProfile,
  reviewEnrollmentRequestTransition,
  selectActiveStoreSlice,
  submitActivityEnrollment,
  updateActiveStoreSlice,
  updateScopedProfileRecords,
} from '../src/services/clubDomain';
import {
  createSandboxInitialActivities,
  MOCK_SANDBOX_MEMBERS,
  MOCK_SANDBOX_REQUESTS,
  SANDBOX_PERSONAS,
} from '../src/data/mockSandboxData';
import {
  loadAuthSession,
  loadAuthUsers,
  saveAuthSession,
  saveAuthUsers,
} from '../src/services/dataService';
import {
  AuthUser,
  ClubActivity,
  ClubMemberRecord,
  ClubNotification,
  EnrollmentRequest,
} from '../src/types';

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

function makeAuthUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 'usr-default',
    email: 'user@erth-test.local',
    fullName: 'Default Test User',
    phone: '+213555000000',
    passwordHash: 'pbkdf2_v1:100000:abcd',
    passwordSalt: '00112233445566778899aabbccddeeff',
    authStatus: 'active',
    role: 'member',
    membershipStatus: 'approved',
    membershipNumber: '260200',
    createdAt: '2026/12/01',
    updatedAt: '2026/12/01',
    ...overrides,
  };
}

function makeMemberRecord(overrides: Partial<ClubMemberRecord> = {}): ClubMemberRecord {
  return {
    id: 'mem-default',
    membershipNumber: '260200',
    name: { ar: 'عضو افتراضي', en: 'Default Member' },
    email: 'user@erth-test.local',
    role: 'member',
    committee: { ar: 'اللجنة الثقافية', en: 'Cultural Committee' },
    joinedDate: '2026/12/01',
    status: 'active',
    gender: 'male',
    phone: '+213555000000',
    ...overrides,
  };
}

function makeActivity(overrides: Partial<ClubActivity> = {}): ClubActivity {
  return {
    id: 'act-test-1',
    title: { ar: 'ورشة الخط العربي', en: 'Arabic Calligraphy Workshop' },
    description: { ar: 'وصف الورشة', en: 'Workshop description' },
    category: 'art',
    supervisor: { ar: 'أميرة المنظمة', en: 'Amira Organizer' },
    supervisorEmail: 'organizer.one@erth-test.local',
    dateRange: '2026/12/20 - 2026/12/22',
    location: { ar: 'قاعة الإبداع', en: 'Creativity Hall' },
    capacity: 3,
    participantsCount: 0,
    status: 'open',
    publicationStatus: 'published',
    image: '',
    ...overrides,
  };
}

describe('Approved membership directory visibility', () => {
  it('shows only approved accounts with active authentication', () => {
    expect(
      isApprovedActiveClubMemberProfile({
        membership_status: 'approved',
        auth_status: 'active',
      })
    ).toBe(true);

    expect(
      isApprovedActiveClubMemberProfile({
        membership_status: 'pending',
        auth_status: 'active',
      })
    ).toBe(false);

    expect(
      isApprovedActiveClubMemberProfile({
        membership_status: 'rejected',
        auth_status: 'active',
      })
    ).toBe(false);

    expect(
      isApprovedActiveClubMemberProfile({
        membership_status: 'approved',
        auth_status: 'suspended',
      })
    ).toBe(false);

    expect(
      isApprovedActiveClubMemberProfile({
        membership_status: 'none',
        auth_status: 'active',
      })
    ).toBe(false);
  });
});

describe('Phase 1 Completion Audit & End-to-End Domain Suites', () => {
  beforeEach(() => {
    (globalThis as unknown as { localStorage: Storage }).localStorage = createMemoryStorage();
  });

  describe('1. Member Account Isolation (عزل حسابات الأعضاء)', () => {
    const memberA = makeAuthUser({
      id: 'usr-member-a',
      email: 'sara.benali@erth-test.local',
      fullName: 'سارة بن علي',
      phone: '+213551111111',
      membershipNumber: '260101',
    });
    const memberB = makeAuthUser({
      id: 'usr-member-b',
      email: 'youssef.khelifi@erth-test.local',
      fullName: 'يوسف خليفي',
      phone: '+213552222222',
      membershipNumber: '260102',
    });

    const recordA = makeMemberRecord({
      id: 'mem-a',
      membershipNumber: '260101',
      name: { ar: 'سارة بن علي', en: 'Sara Benali' },
      email: 'sara.benali@erth-test.local',
      phone: '+213551111111',
    });
    const recordB = makeMemberRecord({
      id: 'mem-b',
      membershipNumber: '260102',
      name: { ar: 'يوسف خليفي', en: 'Youssef Khelifi' },
      email: 'youssef.khelifi@erth-test.local',
      phone: '+213552222222',
    });
    const allMembers = [recordA, recordB];

    const organizerUser = makeAuthUser({
      id: 'usr-org-1',
      email: 'organizer.one@erth-test.local',
      fullName: 'طارق المنظم',
      role: 'organizer',
    });
    const activity1 = makeActivity({
      id: 'act-iso-1',
      supervisorEmail: organizerUser.email,
      participantsCount: 1,
    });
    const activity2 = makeActivity({
      id: 'act-iso-2',
      title: { ar: 'نادي القراءة', en: 'Reading Club' },
      supervisorEmail: organizerUser.email,
      participantsCount: 1,
    });

    const reqA: EnrollmentRequest = {
      id: 'req-a-1',
      userId: memberA.id,
      requestType: 'enrollment',
      applicantName: { ar: memberA.fullName, en: memberA.fullName },
      activityId: activity1.id,
      activityTitle: activity1.title,
      date: '2026/12/10',
      status: 'approved',
      attendanceConfirmed: true,
      email: memberA.email,
    };
    const reqB: EnrollmentRequest = {
      id: 'req-b-1',
      userId: memberB.id,
      requestType: 'enrollment',
      applicantName: { ar: memberB.fullName, en: memberB.fullName },
      activityId: activity2.id,
      activityTitle: activity2.title,
      date: '2026/12/11',
      status: 'pending',
      email: memberB.email,
    };
    const allRequests = [reqA, reqB];

    const enrolledByUser: Record<string, string[]> = {
      [memberA.id]: [activity1.id],
      [memberB.id]: [],
    };

    const notifications: ClubNotification[] = [
      {
        id: 'not-a',
        title: { ar: 'إشعار سارة', en: 'Sara Notice' },
        body: { ar: 'خاص بسارة', en: 'For Sara only' },
        date: '2026/12/12',
        read: false,
        targetRole: 'member',
        targetEmail: memberA.email,
        category: 'approval',
      },
      {
        id: 'not-b',
        title: { ar: 'إشعار يوسف', en: 'Youssef Notice' },
        body: { ar: 'خاص بيوسف', en: 'For Youssef only' },
        date: '2026/12/12',
        read: false,
        targetRole: 'member',
        targetEmail: memberB.email,
        category: 'activity',
      },
    ];

    it('isolates profile and membership card data per member and NEVER falls back to members[0]', () => {
      const profileA = resolveMemberScopedProfile(memberA, allMembers, '', 'ar');
      const profileB = resolveMemberScopedProfile(memberB, allMembers, '', 'ar');

      expect(profileA.matchedMember?.id).toBe('mem-a');
      expect(profileA.effectiveMembershipNumber).toBe('260101');
      expect(profileA.effectiveFullName).toBe('سارة بن علي');
      expect(profileA.effectiveEmail).toBe('sara.benali@erth-test.local');

      expect(profileB.matchedMember?.id).toBe('mem-b');
      expect(profileB.effectiveMembershipNumber).toBe('260102');
      expect(profileB.effectiveFullName).toBe('يوسف خليفي');
      expect(profileB.effectiveEmail).toBe('youssef.khelifi@erth-test.local');

      // Critical: Unauthenticated or unknown user must NEVER fall back to members[0]
      const unauthenticatedProfile = resolveMemberScopedProfile(null, allMembers, '', 'ar');
      expect(unauthenticatedProfile.matchedMember).toBeUndefined();
      expect(unauthenticatedProfile.effectiveMembershipNumber).toBe('');
      expect(unauthenticatedProfile.effectiveEmail).toBe('');
      expect(unauthenticatedProfile.effectiveFullName).not.toBe('سارة بن علي');

      const unknownProfile = resolveMemberScopedProfile(
        null,
        allMembers,
        'stranger@erth-test.local',
        'ar'
      );
      expect(unknownProfile.matchedMember).toBeUndefined();
      expect(unknownProfile.effectiveMembershipNumber).toBe('');
    });

    it('isolates requests, enrollments, and notifications between two members', () => {
      const reqsForA = getMemberScopedRequests(allRequests, memberA, memberA.email);
      const reqsForB = getMemberScopedRequests(allRequests, memberB, memberB.email);
      expect(reqsForA.map((r) => r.id)).toEqual(['req-a-1']);
      expect(reqsForB.map((r) => r.id)).toEqual(['req-b-1']);

      expect(getMemberEnrolledActivityIds(enrolledByUser, memberA, memberA.email, true)).toEqual([
        activity1.id,
      ]);
      expect(getMemberEnrolledActivityIds(enrolledByUser, memberB, memberB.email, true)).toEqual([]);

      const notifsA = getMemberScopedNotifications(notifications, 'member', memberA.email);
      const notifsB = getMemberScopedNotifications(notifications, 'member', memberB.email);
      expect(notifsA.map((n) => n.id)).toEqual(['not-a']);
      expect(notifsB.map((n) => n.id)).toEqual(['not-b']);
    });

    it('blocks Member A from modifying Member B profile or hijacking Member B email', () => {
      expect(canMutateOwnProfile(memberA, memberA.id)).toBe(true);
      expect(canMutateOwnProfile(memberA, memberB.id)).toBe(false);
      expect(canMutateOwnProfile(memberA, memberB.email)).toBe(false);

      const crossEditAttempt = updateScopedProfileRecords({
        actingUser: memberA,
        targetUserIdOrEmail: memberB.id,
        updates: { fullName: 'Hacked By A' },
        authUsers: [memberA, memberB],
        members: allMembers,
      });
      expect(crossEditAttempt.ok).toBe(false);

      const emailHijackAttempt = updateScopedProfileRecords({
        actingUser: memberA,
        targetUserIdOrEmail: memberA.id,
        updates: { email: memberB.email },
        authUsers: [memberA, memberB],
        members: allMembers,
      });
      expect(emailHijackAttempt.ok).toBe(false);

      const validSelfEdit = updateScopedProfileRecords({
        actingUser: memberA,
        targetUserIdOrEmail: memberA.id,
        updates: { fullName: 'سارة بن علي المعدّلة' },
        authUsers: [memberA, memberB],
        members: allMembers,
      });
      expect(validSelfEdit.ok).toBe(true);
      const updatedMemberB = validSelfEdit.nextMembers!.find((m) => m.id === 'mem-b')!;
      expect(updatedMemberB.name.ar).toBe('يوسف خليفي');
    });

    it('prevents data leakage across logout -> login switch from Member A to Member B', () => {
      // Simulate logged-in Member A
      expect(getMemberEnrolledActivityIds(enrolledByUser, memberA, memberA.email, true)).toEqual([
        activity1.id,
      ]);

      // Simulate logout
      const afterLogoutEnrolled = getMemberEnrolledActivityIds(enrolledByUser, null, '', false);
      const afterLogoutReqs = getMemberScopedRequests(allRequests, null, '');
      const afterLogoutProfile = resolveMemberScopedProfile(null, allMembers, '', 'ar');
      expect(afterLogoutEnrolled).toEqual([]);
      expect(afterLogoutReqs).toEqual([]);
      expect(afterLogoutProfile.matchedMember).toBeUndefined();

      // Simulate login as Member B -> must see ZERO Member A items
      const loginBProfile = resolveMemberScopedProfile(memberB, allMembers, memberB.email, 'ar');
      const loginBReqs = getMemberScopedRequests(allRequests, memberB, memberB.email);
      const loginBEnrolled = getMemberEnrolledActivityIds(enrolledByUser, memberB, memberB.email, true);
      expect(loginBProfile.effectiveEmail).toBe(memberB.email);
      expect(loginBProfile.effectiveMembershipNumber).toBe('260102');
      expect(loginBReqs.every((r) => r.email === memberB.email)).toBe(true);
      expect(loginBEnrolled).not.toContain(activity1.id);
    });
  });

  describe('2. Enrollment, Approval & Capacity Enforcement (التسجيل والموافقة والسعة)', () => {
    const organizerA = makeAuthUser({
      id: 'usr-org-a',
      email: 'org.a@erth-test.local',
      fullName: 'منظم أ',
      role: 'organizer',
    });
    const organizerB = makeAuthUser({
      id: 'usr-org-b',
      email: 'org.b@erth-test.local',
      fullName: 'منظم ب',
      role: 'organizer',
    });
    const member1 = makeAuthUser({
      id: 'usr-m1',
      email: 'm1@erth-test.local',
      fullName: 'مشارك 1',
      role: 'member',
    });
    const member2 = makeAuthUser({
      id: 'usr-m2',
      email: 'm2@erth-test.local',
      fullName: 'مشارك 2',
      role: 'member',
    });
    const member3 = makeAuthUser({
      id: 'usr-m3',
      email: 'm3@erth-test.local',
      fullName: 'مشارك 3',
      role: 'member',
    });

    function createBaseState(capacity = 2, participantsCount = 0): ActivityEnrollmentWorkflowState {
      return {
        activities: [
          makeActivity({
            id: 'act-cap-1',
            supervisorEmail: organizerA.email,
            capacity,
            participantsCount,
          }),
        ],
        requests: [],
        enrolledByUser: {},
        authUsers: [organizerA, organizerB, member1, member2, member3],
      };
    }

    it('creates pending enrollment without counting seat, keeps count unchanged on reject, and blocks duplicates', () => {
      let state = createBaseState(3, 0);
      const act = state.activities[0];

      const sub1 = submitActivityEnrollment(state, act, { fullName: member1.fullName }, member1);
      expect(sub1.ok).toBe(true);
      expect(sub1.request?.status).toBe('pending');
      state = sub1.nextState;

      // Pending request must NOT increment participantsCount or add to enrolledByUser
      expect(state.activities[0].participantsCount).toBe(0);
      expect(state.enrolledByUser[member1.id]).toBeUndefined();

      // Duplicate submission by same member must be blocked
      const dupSub = submitActivityEnrollment(state, state.activities[0], { fullName: member1.fullName }, member1);
      expect(dupSub.ok).toBe(false);

      // Rejecting request keeps participantsCount at 0
      const rejectRes = reviewEnrollmentRequestTransition(
        state,
        sub1.request!.id,
        'rejected',
        organizerA,
        undefined,
        'نقص المستندات'
      );
      expect(rejectRes.ok).toBe(true);
      state = rejectRes.nextState;
      expect(state.activities[0].participantsCount).toBe(0);
      expect(state.requests[0].status).toBe('rejected');
      expect(state.enrolledByUser[member1.id] || []).toEqual([]);
    });

    it('increments participantsCount ONCE on approval (idempotent) and blocks unauthorized organizers', () => {
      let state = createBaseState(2, 0);
      const sub1 = submitActivityEnrollment(state, state.activities[0], undefined, member1);
      state = sub1.nextState;
      const reqId = sub1.request!.id;

      // Another organizer CANNOT approve Organizer A's activity request
      const unauthReview = reviewEnrollmentRequestTransition(state, reqId, 'approved', organizerB);
      expect(unauthReview.ok).toBe(false);
      expect(state.activities[0].participantsCount).toBe(0);

      // Authorized Organizer A approves
      const firstApprove = reviewEnrollmentRequestTransition(state, reqId, 'approved', organizerA);
      expect(firstApprove.ok).toBe(true);
      state = firstApprove.nextState;
      expect(state.activities[0].participantsCount).toBe(1);
      expect(state.enrolledByUser[member1.id]).toEqual(['act-cap-1']);

      // Re-approving the already-approved request must NOT double-increment
      const secondApprove = reviewEnrollmentRequestTransition(state, reqId, 'approved', organizerA);
      expect(secondApprove.ok).toBe(true);
      state = secondApprove.nextState;
      expect(state.activities[0].participantsCount).toBe(1);
    });

    it('re-checks capacity at approval time and blocks concurrent/back-to-back approvals beyond capacity', () => {
      // Activity capacity = 2, 1 seat already taken -> only 1 seat remaining
      let state = createBaseState(2, 1);

      // Both member2 and member3 submit pending requests while 1 seat was still available
      const sub2 = submitActivityEnrollment(state, state.activities[0], undefined, member2);
      expect(sub2.ok).toBe(true);
      state = sub2.nextState;

      const sub3 = submitActivityEnrollment(state, state.activities[0], undefined, member3);
      expect(sub3.ok).toBe(true);
      state = sub3.nextState;

      // Back-to-back ("simultaneous") organizer approvals against the 1 remaining seat:
      // 1st approval succeeds -> reaches capacity 2/2
      const approve2 = reviewEnrollmentRequestTransition(
        state,
        sub2.request!.id,
        'approved',
        organizerA
      );
      expect(approve2.ok).toBe(true);
      state = approve2.nextState;
      expect(state.activities[0].participantsCount).toBe(2);

      // 2nd approval in the same burst MUST fail cleanly because capacity is now full
      const approve3 = reviewEnrollmentRequestTransition(
        state,
        sub3.request!.id,
        'approved',
        organizerA
      );
      expect(approve3.ok).toBe(false);
      expect(state.activities[0].participantsCount).toBe(2);
      expect(state.requests.find((r) => r.id === sub3.request!.id)?.status).toBe('pending');
      expect(state.enrolledByUser[member3.id]).toBeUndefined();

      // New submissions when full must also fail
      const extraMember = makeAuthUser({ id: 'usr-m4', email: 'm4@erth-test.local', fullName: 'مشارك 4' });
      const blockedSubmit = submitActivityEnrollment(state, state.activities[0], undefined, extraMember);
      expect(blockedSubmit.ok).toBe(false);
    });
  });

  describe('3. Sandbox Isolation (عزل Sandbox عن البيانات الحقيقية)', () => {
    it('keeps production state untouched when mutating dev_mock_sandbox and excludes mock data from real accounts', () => {
      const realMember = makeAuthUser({
        id: 'prod-member-1',
        email: 'real.member@erth-test.local',
        fullName: 'عضو حقيقي',
        role: 'member',
      });
      const realRecord = makeMemberRecord({
        id: 'prod-rec-1',
        email: realMember.email,
        name: { ar: 'عضو حقيقي', en: 'Real Member' },
        membershipNumber: '260501',
      });
      const realActivity = makeActivity({
        id: 'prod-act-1',
        participantsCount: 1,
        capacity: 10,
      });

      const initialSlice: DualModeStoreSlice = {
        mode: 'local_store',
        production: {
          authUsers: [realMember],
          members: [realRecord],
          activities: [realActivity],
          requests: [],
          enrolledByUser: { [realMember.id]: [realActivity.id] },
        },
        sandbox: {
          authUsers: SANDBOX_PERSONAS.map((p) => p.user),
          members: [...MOCK_SANDBOX_MEMBERS],
          activities: createSandboxInitialActivities(),
          requests: [...MOCK_SANDBOX_REQUESTS],
          enrolledByUser: {},
        },
      };

      const prodBaselineSnapshot = JSON.stringify(initialSlice.production);

      // Switch to Sandbox and perform heavy mutations
      const sandboxModeSlice: DualModeStoreSlice = {
        ...initialSlice,
        mode: 'dev_mock_sandbox',
      };

      const mutatedSlice = updateActiveStoreSlice(sandboxModeSlice, (curr) => ({
        ...curr,
        members: curr.members.map((m) => ({ ...m, name: { ar: 'تجريبي معدّل', en: 'Edited Mock' } })),
        activities: curr.activities.map((a) => ({ ...a, participantsCount: 99 })),
        requests: curr.requests.map((r) => ({ ...r, status: 'approved' as const })),
        enrolledByUser: { 'mock-user': ['mock-act'] },
      }));

      // Active sandbox view reflects mutations
      expect(selectActiveStoreSlice(mutatedSlice).activities[0].participantsCount).toBe(99);

      // Production slice MUST remain 100% identical
      expect(JSON.stringify(mutatedSlice.production)).toBe(prodBaselineSnapshot);

      // Switch back to local_store -> zero mock leakage
      const restoredProdSlice: DualModeStoreSlice = {
        ...mutatedSlice,
        mode: 'local_store',
      };
      const activeProd = selectActiveStoreSlice(restoredProdSlice);
      expect(activeProd.members).toHaveLength(1);
      expect(activeProd.members[0].email).toBe('real.member@erth-test.local');
      expect(activeProd.activities[0].participantsCount).toBe(1);

      // Persistence layer never exposes isMock records into real auth users/session
      saveAuthUsers([realMember, ...SANDBOX_PERSONAS.map((p) => p.user)]);
      expect(loadAuthUsers().map((u) => u.id)).toEqual(['prod-member-1']);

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
