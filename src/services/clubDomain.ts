import {
  AccountRole,
  AuthUser,
  BilingualText,
  CertificateSnapshot,
  ClubActivity,
  ClubMemberRecord,
  ClubNotification,
  CustomCertificateRecord,
  DataSourceMode,
  EnrollmentRequest,
  HomeSectionId,
  Language,
  RequestStatus,
  RolePermissionsMatrix,
  SiteBrandingConfig,
  SiteContentConfig,
  SiteInterfaceRevision,
} from '../types';
import {
  DEFAULT_CLUB_DIRECTOR_NAME,
  ParticipationCertificate,
} from '../components/CertificateModal';
import { DEFAULT_SITE_CONTENT, resolveErthLogoUrl } from '../data/clubData';
import { assertAuthorized, canManageActivity } from './rbac';
import { generateSecureId, todayFormatted } from './dataService';

export interface MemberScopedProfile {
  matchedMember: ClubMemberRecord | undefined;
  effectiveFullName: string;
  effectiveEmail: string;
  effectivePhone: string;
  effectiveJoinedDate: string;
  effectiveMembershipNumber: string;
  effectiveAvatar: string | undefined;
}

/**
 * Strictly resolves the active user's profile from `currentUser` and exact email match
 * in `members`. NEVER falls back to `members[0]` or another member's record.
 */
export function resolveMemberScopedProfile(
  currentUser: AuthUser | null | undefined,
  members: ClubMemberRecord[],
  userEmail: string = '',
  language: Language = 'ar'
): MemberScopedProfile {
  const isAr = language === 'ar';
  const normalizedEmail = (currentUser?.email || userEmail || '').trim().toLowerCase();

  // Never fall back to members[0] if email is empty or unmatched
  const matchedMember = normalizedEmail
    ? members.find((m) => m.email.trim().toLowerCase() === normalizedEmail)
    : undefined;

  const effectiveFullName =
    currentUser?.fullName ||
    (matchedMember
      ? isAr
        ? matchedMember.name.ar
        : matchedMember.name.en
      : normalizedEmail
        ? normalizedEmail.split('@')[0].replace(/[._-]+/g, ' ')
        : isAr
          ? 'مستخدم غير محدد'
          : 'Unauthenticated User');

  const effectiveEmail = currentUser?.email || userEmail || matchedMember?.email || '';
  const effectivePhone = currentUser?.phone || matchedMember?.phone || '';
  const effectiveJoinedDate =
    matchedMember?.joinedDate ||
    currentUser?.createdAt?.slice(0, 10).replace(/-/g, '/') ||
    todayFormatted();
  const effectiveMembershipNumber =
    currentUser?.membershipNumber || matchedMember?.membershipNumber || '';
  const effectiveAvatar = currentUser?.avatarDataUrl ?? matchedMember?.avatarDataUrl;

  return {
    matchedMember,
    effectiveFullName,
    effectiveEmail,
    effectivePhone,
    effectiveJoinedDate,
    effectiveMembershipNumber,
    effectiveAvatar,
  };
}

/**
 * Returns enrolled activity IDs strictly isolated to the authenticated user.
 */
export function getMemberEnrolledActivityIds(
  enrolledByUser: Record<string, string[]>,
  currentUser: AuthUser | null | undefined,
  userEmail: string = '',
  isAuthenticated: boolean = Boolean(currentUser)
): string[] {
  if (!isAuthenticated) return [];
  const key = currentUser?.id || userEmail.trim().toLowerCase() || '';
  if (!key) return [];
  return enrolledByUser[key] || [];
}

/**
 * Returns requests strictly belonging to the signed-in member.
 * Prevents cross-member data leakage even if userId/email partially overlap.
 */
export function getMemberScopedRequests(
  requests: EnrollmentRequest[],
  currentUser: AuthUser | null | undefined,
  effectiveEmail: string = ''
): EnrollmentRequest[] {
  const uid = currentUser?.id;
  const emailLower = (currentUser?.email || effectiveEmail || '').trim().toLowerCase();
  if (!uid && !emailLower) return [];

  return requests.filter((r) => {
    if (uid && r.userId) return r.userId === uid;
    if (!emailLower) return false;
    return Boolean(r.email && r.email.trim().toLowerCase() === emailLower);
  });
}

/**
 * Returns notifications strictly targeted to the active role and member email.
 */
export function getMemberScopedNotifications(
  notifications: ClubNotification[],
  activeRole: AccountRole,
  effectiveEmail: string = ''
): ClubNotification[] {
  if (activeRole === 'admin') return [];
  const emailLower = effectiveEmail.trim().toLowerCase();
  if (!emailLower) return [];
  return notifications.filter((n) => {
    const roleMatch = n.targetRole === 'all' || n.targetRole === activeRole;
    const emailMatch = !n.targetEmail || n.targetEmail.trim().toLowerCase() === emailLower;
    return roleMatch && emailMatch;
  });
}

/**
 * Checks whether `actingUser` is allowed to mutate the profile identified by `targetIdentifier`
 * (user ID or email). Prevents Member A from modifying Member B's profile.
 */
export function canMutateOwnProfile(
  actingUser: AuthUser | null | undefined,
  targetUserIdOrEmail: string
): boolean {
  if (!actingUser || actingUser.authStatus !== 'active') return false;
  const cleanTarget = targetUserIdOrEmail.trim().toLowerCase();
  if (!cleanTarget) return false;
  return (
    actingUser.id.toLowerCase() === cleanTarget ||
    actingUser.email.trim().toLowerCase() === cleanTarget
  );
}

/**
 * Applies a profile update strictly to `actingUser`'s own records after verifying ownership
 * and preventing email collisions with another user.
 */
export function updateScopedProfileRecords(params: {
  actingUser: AuthUser | null;
  targetUserIdOrEmail?: string;
  updates: {
    fullName?: string;
    phone?: string;
    email?: string;
    avatarDataUrl?: string | null;
  };
  authUsers: AuthUser[];
  members: ClubMemberRecord[];
}): {
  ok: boolean;
  updatedUser?: AuthUser;
  nextAuthUsers?: AuthUser[];
  nextMembers?: ClubMemberRecord[];
  errorAr?: string;
  errorEn?: string;
} {
  const { actingUser, targetUserIdOrEmail, updates, authUsers, members } = params;
  if (!actingUser || actingUser.authStatus !== 'active') {
    return {
      ok: false,
      errorAr: 'يجب تسجيل الدخول لتحديث الملف الشخصي.',
      errorEn: 'Authentication required to update profile.',
    };
  }

  const targetRef = targetUserIdOrEmail || actingUser.id;
  if (!canMutateOwnProfile(actingUser, targetRef)) {
    return {
      ok: false,
      errorAr: 'لا يمكن تعديل ملف شخصي يعود لعضو آخر.',
      errorEn: 'Cannot modify another member profile.',
    };
  }

  const oldEmailLower = actingUser.email.trim().toLowerCase();
  const rawNextEmail = (updates.email ?? actingUser.email).trim().toLowerCase();
  if (
    rawNextEmail &&
    rawNextEmail !== oldEmailLower &&
    authUsers.some(
      (u) => u.id !== actingUser.id && u.email.trim().toLowerCase() === rawNextEmail
    )
  ) {
    return {
      ok: false,
      errorAr: 'البريد الإلكتروني مستخدم بالفعل من طرف حساب آخر.',
      errorEn: 'Email address is already in use by another account.',
    };
  }

  const nextEmail = rawNextEmail || oldEmailLower;
  const nextName = updates.fullName?.trim() || actingUser.fullName;
  const nextPhone = updates.phone !== undefined ? updates.phone.trim() : actingUser.phone;
  const nextAvatar =
    updates.avatarDataUrl === null
      ? undefined
      : updates.avatarDataUrl !== undefined
        ? updates.avatarDataUrl
        : actingUser.avatarDataUrl;
  const today = todayFormatted();

  const updatedUser: AuthUser = {
    ...actingUser,
    fullName: nextName,
    email: nextEmail,
    phone: nextPhone,
    avatarDataUrl: nextAvatar,
    updatedAt: today,
  };

  const nextAuthUsers = authUsers.map((u) =>
    u.id === actingUser.id ? updatedUser : u
  );

  const nextMembers = members.map((m) =>
    m.email.trim().toLowerCase() === oldEmailLower
      ? {
          ...m,
          name: { ar: nextName, en: nextName },
          email: nextEmail,
          phone: nextPhone,
          avatarDataUrl: nextAvatar,
        }
      : m
  );

  return {
    ok: true,
    updatedUser,
    nextAuthUsers,
    nextMembers,
  };
}

export interface ActivityEnrollmentWorkflowState {
  activities: ClubActivity[];
  requests: EnrollmentRequest[];
  enrolledByUser: Record<string, string[]>;
  authUsers: AuthUser[];
}

export function resolveEnrolledOwnerKey(
  req: Pick<EnrollmentRequest, 'userId' | 'email'>,
  usersList: AuthUser[]
): string {
  if (req.userId) return req.userId;
  const clean = req.email?.trim().toLowerCase() || '';
  if (!clean) return '';
  const matched = usersList.find((u) => u.email.toLowerCase() === clean);
  return matched?.id || clean;
}

/**
 * Pure domain transition: Submit an activity enrollment request.
 * - Creates request with status='pending'
 * - Never increments participantsCount or adds to enrolledByUser
 * - Blocks closed/unpublished activities, full capacity, and duplicate active requests
 */
export function submitActivityEnrollment(
  state: ActivityEnrollmentWorkflowState,
  act: ClubActivity,
  details: {
    fullName?: string;
    age?: string;
    phone?: string;
    email?: string;
    gender?: 'male' | 'female';
    educationStage?: string;
    interests?: string;
    notes?: string;
    avatarDataUrl?: string;
  } | undefined,
  currentUser: AuthUser | null,
  fallbackEmail: string = ''
): {
  ok: boolean;
  request?: EnrollmentRequest;
  nextState: ActivityEnrollmentWorkflowState;
  errorAr?: string;
  errorEn?: string;
} {
  const latestAct = state.activities.find((a) => a.id === act.id) || act;
  if (
    latestAct.status === 'closed' ||
    (latestAct.publicationStatus && latestAct.publicationStatus !== 'published')
  ) {
    return {
      ok: false,
      nextState: state,
      errorAr: 'التسجيل في هذا النشاط مغلق حالياً.',
      errorEn: 'Registration is currently closed for this activity.',
    };
  }

  const approvedCount = state.requests.filter(
    (r) =>
      (!r.requestType || r.requestType === 'enrollment') &&
      r.activityId === latestAct.id &&
      r.status === 'approved'
  ).length;
  const effectiveOccupied = Math.max(latestAct.participantsCount, approvedCount);

  if (effectiveOccupied >= latestAct.capacity) {
    return {
      ok: false,
      nextState: state,
      errorAr: 'اكتملت الطاقة الاستيعابية لهذا النشاط ولا توجد مقاعد شاغرة.',
      errorEn: 'This activity has reached maximum capacity.',
    };
  }

  const applicantEmail = (
    details?.email?.trim() ||
    currentUser?.email ||
    fallbackEmail
  )
    .trim()
    .toLowerCase();
  const applicantUserId =
    currentUser &&
    (!applicantEmail || applicantEmail === currentUser.email.toLowerCase())
      ? currentUser.id
      : state.authUsers.find((u) => u.email.toLowerCase() === applicantEmail)?.id;

  const duplicateActive = state.requests.some(
    (r) =>
      (!r.requestType || r.requestType === 'enrollment') &&
      r.activityId === latestAct.id &&
      (r.status === 'pending' || r.status === 'approved') &&
      ((applicantUserId && r.userId === applicantUserId) ||
        (applicantEmail && r.email?.toLowerCase() === applicantEmail))
  );
  if (duplicateActive) {
    return {
      ok: false,
      nextState: state,
      errorAr: 'لديك طلب تسجيل قائم أو مشاركة مؤكدة بالفعل في هذا النشاط.',
      errorEn: 'You already have an active enrollment or pending request for this activity.',
    };
  }

  const applicant =
    details?.fullName?.trim() || currentUser?.fullName || applicantEmail;
  const newReq: EnrollmentRequest = {
    id: generateSecureId('req'),
    userId: applicantUserId,
    requestType: 'enrollment',
    applicantName: applicant
      ? { ar: applicant, en: applicant }
      : { ar: 'متقدم للتسجيل', en: 'Activity Applicant' },
    activityId: latestAct.id,
    activityTitle: latestAct.title,
    date: todayFormatted(),
    status: 'pending',
    gender: details?.gender || 'male',
    age: details?.age,
    phone: details?.phone,
    email: applicantEmail || undefined,
    educationStage: details?.educationStage,
    interests: details?.interests,
    avatarDataUrl: details?.avatarDataUrl,
    notes: details?.notes?.trim()
      ? { ar: details.notes.trim(), en: details.notes.trim() }
      : undefined,
  };

  return {
    ok: true,
    request: newReq,
    nextState: {
      ...state,
      requests: [newReq, ...state.requests],
    },
  };
}

/**
 * Pure atomic transition: Organizer/Admin reviews an enrollment request.
 * - Enforces activity ownership via `canManageActivity`
 * - Re-checks capacity AT APPROVAL TIME against BOTH `participantsCount` AND current approved requests count
 * - Sequential/simultaneous approvals against remaining seats safely approve only within capacity
 * - Approving an already-approved request is idempotent (increments only once)
 * - Rejecting/waitlisting never inflates participant count
 */
export function reviewEnrollmentRequestTransition(
  state: ActivityEnrollmentWorkflowState,
  requestId: string,
  nextStatus: RequestStatus,
  actingUser: AuthUser | null,
  _rolePermissions?: RolePermissionsMatrix,
  rejectionReason?: string
): {
  ok: boolean;
  targetReq?: EnrollmentRequest;
  targetAct?: ClubActivity;
  nextState: ActivityEnrollmentWorkflowState;
  errorAr?: string;
  errorEn?: string;
} {
  const targetReq = state.requests.find((r) => r.id === requestId);
  if (!targetReq) {
    return {
      ok: false,
      nextState: state,
      errorAr: 'تعذر العثور على الطلب المطلوب.',
      errorEn: 'Target request was not found.',
    };
  }

  const targetAct = state.activities.find((a) => a.id === targetReq.activityId);
  if (!targetAct || !canManageActivity(actingUser, targetAct)) {
    return {
      ok: false,
      nextState: state,
      errorAr: 'ليست لديك صلاحية إدارة المشاركين في هذا النشاط.',
      errorEn: 'You are not authorized to manage enrollments for this activity.',
    };
  }

  const wasApproved = targetReq.status === 'approved';
  const nowApproved = nextStatus === 'approved';

  if (nowApproved && !wasApproved) {
    const currentApprovedRequestsCount = state.requests.filter(
      (r) =>
        (!r.requestType || r.requestType === 'enrollment') &&
        r.activityId === targetAct.id &&
        r.status === 'approved'
    ).length;
    const occupiedSeats = Math.max(
      targetAct.participantsCount,
      currentApprovedRequestsCount
    );
    if (occupiedSeats >= targetAct.capacity) {
      return {
        ok: false,
        nextState: state,
        errorAr:
          'اكتملت الطاقة الاستيعابية للنشاط ولا يمكن قبول مشارك إضافي. يمكنك استخدام قائمة الانتظار.',
        errorEn:
          'Activity capacity is full; cannot approve additional participants. Use Waitlist instead.',
      };
    }
  }

  const cleanReason = rejectionReason?.trim();
  const resolvedRejectionReason: BilingualText | undefined =
    nextStatus === 'rejected'
      ? {
          ar:
            cleanReason ||
            'لم يستوفِ الطلب شروط المشاركة المحددة أو اكتمل العدد المتاح في النشاط.',
          en:
            cleanReason ||
            'Request did not meet participation requirements or activity capacity is full.',
        }
      : undefined;

  const updatedRequests = state.requests.map((r) =>
    r.id === requestId
      ? {
          ...r,
          status: nextStatus,
          rejectionReason:
            nextStatus === 'rejected' ? resolvedRejectionReason : undefined,
        }
      : r
  );

  let updatedActivities = state.activities;
  let updatedEnrolled = state.enrolledByUser;
  const ownerKey = resolveEnrolledOwnerKey(targetReq, state.authUsers);

  if (!wasApproved && nowApproved) {
    updatedActivities = state.activities.map((a) =>
      a.id === targetAct.id
        ? {
            ...a,
            participantsCount: Math.min(a.capacity, a.participantsCount + 1),
          }
        : a
    );
    if (ownerKey) {
      const existingIds = updatedEnrolled[ownerKey] || [];
      if (!existingIds.includes(targetAct.id)) {
        updatedEnrolled = {
          ...updatedEnrolled,
          [ownerKey]: [...existingIds, targetAct.id],
        };
      }
    }
  } else if (wasApproved && !nowApproved) {
    updatedActivities = state.activities.map((a) =>
      a.id === targetAct.id
        ? {
            ...a,
            participantsCount: Math.max(0, a.participantsCount - 1),
          }
        : a
    );
    if (ownerKey) {
      updatedEnrolled = {
        ...updatedEnrolled,
        [ownerKey]: (updatedEnrolled[ownerKey] || []).filter(
          (aid) => aid !== targetAct.id
        ),
      };
    }
  }

  return {
    ok: true,
    targetReq,
    targetAct,
    nextState: {
      ...state,
      activities: updatedActivities,
      requests: updatedRequests,
      enrolledByUser: updatedEnrolled,
    },
  };
}

/**
 * Extracts the valid assigned organizer name from `authUsers` or `members` using `activity.supervisorEmail`.
 * Returns `{ found: false }` if no valid organizer account exists for this activity.
 */
export function resolveActivitySupervisorInfo(
  activity: Pick<ClubActivity, 'supervisorEmail' | 'supervisor'>,
  authUsers: AuthUser[],
  members: ClubMemberRecord[],
  language: Language = 'ar'
): { found: boolean; name?: string; email?: string } {
  const emailLower = activity.supervisorEmail?.trim().toLowerCase();
  if (!emailLower) {
    return { found: false };
  }

  const matchedAuth = authUsers.find(
    (u) =>
      u.email.trim().toLowerCase() === emailLower &&
      u.authStatus === 'active' &&
      (u.role === 'organizer' || u.role === 'admin')
  );
  const matchedMember = members.find(
    (m) =>
      m.email.trim().toLowerCase() === emailLower &&
      m.status === 'active' &&
      (m.role === 'supervisor' || m.role === 'admin')
  );

  if (!matchedAuth && !matchedMember) {
    return { found: false };
  }

  const resolvedName =
    matchedAuth?.fullName?.trim() ||
    (matchedMember
      ? (language === 'ar' ? matchedMember.name.ar : matchedMember.name.en).trim()
      : '') ||
    '';

  if (!resolvedName) {
    return { found: false };
  }

  return {
    found: true,
    name: resolvedName,
    email: matchedAuth?.email || matchedMember?.email,
  };
}

/**
 * Issues and locks an immutable Member Participation Certificate Snapshot.
 * - Requires confirmed attendance & approved enrollment
 * - Extracts supervisor name strictly from the assigned organizer account (`authUsers`/`members`)
 * - Refuses to issue a certificate if the assigned supervisor does not exist
 * - Preserves existing snapshot verbatim if already issued (immune to later account renames)
 */
export function issueParticipationCertificateSnapshot(params: {
  activity: ClubActivity;
  request: EnrollmentRequest;
  holderUser?: AuthUser | null;
  authUsers: AuthUser[];
  members: ClubMemberRecord[];
  existingSnapshots: Record<string, CertificateSnapshot>;
  language?: Language;
}): {
  ok: boolean;
  certId?: string;
  snapshot?: CertificateSnapshot;
  nextSnapshots: Record<string, CertificateSnapshot>;
  errorAr?: string;
  errorEn?: string;
} {
  const {
    activity,
    request,
    holderUser,
    authUsers,
    members,
    existingSnapshots,
    language = 'ar',
  } = params;

  const recipientKey = (request.email || holderUser?.email || request.id)
    .trim()
    .toLowerCase();
  const certId = `cert-part-${activity.id}-${recipientKey}`;

  if (existingSnapshots[certId]) {
    return {
      ok: true,
      certId,
      snapshot: existingSnapshots[certId],
      nextSnapshots: existingSnapshots,
    };
  }

  if (
    request.status !== 'approved' ||
    (!request.attendanceConfirmed && !request.checkedInToday)
  ) {
    return {
      ok: false,
      nextSnapshots: existingSnapshots,
      errorAr: 'يتطلب إصدار شهادة المشاركة اعتماد التسجيل وتأكيد الحضور.',
      errorEn: 'Approved enrollment and confirmed attendance required to issue certificate.',
    };
  }

  const supervisorInfo = resolveActivitySupervisorInfo(
    activity,
    authUsers,
    members,
    language
  );
  if (!supervisorInfo.found || !supervisorInfo.name) {
    return {
      ok: false,
      nextSnapshots: existingSnapshots,
      errorAr: 'لا يمكن إصدار شهادة مشاركة لعدم وجود مشرف/منظّم صالح مسند للنشاط.',
      errorEn: 'Cannot issue participation certificate without an existing assigned organizer.',
    };
  }

  const holderName =
    holderUser?.fullName?.trim() ||
    request.applicantName.ar?.trim() ||
    request.applicantName.en?.trim() ||
    recipientKey;

  const snapshot: CertificateSnapshot = {
    id: certId,
    certificateNumber: `ERTH-PRT-${request.id.slice(-4).toUpperCase()}`,
    holderUserId: request.userId || holderUser?.id,
    holderEmail: recipientKey,
    holderName,
    role: 'member',
    activityId: activity.id,
    activityTitle: { ...activity.title },
    activityIconName: activity.iconName,
    dateRange: activity.dateRange,
    location: { ...activity.location },
    issuedDate: request.date || todayFormatted(),
    kind: 'participation',
    directorName: DEFAULT_CLUB_DIRECTOR_NAME,
    supervisorName: supervisorInfo.name,
    verified: true,
  };

  return {
    ok: true,
    certId,
    snapshot,
    nextSnapshots: { ...existingSnapshots, [certId]: snapshot },
  };
}

/**
 * Issues and locks an immutable Organizer Appreciation Certificate Snapshot.
 * - Director signature ONLY (`supervisorName` strictly undefined)
 * - Extracts organizer holderName at issuance time from `authUsers`/`members`
 * - Preserves existing snapshot verbatim if already issued
 */
export function issueOrganizerCertificateSnapshot(params: {
  activity: ClubActivity;
  authUsers: AuthUser[];
  members: ClubMemberRecord[];
  existingSnapshots: Record<string, CertificateSnapshot>;
  issuedDate?: string;
  indexSeed?: number;
  language?: Language;
}): {
  ok: boolean;
  certId?: string;
  snapshot?: CertificateSnapshot;
  nextSnapshots: Record<string, CertificateSnapshot>;
  errorAr?: string;
  errorEn?: string;
} {
  const {
    activity,
    authUsers,
    members,
    existingSnapshots,
    issuedDate = todayFormatted(),
    indexSeed = 1,
    language = 'ar',
  } = params;

  const certId = `cert-org-${activity.id}`;
  if (existingSnapshots[certId]) {
    return {
      ok: true,
      certId,
      snapshot: existingSnapshots[certId],
      nextSnapshots: existingSnapshots,
    };
  }

  const isPublished =
    !activity.publicationStatus || activity.publicationStatus === 'published';
  if (!isPublished) {
    return {
      ok: false,
      nextSnapshots: existingSnapshots,
      errorAr: 'لا تُصدر شهادة التنظيم قبل نشر النشاط واعتماده.',
      errorEn: 'Organization certificate requires published activity.',
    };
  }

  const organizerInfo = resolveActivitySupervisorInfo(
    activity,
    authUsers,
    members,
    language
  );
  if (!organizerInfo.found || !organizerInfo.name || !organizerInfo.email) {
    return {
      ok: false,
      nextSnapshots: existingSnapshots,
      errorAr: 'لا يمكن إصدار شهادة لمنظّم غير موجود.',
      errorEn: 'Cannot issue certificate for non-existent organizer.',
    };
  }

  const matchedUser = authUsers.find(
    (u) => u.email.trim().toLowerCase() === organizerInfo.email!.toLowerCase()
  );

  const snapshot: CertificateSnapshot = {
    id: certId,
    certificateNumber: `ERTH-ORG-${String(2600 + indexSeed)}`,
    holderUserId: matchedUser?.id,
    holderEmail: organizerInfo.email.toLowerCase(),
    holderName: organizerInfo.name,
    role: 'supervisor',
    activityId: activity.id,
    activityTitle: { ...activity.title },
    activityIconName: activity.iconName,
    dateRange: activity.dateRange,
    location: { ...activity.location },
    issuedDate,
    kind: 'organization',
    directorName: DEFAULT_CLUB_DIRECTOR_NAME,
    supervisorName: undefined,
    verified: true,
  };

  return {
    ok: true,
    certId,
    snapshot,
    nextSnapshots: { ...existingSnapshots, [certId]: snapshot },
  };
}

/**
 * Computes the earned certificates list for Member or Organizer portals.
 * Strictly honors immutable locked snapshots and never fabricates certificates
 * with non-existent supervisors.
 */
export function computeEarnedCertificates(params: {
  activeRole: AccountRole;
  currentUser: AuthUser | null | undefined;
  effectiveEmail: string;
  effectiveFullName: string;
  effectiveJoinedDate: string;
  activities: ClubActivity[];
  supervisedActivities: ClubActivity[];
  myMemberRequests: EnrollmentRequest[];
  enrolledActivities: ClubActivity[];
  authUsers: AuthUser[];
  members: ClubMemberRecord[];
  certificateApprovals: Record<string, boolean>;
  certificateSnapshots: Record<string, CertificateSnapshot>;
  customCertificates: CustomCertificateRecord[];
  language: Language;
}): ParticipationCertificate[] {
  const {
    activeRole,
    currentUser,
    effectiveEmail,
    effectiveFullName,
    effectiveJoinedDate,
    activities,
    supervisedActivities,
    myMemberRequests,
    enrolledActivities,
    authUsers,
    members,
    certificateApprovals,
    certificateSnapshots,
    customCertificates,
    language,
  } = params;

  if (activeRole === 'admin') return [];
  const certs: ParticipationCertificate[] = [];
  const emailLower = effectiveEmail.trim().toLowerCase();

  if (activeRole === 'supervisor') {
    supervisedActivities.forEach((act, idx) => {
      const certId = `cert-org-${act.id}`;
      const snapshot = certificateSnapshots?.[certId];
      const isPublished = !act.publicationStatus || act.publicationStatus === 'published';

      if (snapshot) {
        certs.push({
          id: certId,
          certificateNumber: snapshot.certificateNumber,
          holderName: snapshot.holderName,
          holderEmail: snapshot.holderEmail,
          holderUserId: snapshot.holderUserId,
          role: 'supervisor',
          activityId: snapshot.activityId,
          activityTitle: snapshot.activityTitle,
          activityIconName: snapshot.activityIconName,
          dateRange: snapshot.dateRange,
          location: snapshot.location,
          issuedDate: snapshot.issuedDate,
          kind: 'organization',
          directorName: snapshot.directorName || DEFAULT_CLUB_DIRECTOR_NAME,
          supervisorName: undefined,
          verified: certificateApprovals[certId] ?? snapshot.verified,
        });
        return;
      }

      if (!isPublished && certificateApprovals[certId] !== true) {
        return;
      }

      const orgInfo = resolveActivitySupervisorInfo(act, authUsers, members, language);
      if (!orgInfo.found || !orgInfo.name) {
        return;
      }

      const verified = certificateApprovals[certId] ?? isPublished;
      certs.push({
        id: certId,
        certificateNumber: `ERTH-ORG-${String(2601 + idx)}`,
        holderName: orgInfo.name || effectiveFullName,
        holderEmail: orgInfo.email,
        role: 'supervisor',
        activityId: act.id,
        activityTitle: act.title,
        activityIconName: act.iconName,
        dateRange: act.dateRange,
        location: act.location,
        issuedDate: effectiveJoinedDate,
        kind: 'organization',
        directorName: DEFAULT_CLUB_DIRECTOR_NAME,
        supervisorName: undefined,
        verified,
      });
    });
  }

  const handledPartActivityIds = new Set<string>();
  myMemberRequests
    .filter((r) => !r.requestType || r.requestType === 'enrollment')
    .forEach((matchingReq, idx) => {
      const act = activities.find((a) => a.id === matchingReq.activityId);
      if (!act) return;
      const recipientKey = (matchingReq.email || effectiveEmail || matchingReq.id)
        .trim()
        .toLowerCase();
      const certId = `cert-part-${act.id}-${recipientKey}`;
      const snapshot = certificateSnapshots?.[certId];

      if (snapshot) {
        handledPartActivityIds.add(act.id);
        certs.push({
          id: certId,
          certificateNumber: snapshot.certificateNumber,
          holderName: snapshot.holderName,
          holderEmail: snapshot.holderEmail,
          holderUserId: snapshot.holderUserId,
          role: activeRole,
          activityId: snapshot.activityId,
          activityTitle: snapshot.activityTitle,
          activityIconName: snapshot.activityIconName,
          dateRange: snapshot.dateRange,
          location: snapshot.location,
          issuedDate: snapshot.issuedDate,
          kind: 'participation',
          directorName: snapshot.directorName || DEFAULT_CLUB_DIRECTOR_NAME,
          supervisorName: snapshot.supervisorName,
          verified: certificateApprovals[certId] ?? snapshot.verified,
        });
        return;
      }

      const isEligible =
        matchingReq.status === 'approved' &&
        Boolean(matchingReq.attendanceConfirmed || matchingReq.checkedInToday);
      const verified = certificateApprovals[certId] ?? isEligible;
      if (matchingReq.status !== 'approved' && !verified) {
        return;
      }

      const supInfo = resolveActivitySupervisorInfo(act, authUsers, members, language);
      if (!supInfo.found || !supInfo.name) {
        return;
      }

      handledPartActivityIds.add(act.id);
      certs.push({
        id: certId,
        certificateNumber: `ERTH-PRT-${String(2650 + idx)}`,
        holderName: effectiveFullName,
        holderEmail: recipientKey,
        holderUserId: matchingReq.userId || currentUser?.id,
        role: activeRole,
        activityId: act.id,
        activityTitle: act.title,
        activityIconName: act.iconName,
        dateRange: act.dateRange,
        location: act.location,
        issuedDate: matchingReq.date || effectiveJoinedDate,
        kind: 'participation',
        directorName: DEFAULT_CLUB_DIRECTOR_NAME,
        supervisorName: supInfo.name,
        verified,
      });
    });

  enrolledActivities.forEach((act, idx) => {
    if (handledPartActivityIds.has(act.id)) return;
    const certId = `cert-part-${act.id}-${emailLower || 'member'}`;
    const snapshot = certificateSnapshots?.[certId];
    if (certificateApprovals[certId] !== true && !snapshot) {
      return;
    }
    if (!snapshot) {
      const supInfo = resolveActivitySupervisorInfo(act, authUsers, members, language);
      if (!supInfo.found || !supInfo.name) return;
      certs.push({
        id: certId,
        certificateNumber: `ERTH-PRT-${String(2700 + idx)}`,
        holderName: effectiveFullName,
        holderEmail: emailLower,
        role: activeRole,
        activityId: act.id,
        activityTitle: act.title,
        activityIconName: act.iconName,
        dateRange: act.dateRange,
        location: act.location,
        issuedDate: effectiveJoinedDate,
        kind: 'participation',
        directorName: DEFAULT_CLUB_DIRECTOR_NAME,
        supervisorName: supInfo.name,
        verified: certificateApprovals[certId] ?? true,
      });
      return;
    }
    certs.push({
      id: certId,
      certificateNumber: snapshot.certificateNumber,
      holderName: snapshot.holderName,
      holderEmail: snapshot.holderEmail,
      holderUserId: snapshot.holderUserId,
      role: activeRole,
      activityId: snapshot.activityId,
      activityTitle: snapshot.activityTitle,
      activityIconName: snapshot.activityIconName,
      dateRange: snapshot.dateRange,
      location: snapshot.location,
      issuedDate: snapshot.issuedDate,
      kind: 'participation',
      directorName: snapshot.directorName || DEFAULT_CLUB_DIRECTOR_NAME,
      supervisorName: snapshot.supervisorName,
      verified: certificateApprovals[certId] ?? snapshot.verified,
    });
  });

  customCertificates.forEach((custom) => {
    const idMatches =
      custom.recipientUserId && currentUser?.id
        ? custom.recipientUserId === currentUser.id
        : custom.holderEmail && emailLower
          ? custom.holderEmail.trim().toLowerCase() === emailLower
          : false;
    if (idMatches && custom.role === activeRole) {
      certs.push({
        id: custom.id,
        certificateNumber: custom.certificateNumber,
        holderName: custom.holderName || effectiveFullName,
        holderEmail: custom.holderEmail,
        holderUserId: custom.recipientUserId,
        role: custom.role,
        activityId: custom.activityId,
        activityTitle: custom.activityTitle,
        activityIconName: custom.activityIconName,
        dateRange: custom.dateRange,
        location: custom.location,
        issuedDate: custom.issuedDate,
        kind: custom.kind,
        directorName: custom.directorName || DEFAULT_CLUB_DIRECTOR_NAME,
        supervisorName:
          custom.kind === 'participation' ? custom.supervisorName : undefined,
        verified: certificateApprovals[custom.id] ?? custom.verified,
      });
    }
  });

  return certs;
}

/**
 * Isolated dual-mode store helper used to verify that Sandbox transitions NEVER
 * mutate real production (`local_store`) collections and real users never receive mock data.
 */
export interface DualModeStoreSlice {
  mode: DataSourceMode;
  production: {
    authUsers: AuthUser[];
    members: ClubMemberRecord[];
    activities: ClubActivity[];
    requests: EnrollmentRequest[];
    enrolledByUser: Record<string, string[]>;
    certificateSnapshots: Record<string, CertificateSnapshot>;
  };
  sandbox: {
    authUsers: AuthUser[];
    members: ClubMemberRecord[];
    activities: ClubActivity[];
    requests: EnrollmentRequest[];
    enrolledByUser: Record<string, string[]>;
    certificateSnapshots: Record<string, CertificateSnapshot>;
  };
}

export function selectActiveStoreSlice(slice: DualModeStoreSlice) {
  return slice.mode === 'dev_mock_sandbox' ? slice.sandbox : slice.production;
}

export function updateActiveStoreSlice(
  slice: DualModeStoreSlice,
  updater: (
    current: DualModeStoreSlice['production']
  ) => DualModeStoreSlice['production']
): DualModeStoreSlice {
  if (slice.mode === 'dev_mock_sandbox') {
    return {
      ...slice,
      sandbox: updater(slice.sandbox),
    };
  }
  return {
    ...slice,
    production: updater(slice.production),
  };
}

// ---------------------------------------------------------------------------
// Site Interface Management Domain Logic (RBAC-Guarded Draft / Publish / Restore)
// ---------------------------------------------------------------------------

const DEFAULT_SECTION_ORDER: HomeSectionId[] = [
  'activities',
  'events',
  'news',
  'membership',
];

export function normalizeSiteContentConfig(
  input?: Partial<SiteContentConfig> | null
): SiteContentConfig {
  const base = DEFAULT_SITE_CONTENT;
  const raw = input || {};

  const orderInput = Array.isArray(raw.sectionOrder) ? raw.sectionOrder : [];
  const validOrder = orderInput.filter((id): id is HomeSectionId =>
    DEFAULT_SECTION_ORDER.includes(id)
  );
  const completedOrder = [
    ...validOrder,
    ...DEFAULT_SECTION_ORDER.filter((id) => !validOrder.includes(id)),
  ];

  const defaultBranding = base.branding as SiteBrandingConfig;
  const branding: SiteBrandingConfig = {
    ...defaultBranding,
    ...(raw.branding || {}),
    logoUrl: resolveErthLogoUrl(raw.branding?.logoUrl),
    clubName: {
      ar: raw.branding?.clubName?.ar ?? defaultBranding.clubName.ar,
      en: raw.branding?.clubName?.en ?? defaultBranding.clubName.en,
    },
  };

  return {
    ...base,
    ...raw,
    heroEyebrow: {
      ar: raw.heroEyebrow?.ar ?? base.heroEyebrow.ar,
      en: raw.heroEyebrow?.en ?? base.heroEyebrow.en,
    },
    heroTitlePart1: {
      ar: raw.heroTitlePart1?.ar ?? base.heroTitlePart1!.ar,
      en: raw.heroTitlePart1?.en ?? base.heroTitlePart1!.en,
    },
    heroTitleHighlight: {
      ar: raw.heroTitleHighlight?.ar ?? base.heroTitleHighlight!.ar,
      en: raw.heroTitleHighlight?.en ?? base.heroTitleHighlight!.en,
    },
    heroSubtitle: {
      ar: raw.heroSubtitle?.ar ?? base.heroSubtitle.ar,
      en: raw.heroSubtitle?.en ?? base.heroSubtitle.en,
    },
    heroPrimaryCtaLabel: {
      ar: raw.heroPrimaryCtaLabel?.ar ?? base.heroPrimaryCtaLabel!.ar,
      en: raw.heroPrimaryCtaLabel?.en ?? base.heroPrimaryCtaLabel!.en,
    },
    heroSecondaryCtaLabel: {
      ar: raw.heroSecondaryCtaLabel?.ar ?? base.heroSecondaryCtaLabel!.ar,
      en: raw.heroSecondaryCtaLabel?.en ?? base.heroSecondaryCtaLabel!.en,
    },
    heroSlides:
      raw.heroSlides && raw.heroSlides.length > 0
        ? raw.heroSlides.map((s) => ({ ...s }))
        : (base.heroSlides || []).map((s) => ({ ...s })),
    aboutVision: {
      ar: raw.aboutVision?.ar ?? base.aboutVision.ar,
      en: raw.aboutVision?.en ?? base.aboutVision.en,
    },
    aboutMission: {
      ar: raw.aboutMission?.ar ?? base.aboutMission.ar,
      en: raw.aboutMission?.en ?? base.aboutMission.en,
    },
    aboutHistory: {
      ar: raw.aboutHistory?.ar ?? base.aboutHistory!.ar,
      en: raw.aboutHistory?.en ?? base.aboutHistory!.en,
    },
    aboutQuote: {
      ar: raw.aboutQuote?.ar ?? base.aboutQuote!.ar,
      en: raw.aboutQuote?.en ?? base.aboutQuote!.en,
    },
    footerSlogan: {
      ar: raw.footerSlogan?.ar ?? base.footerSlogan.ar,
      en: raw.footerSlogan?.en ?? base.footerSlogan.en,
    },
    footerCopyright: {
      ar: raw.footerCopyright?.ar ?? base.footerCopyright!.ar,
      en: raw.footerCopyright?.en ?? base.footerCopyright!.en,
    },
    contactLocation: {
      ar: raw.contactLocation?.ar ?? base.contactLocation.ar,
      en: raw.contactLocation?.en ?? base.contactLocation.en,
    },
    contactHours: {
      ar: raw.contactHours?.ar ?? base.contactHours.ar,
      en: raw.contactHours?.en ?? base.contactHours.en,
    },
    contactPhone: raw.contactPhone ?? base.contactPhone,
    contactEmail: raw.contactEmail ?? base.contactEmail,
    visibleSections: {
      activities: raw.visibleSections?.activities ?? base.visibleSections.activities,
      events: raw.visibleSections?.events ?? base.visibleSections.events,
      news: raw.visibleSections?.news ?? base.visibleSections.news,
      membership: raw.visibleSections?.membership ?? base.visibleSections.membership,
    },
    sectionOrder: completedOrder,
    sectionMeta: {
      activities: {
        ...base.sectionMeta!.activities,
        ...(raw.sectionMeta?.activities || {}),
      },
      events: {
        ...base.sectionMeta!.events,
        ...(raw.sectionMeta?.events || {}),
      },
      news: {
        ...base.sectionMeta!.news,
        ...(raw.sectionMeta?.news || {}),
      },
      membership: {
        ...base.sectionMeta!.membership,
        ...(raw.sectionMeta?.membership || {}),
      },
    },
    branding,
    media: {
      ...base.media!,
      ...(raw.media || {}),
    },
  };
}

export interface SiteInterfaceStateSlice {
  published: SiteContentConfig;
  draft: SiteContentConfig | null;
  history: SiteInterfaceRevision[];
}

export function saveSiteInterfaceDraft(params: {
  actingUser: AuthUser | null;
  rolePermissions?: RolePermissionsMatrix;
  state: SiteInterfaceStateSlice;
  nextDraft: SiteContentConfig;
}): {
  ok: boolean;
  nextState: SiteInterfaceStateSlice;
  errorAr?: string;
  errorEn?: string;
} {
  const { actingUser, rolePermissions, state, nextDraft } = params;
  const authCheck = assertAuthorized(actingUser, 'admin:edit_site_content', rolePermissions);
  if (!authCheck.ok) {
    return {
      ok: false,
      nextState: state,
      errorAr: authCheck.errorAr,
      errorEn: authCheck.errorEn,
    };
  }

  return {
    ok: true,
    nextState: {
      ...state,
      draft: normalizeSiteContentConfig(nextDraft),
    },
  };
}

export function publishSiteInterfaceConfig(params: {
  actingUser: AuthUser | null;
  rolePermissions?: RolePermissionsMatrix;
  state: SiteInterfaceStateSlice;
  configToPublish?: SiteContentConfig;
  note?: string;
}): {
  ok: boolean;
  nextState: SiteInterfaceStateSlice;
  revision?: SiteInterfaceRevision;
  errorAr?: string;
  errorEn?: string;
} {
  const { actingUser, rolePermissions, state, configToPublish, note } = params;
  const authCheck = assertAuthorized(actingUser, 'admin:edit_site_content', rolePermissions);
  if (!authCheck.ok) {
    return {
      ok: false,
      nextState: state,
      errorAr: authCheck.errorAr,
      errorEn: authCheck.errorEn,
    };
  }

  const targetConfig = normalizeSiteContentConfig(
    configToPublish || state.draft || state.published
  );
  const previousRevision: SiteInterfaceRevision = {
    id: generateSecureId('site-rev'),
    savedAt: new Date().toISOString().slice(0, 16).replace('T', ' ').replace(/-/g, '/'),
    savedBy: actingUser?.fullName || actingUser?.email || 'Site Admin',
    note: note?.trim() || 'نسخة منشورة سابقة قبل التحديث',
    config: normalizeSiteContentConfig(state.published),
  };

  return {
    ok: true,
    revision: previousRevision,
    nextState: {
      published: targetConfig,
      draft: null,
      history: [previousRevision, ...state.history].slice(0, 12),
    },
  };
}

export function discardSiteInterfaceDraft(params: {
  actingUser: AuthUser | null;
  rolePermissions?: RolePermissionsMatrix;
  state: SiteInterfaceStateSlice;
}): {
  ok: boolean;
  nextState: SiteInterfaceStateSlice;
  errorAr?: string;
  errorEn?: string;
} {
  const { actingUser, rolePermissions, state } = params;
  const authCheck = assertAuthorized(actingUser, 'admin:edit_site_content', rolePermissions);
  if (!authCheck.ok) {
    return {
      ok: false,
      nextState: state,
      errorAr: authCheck.errorAr,
      errorEn: authCheck.errorEn,
    };
  }

  return {
    ok: true,
    nextState: {
      ...state,
      draft: null,
    },
  };
}

export function restoreSiteInterfaceRevision(params: {
  actingUser: AuthUser | null;
  rolePermissions?: RolePermissionsMatrix;
  state: SiteInterfaceStateSlice;
  revisionId: string;
  publishImmediately?: boolean;
}): {
  ok: boolean;
  nextState: SiteInterfaceStateSlice;
  restoredConfig?: SiteContentConfig;
  errorAr?: string;
  errorEn?: string;
} {
  const { actingUser, rolePermissions, state, revisionId, publishImmediately } = params;
  const authCheck = assertAuthorized(actingUser, 'admin:edit_site_content', rolePermissions);
  if (!authCheck.ok) {
    return {
      ok: false,
      nextState: state,
      errorAr: authCheck.errorAr,
      errorEn: authCheck.errorEn,
    };
  }

  const targetRev = state.history.find((r) => r.id === revisionId);
  if (!targetRev) {
    return {
      ok: false,
      nextState: state,
      errorAr: 'تعذر العثور على النسخة السابقة المحددة.',
      errorEn: 'Requested site revision was not found.',
    };
  }

  const restored = normalizeSiteContentConfig(targetRev.config);
  if (!publishImmediately) {
    return {
      ok: true,
      restoredConfig: restored,
      nextState: {
        ...state,
        draft: restored,
      },
    };
  }

  const publishedRes = publishSiteInterfaceConfig({
    actingUser,
    rolePermissions,
    state,
    configToPublish: restored,
    note: `استعادة نسخة (${targetRev.savedAt})`,
  });
  return {
    ok: publishedRes.ok,
    nextState: publishedRes.nextState,
    restoredConfig: restored,
    errorAr: publishedRes.errorAr,
    errorEn: publishedRes.errorEn,
  };
}

export function evaluateImageDimensions(
  width: number,
  height: number,
  byteSize?: number
): {
  quality: 'high' | 'acceptable' | 'low';
  warningAr?: string;
  warningEn?: string;
} {
  if (width < 320 || height < 200) {
    return {
      quality: 'low',
      warningAr: `الدقة منخفضة جداً (${width}×${height} بكسل) وقد تظهر الصورة مشوشة في البنرات.`,
      warningEn: `Resolution is very low (${width}x${height}px); banner may look blurry.`,
    };
  }
  if (byteSize !== undefined && byteSize > 2 * 1024 * 1024) {
    return {
      quality: 'low',
      warningAr: 'حجم الصورة يتجاوز 2MB وقد يبطئ التحميل والتخزين المحلي.',
      warningEn: 'Image file exceeds 2MB and may slow loading.',
    };
  }
  if (width >= 1000 && height >= 500) {
    return { quality: 'high' };
  }
  return { quality: 'acceptable' };
}
