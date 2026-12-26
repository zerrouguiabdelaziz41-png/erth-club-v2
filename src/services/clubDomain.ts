import {
  AccountRole,
  AuthUser,
  BilingualText,
  ClubActivity,
  ClubMemberRecord,
  ClubNotification,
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
  };
  sandbox: {
    authUsers: AuthUser[];
    members: ClubMemberRecord[];
    activities: ClubActivity[];
    requests: EnrollmentRequest[];
    enrolledByUser: Record<string, string[]>;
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
