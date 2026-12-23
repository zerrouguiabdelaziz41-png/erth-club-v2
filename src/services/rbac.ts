import {
  AccountRole,
  AuthUser,
  ClubActivity,
  PageId,
  RbacRole,
  RolePermissionsMatrix,
} from '../types';
import { DEFAULT_ROLE_PERMISSIONS } from '../data/clubData';

/**
 * Independent Role-Based Access Control (RBAC) Layer — Erth Club
 *
 * Designed to mirror future Supabase Row-Level Security (RLS) policies and JWT claims:
 *   - Roles are strictly canonical: 'member' | 'organizer' | 'admin'
 *   - Membership approval ('approved') is strictly decoupled from auth account status ('active')
 *   - Permissions are derived exclusively from the verified AuthUser record (never UI role toggles)
 */

export type PermissionAction =
  | 'portal:view_member_dashboard'
  | 'portal:view_organizer_dashboard'
  | 'portal:view_admin_dashboard'
  | 'member:enroll_activities'
  | 'member:propose_activities'
  | 'member:apply_organizer'
  | 'member:download_certificates'
  | 'organizer:create_drafts'
  | 'organizer:submit_activities'
  | 'organizer:manage_participants'
  | 'organizer:send_messages'
  | 'organizer:submit_reports'
  | 'organizer:request_edit_or_delete'
  | 'admin:review_membership_applications'
  | 'admin:approve_activities_and_edits'
  | 'admin:manage_members_and_roles'
  | 'admin:edit_site_content'
  | 'admin:accredit_certificates';

export function toCanonicalRole(role: AccountRole | RbacRole | null | undefined): RbacRole | null {
  if (!role) return null;
  if (role === 'supervisor' || role === 'organizer') return 'organizer';
  if (role === 'admin') return 'admin';
  return 'member';
}

export function toUiRole(role: RbacRole | AccountRole | null | undefined): AccountRole {
  if (role === 'admin') return 'admin';
  if (role === 'organizer' || role === 'supervisor') return 'supervisor';
  return 'member';
}

export function getCanonicalRoleLabel(role: RbacRole | null, isAr: boolean): string {
  if (role === 'admin') return isAr ? 'مدير الموقع' : 'Site Admin';
  if (role === 'organizer') return isAr ? 'منظم نشاط' : 'Activity Organizer';
  if (role === 'member') return isAr ? 'عضو معتمد' : 'Approved Member';
  return isAr ? 'متقدم للعضوية' : 'Membership Applicant';
}

/**
 * Checks whether an authenticated user has completed club membership approval
 * (or holds an administrative/organizer role assigned by administration).
 */
export function canEnterApprovedPortal(user: AuthUser | null | undefined): boolean {
  if (!user) return false;
  if (user.authStatus !== 'active') return false;
  if (!user.role) return false;
  if (user.role === 'admin' || user.role === 'organizer') {
    return user.membershipStatus === 'approved';
  }
  return user.role === 'member' && user.membershipStatus === 'approved';
}

/**
 * Determines which page a user should land on immediately after unified sign-in.
 */
export function resolvePostLoginDestination(user: AuthUser | null | undefined): {
  page: PageId;
  uiRole: AccountRole;
  portalAllowed: boolean;
} {
  if (!user || user.authStatus !== 'active') {
    return { page: 'home', uiRole: 'member', portalAllowed: false };
  }
  // Account page renders RouteGuard, which enforces pending/rejected status gate if not approved.
  return {
    page: 'account',
    uiRole: toUiRole(user.role),
    portalAllowed: canEnterApprovedPortal(user),
  };
}

/**
 * Checks whether a verified user is permitted to open a target dashboard UI role.
 * Notice: pending/rejected applicants are blocked from ALL role dashboards.
 */
export function canAccessDashboard(
  user: AuthUser | null | undefined,
  targetUiRole: AccountRole
): boolean {
  if (!canEnterApprovedPortal(user) || !user) return false;
  const targetCanonical = toCanonicalRole(targetUiRole);
  if (user.role === 'admin') return true;
  if (user.role === 'organizer') {
    return targetCanonical === 'organizer' || targetCanonical === 'member';
  }
  return targetCanonical === 'member';
}

/**
 * Central RBAC permission check factoring both verified user role + matrix policy.
 */
export function hasPermission(
  user: AuthUser | null | undefined,
  action: PermissionAction,
  matrix: RolePermissionsMatrix = DEFAULT_ROLE_PERMISSIONS
): boolean {
  if (!user || user.authStatus !== 'active') return false;
  if (!canEnterApprovedPortal(user)) return false;

  const role = user.role;

  switch (action) {
    case 'portal:view_member_dashboard':
      return role === 'member' || role === 'organizer' || role === 'admin';
    case 'portal:view_organizer_dashboard':
      return role === 'organizer' || role === 'admin';
    case 'portal:view_admin_dashboard':
      return role === 'admin';

    case 'member:enroll_activities':
      return (role === 'member' || role === 'organizer' || role === 'admin') && matrix.member.canEnrollActivities;
    case 'member:propose_activities':
      return (role === 'member' || role === 'organizer' || role === 'admin') && matrix.member.canProposeActivities;
    case 'member:apply_organizer':
      return role === 'member' && matrix.member.canApplyOrganizer;
    case 'member:download_certificates':
      return (role === 'member' || role === 'organizer' || role === 'admin') && matrix.member.canDownloadCertificates;

    case 'organizer:create_drafts':
      return (role === 'organizer' || role === 'admin') && matrix.supervisor.canCreateDrafts;
    case 'organizer:submit_activities':
      return (role === 'organizer' || role === 'admin') && matrix.supervisor.canSubmitNewActivities;
    case 'organizer:manage_participants':
      return (role === 'organizer' || role === 'admin') && matrix.supervisor.canManageParticipants;
    case 'organizer:send_messages':
      return (role === 'organizer' || role === 'admin') && matrix.supervisor.canSendParticipantMessages;
    case 'organizer:submit_reports':
      return (role === 'organizer' || role === 'admin') && matrix.supervisor.canSubmitActivityReports;
    case 'organizer:request_edit_or_delete':
      return role === 'organizer' || role === 'admin';

    case 'admin:review_membership_applications':
      return role === 'admin' && matrix.admin.canManageMembersAndRoles;
    case 'admin:approve_activities_and_edits':
      return role === 'admin' && matrix.admin.canApproveActivitiesAndEdits;
    case 'admin:manage_members_and_roles':
      return role === 'admin' && matrix.admin.canManageMembersAndRoles;
    case 'admin:edit_site_content':
      return role === 'admin' && matrix.admin.canEditSiteContent;
    case 'admin:accredit_certificates':
      return role === 'admin' && matrix.admin.canAccreditCertificates;

    default:
      return false;
  }
}

export function assertAuthorized(
  user: AuthUser | null | undefined,
  action: PermissionAction,
  matrix?: RolePermissionsMatrix
): { ok: true } | { ok: false; errorAr: string; errorEn: string } {
  if (!user) {
    return {
      ok: false,
      errorAr: 'يجب تسجيل الدخول لتنفيذ هذا الإجراء.',
      errorEn: 'Authentication required to perform this action.',
    };
  }
  if (user.authStatus !== 'active') {
    return {
      ok: false,
      errorAr: 'تم تعليق هذا الحساب ولا يمكنه تنفيذ العملية.',
      errorEn: 'This account is suspended and cannot perform this action.',
    };
  }
  if (user.membershipStatus !== 'approved') {
    return {
      ok: false,
      errorAr: 'لا يمكن الوصول قبل اعتماد طلب الانضمام من إدارة النادي.',
      errorEn: 'Access blocked until club administration approves the membership application.',
    };
  }
  if (!hasPermission(user, action, matrix)) {
    return {
      ok: false,
      errorAr: 'ليست لديك الصلاحية اللازمة لتنفيذ هذا الإجراء.',
      errorEn: 'Insufficient permissions for this action.',
    };
  }
  return { ok: true };
}

/**
 * Checks whether an authenticated user is authorized to manage a specific activity.
 * Admins can manage any activity; Organizers can ONLY manage activities explicitly
 * assigned to their own email (never unassigned activities).
 */
export function canManageActivity(
  user: AuthUser | null | undefined,
  activity: Pick<ClubActivity, 'supervisorEmail'> | null | undefined
): boolean {
  if (!canEnterApprovedPortal(user) || !user || !activity) return false;
  if (user.role === 'admin') return true;
  if (user.role === 'organizer') {
    const ownerEmail = activity.supervisorEmail?.trim().toLowerCase();
    return Boolean(ownerEmail) && ownerEmail === user.email.trim().toLowerCase();
  }
  return false;
}

/**
 * Checks whether a user may directly edit or delete an activity without Admin approval.
 * Organizers may ONLY mutate their own unpublished drafts/rejected proposals directly;
 * published or pending activities require submitting an edit/delete request to Admin.
 */
export function canMutateActivityDirect(
  user: AuthUser | null | undefined,
  activity: Pick<ClubActivity, 'supervisorEmail' | 'publicationStatus'> | null | undefined
): boolean {
  if (!canManageActivity(user, activity) || !user || !activity) return false;
  if (user.role === 'admin') return true;
  return (
    activity.publicationStatus === 'draft' ||
    activity.publicationStatus === 'rejected'
  );
}

