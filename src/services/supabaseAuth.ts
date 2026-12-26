import type { AuthError } from '@supabase/supabase-js';
import {
  AuthAccountStatus,
  AuthAttemptResult,
  ClubMemberRecord,
  AuthUser,
  BilingualText,
  MembershipApplication,
  MembershipApplicationStatus,
  PasswordRecoveryResult,
  RbacRole,
} from '../types';
import { resolvePostLoginDestination } from './rbac';
import { getSupabaseClient } from './supabaseClient';

/**
 * Erth Club — Supabase Auth, Profiles & Membership Applications Integration
 * ---------------------------------------------------------------------------
 * SECURITY RULES:
 *  - Public publishable key only (never service_role / sb_secret).
 *  - Role and membership_status are read strictly from public.profiles.
 *  - Never sends `role` in signUp metadata; never writes to profiles on signup.
 *  - Suspended accounts (auth_status === 'suspended') are signed out and blocked.
 *  - Never stores base64 images (`data:`) in avatar_url.
 *  - Sandbox mode is disabled in production builds.
 */

export const IS_SANDBOX_ENABLED =
  typeof import.meta !== 'undefined' ? !import.meta.env?.PROD : false;

interface ProfileRow {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  role: RbacRole | null;
  membership_status: MembershipApplicationStatus | null;
  auth_status: AuthAccountStatus | null;
  membership_number: string | null;
  rejection_reason: string | null;
  created_at: string | null;
  updated_at: string | null;
}

interface MembershipApplicationRow {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  age: string | null;
  committee: BilingualText | string | null;
  bio: string | null;
  status: Exclude<MembershipApplicationStatus, 'none'>;
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  rejection_reason: string | null;
  attempt_number: number | null;
}

export interface SupabaseSignUpInput {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  age: string;
  committee: BilingualText;
  bio?: string;
}

export interface SupabaseReapplyInput {
  fullName: string;
  phone: string;
  age: string;
  committee: BilingualText;
  bio?: string;
}

function formatIsoDate(value: string | null | undefined): string {
  if (!value) return '';
  return value.slice(0, 10).replace(/-/g, '/');
}

function normalizeCommittee(raw: BilingualText | string | null | undefined): BilingualText {
  if (raw && typeof raw === 'object' && 'ar' in raw && 'en' in raw) {
    return {
      ar: String(raw.ar || ''),
      en: String(raw.en || ''),
    };
  }
  const text = typeof raw === 'string' ? raw : '';
  return { ar: text, en: text };
}

function normalizeRole(role: string | null | undefined): RbacRole | null {
  if (role === 'admin' || role === 'organizer' || role === 'member') {
    return role;
  }
  return null;
}

function normalizeMembershipStatus(
  status: string | null | undefined
): MembershipApplicationStatus {
  if (
    status === 'none' ||
    status === 'pending' ||
    status === 'approved' ||
    status === 'rejected'
  ) {
    return status;
  }
  return 'none';
}

function normalizeAuthStatus(status: string | null | undefined): AuthAccountStatus {
  return status === 'suspended' ? 'suspended' : 'active';
}

export function isValidAvatarUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (/^data:/i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function mapProfileRowToAuthUser(row: ProfileRow): AuthUser {
  const safeAvatar =
    row.avatar_url && isValidAvatarUrl(row.avatar_url) ? row.avatar_url : undefined;

  return {
    id: row.id,
    email: row.email || '',
    fullName: row.full_name || '',
    phone: row.phone || undefined,
    avatarDataUrl: safeAvatar,
    passwordHash: '',
    passwordSalt: '',
    authStatus: normalizeAuthStatus(row.auth_status),
    role: normalizeRole(row.role),
    membershipStatus: normalizeMembershipStatus(row.membership_status),
    membershipNumber: row.membership_number || undefined,
    rejectionReason: row.rejection_reason || undefined,
    createdAt: formatIsoDate(row.created_at),
    updatedAt: formatIsoDate(row.updated_at),
    isMock: false,
  };
}

export function mapApplicationRowToDomain(
  row: MembershipApplicationRow
): MembershipApplication {
  return {
    id: row.id,
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone || '',
    age: row.age || '',
    committee: normalizeCommittee(row.committee),
    bio: row.bio || undefined,
    status: row.status,
    submittedAt: formatIsoDate(row.submitted_at),
    reviewedAt: row.reviewed_at ? formatIsoDate(row.reviewed_at) : undefined,
    reviewedByEmail: row.reviewed_by || undefined,
    rejectionReason: row.rejection_reason || undefined,
    attemptNumber: row.attempt_number && row.attempt_number > 0 ? row.attempt_number : 1,
    isMock: false,
  };
}

export function translateSupabaseError(
  error: AuthError | { message?: string } | null | undefined,
  fallbackAr: string,
  fallbackEn: string
): { errorAr: string; errorEn: string } {
  const msg = (error?.message || '').toLowerCase();

  if (msg.includes('invalid login credentials')) {
    return {
      errorAr: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      errorEn: 'Incorrect email or password.',
    };
  }
  if (msg.includes('email not confirmed')) {
    return {
      errorAr: 'يرجى تأكيد بريدك الإلكتروني عبر الرابط المرسل قبل تسجيل الدخول.',
      errorEn: 'Please confirm your email address via the link sent before signing in.',
    };
  }
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return {
      errorAr: 'هذا البريد الإلكتروني مسجل بالفعل. يرجى تسجيل الدخول أو استعادة كلمة المرور.',
      errorEn: 'This email is already registered. Please sign in or reset your password.',
    };
  }
  if (msg.includes('password should be at least') || msg.includes('weak password')) {
    return {
      errorAr: 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.',
      errorEn: 'Password must be at least 6 characters long.',
    };
  }
  if (msg.includes('rate limit') || msg.includes('too many requests') || msg.includes('for security purposes')) {
    return {
      errorAr: 'تم إرسال عدة محاولات متتالية. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.',
      errorEn: 'Too many attempts. Please wait a moment and try again.',
    };
  }
  if (msg.includes('invalid email')) {
    return {
      errorAr: 'صيغة البريد الإلكتروني غير صحيحة.',
      errorEn: 'Invalid email address format.',
    };
  }
  if (msg.includes('new password should be different')) {
    return {
      errorAr: 'يجب أن تكون كلمة المرور الجديدة مختلفة عن السابقة.',
      errorEn: 'New password must be different from your current password.',
    };
  }

  return {
    errorAr: fallbackAr,
    errorEn: fallbackEn,
  };
}

/**
 * Cleans all legacy local auth/password/application keys from localStorage.
 */
export function clearAuthArtifactsFromStorage(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem('erth_auth_users_v1');
    window.localStorage.removeItem('erth_auth_session_v1');
    window.localStorage.removeItem('erth_membership_apps_v1');
    window.localStorage.removeItem('erth_role_passwords_v1');

    const rawMembers = window.localStorage.getItem('erth_members_v2');
    if (rawMembers) {
      const parsed = JSON.parse(rawMembers) as Record<string, unknown>[];
      if (Array.isArray(parsed)) {
        const sanitized = parsed.map((entry) => {
          if (entry && typeof entry === 'object' && 'password' in entry) {
            const { password: _removed, ...rest } = entry;
            return rest;
          }
          return entry;
        });
        window.localStorage.setItem('erth_members_v2', JSON.stringify(sanitized));
      }
    }
  } catch {
    // Ignore storage access errors
  }
}

export async function fetchProfileById(userId: string): Promise<AuthUser | null> {
  const supabase = await getSupabaseClient();
  if (!supabase || !userId) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, email, full_name, phone, avatar_url, role, membership_status, auth_status, membership_number, rejection_reason, created_at, updated_at'
    )
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return mapProfileRowToAuthUser(data as ProfileRow);
}

export function isApprovedActiveClubMemberProfile(row: {
  membership_status: MembershipApplicationStatus | null;
  auth_status: AuthAccountStatus | null;
}): boolean {
  return row.membership_status === 'approved' && row.auth_status === 'active';
}

export async function fetchClubMembersFromSupabase(
  role: RbacRole | null
): Promise<{ ok: boolean; members: ClubMemberRecord[]; error?: string }> {
  if (role !== 'admin') {
    return { ok: false, members: [], error: 'Administrator access is required.' };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return { ok: false, members: [], error: 'Database service is unavailable.' };
  }

  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, email, full_name, phone, avatar_url, role, membership_status, auth_status, membership_number, created_at'
    )
    .eq('membership_status', 'approved')
    .eq('auth_status', 'active')
    .order('created_at', { ascending: false });

  if (error || !data) {
    return {
      ok: false,
      members: [],
      error: error?.message || 'Unable to load profiles.',
    };
  }

  const members: ClubMemberRecord[] = (data as Array<{
    id: string;
    email: string | null;
    full_name: string | null;
    phone: string | null;
    avatar_url: string | null;
    role: RbacRole | null;
    membership_status: MembershipApplicationStatus | null;
    auth_status: AuthAccountStatus | null;
    membership_number: string | null;
    created_at: string | null;
  }>).filter(isApprovedActiveClubMemberProfile).map((row) => {
    const name = row.full_name?.trim() || row.email?.split('@')[0] || 'ERTH member';
    return {
      id: row.id,
      membershipNumber: row.membership_number || undefined,
      name: { ar: name, en: name },
      email: row.email || '',
      role: row.role === 'admin' ? 'admin' : row.role === 'organizer' ? 'supervisor' : 'member',
      committee: { ar: '', en: '' },
      joinedDate: formatIsoDate(row.created_at),
      status: row.auth_status === 'suspended' ? 'inactive' : 'active',
      phone: row.phone || undefined,
      avatarDataUrl:
        row.avatar_url && isValidAvatarUrl(row.avatar_url) ? row.avatar_url : undefined,
    };
  });

  return { ok: true, members };
}

export async function fetchMembershipApplications(
  role: RbacRole | null,
  userId: string
): Promise<MembershipApplication[]> {
  const supabase = await getSupabaseClient();
  if (!supabase || !userId) return [];

  let query = supabase
    .from('membership_applications')
    .select(
      'id, user_id, full_name, email, phone, age, committee, bio, status, submitted_at, reviewed_at, reviewed_by, rejection_reason, attempt_number'
    );

  if (role !== 'admin') {
    query = query.eq('user_id', userId);
  }

  const { data, error } = await query.order('submitted_at', { ascending: false });
  if (error || !data) return [];

  return (data as MembershipApplicationRow[]).map(mapApplicationRowToDomain);
}

export async function signUpWithSupabase(input: SupabaseSignUpInput): Promise<{
  ok: boolean;
  needsEmailConfirmation?: boolean;
  user?: AuthUser | null;
  errorAr?: string;
  errorEn?: string;
}> {
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanName = input.fullName.trim();
  const cleanPhone = input.phone.trim();

  if (!cleanName || !cleanEmail || !cleanPhone || !input.age) {
    return {
      ok: false,
      errorAr: 'يرجى تعبئة جميع الحقول المطلوبة.',
      errorEn: 'Please fill in all required fields.',
    };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return {
      ok: false,
      errorAr: 'صيغة البريد الإلكتروني غير صحيحة.',
      errorEn: 'Invalid email address format.',
    };
  }
  if (!input.password || input.password.length < 6) {
    return {
      ok: false,
      errorAr: 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.',
      errorEn: 'Password must be at least 6 characters long.',
    };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      errorAr: 'تعذر الاتصال بخدمة الحسابات حالياً. يرجى المحاولة لاحقاً.',
      errorEn: 'Unable to reach the authentication service right now.',
    };
  }

  const redirectTo =
    typeof window !== 'undefined' ? window.location.origin : undefined;

  // Database trigger creates profiles & membership_applications automatically.
  // Never pass `role` and never insert rows directly from the client.
  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: input.password,
    options: {
      emailRedirectTo: redirectTo,
      data: {
        full_name: cleanName,
        phone: cleanPhone,
        age: String(input.age),
        committee: {
          ar: input.committee.ar,
          en: input.committee.en,
        },
        bio: input.bio?.trim() || '',
      },
    },
  });

  if (error) {
    const translated = translateSupabaseError(
      error,
      'تعذر إرسال طلب الانضمام. يرجى المحاولة مجدداً.',
      'Could not submit membership application. Please try again.'
    );
    return { ok: false, ...translated };
  }

  if (!data.session) {
    return {
      ok: true,
      needsEmailConfirmation: true,
      user: null,
    };
  }

  const profile = await fetchProfileById(data.session.user.id);
  return {
    ok: true,
    needsEmailConfirmation: false,
    user: profile,
  };
}

export async function signInWithSupabase(
  email: string,
  password: string
): Promise<AuthAttemptResult> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return {
      ok: false,
      errorAr: 'يرجى التحقق من صحة البريد الإلكتروني.',
      errorEn: 'Please verify your email address.',
    };
  }
  if (!password || password.length < 6) {
    return {
      ok: false,
      errorAr: 'يرجى إدخال كلمة المرور بشكل صحيح (6 أحرف على الأقل).',
      errorEn: 'Please enter a valid password (minimum 6 characters).',
    };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      errorAr: 'تعذر الاتصال بخدمة المصادقة حالياً. يرجى التحقق من إعدادات Supabase.',
      errorEn: 'Authentication service is unavailable. Please verify Supabase configuration.',
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error || !data.user) {
    const translated = translateSupabaseError(
      error,
      'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      'Incorrect email or password.'
    );
    return { ok: false, ...translated };
  }

  // Strictly read role, membership_status, and auth_status from public.profiles ONLY.
  const profile = await fetchProfileById(data.user.id);
  if (!profile) {
    await supabase.auth.signOut();
    return {
      ok: false,
      errorAr: 'تعذر تحميل ملف الحساب من قاعدة البيانات. يرجى التواصل مع إدارة النادي.',
      errorEn: 'Unable to load account profile. Please contact club administration.',
    };
  }

  if (profile.authStatus === 'suspended') {
    await supabase.auth.signOut();
    return {
      ok: false,
      errorAr: 'تم تعليق حساب الدخول الخاص بك. يرجى مراجعة إدارة النادي.',
      errorEn: 'Your login account is suspended. Please contact club administration.',
    };
  }

  const dest = resolvePostLoginDestination(profile);
  return {
    ok: true,
    user: profile,
    role: dest.uiRole,
    rbacRole: profile.role,
    membershipStatus: profile.membershipStatus,
    isSandbox: false,
    targetPage: dest.page,
  };
}

export async function signOutWithSupabase(): Promise<void> {
  const supabase = await getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore sign-out errors
  }
}

export async function requestPasswordRecoverySupabase(
  email: string
): Promise<PasswordRecoveryResult> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return {
      ok: false,
      errorAr: 'يرجى إدخال بريد إلكتروني صحيح.',
      errorEn: 'Please enter a valid email address.',
    };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      errorAr: 'تعذر الاتصال بخدمة استعادة كلمة المرور حالياً.',
      errorEn: 'Password recovery service is unavailable right now.',
    };
  }

  const redirectTo =
    typeof window !== 'undefined' ? window.location.origin : undefined;

  const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo,
  });

  if (error) {
    const translated = translateSupabaseError(
      error,
      'تعذر إرسال رابط إعادة تعيين كلمة المرور. يرجى المحاولة لاحقاً.',
      'Could not send password reset link. Please try again later.'
    );
    return { ok: false, ...translated };
  }

  return { ok: true };
}

export async function updatePasswordSupabase(newPassword: string): Promise<{
  ok: boolean;
  errorAr?: string;
  errorEn?: string;
}> {
  const cleanPassword = newPassword.trim();
  if (cleanPassword.length < 6) {
    return {
      ok: false,
      errorAr: 'يجب أن تتكون كلمة المرور الجديدة من 6 أحرف على الأقل.',
      errorEn: 'New password must be at least 6 characters long.',
    };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      errorAr: 'تعذر الاتصال بخدمة الحسابات حالياً.',
      errorEn: 'Authentication service is unavailable right now.',
    };
  }

  const { error } = await supabase.auth.updateUser({ password: cleanPassword });
  if (error) {
    const translated = translateSupabaseError(
      error,
      'تعذر تحديث كلمة المرور. يرجى المحاولة مجدداً.',
      'Could not update password. Please try again.'
    );
    return { ok: false, ...translated };
  }

  return { ok: true };
}

export async function reapplyForMembershipSupabase(
  input: SupabaseReapplyInput
): Promise<{
  ok: boolean;
  errorAr?: string;
  errorEn?: string;
}> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      errorAr: 'تعذر الاتصال بقاعدة البيانات حالياً.',
      errorEn: 'Database service is unavailable right now.',
    };
  }

  const { error } = await supabase.rpc('reapply_for_membership', {
    p_full_name: input.fullName.trim(),
    p_phone: input.phone.trim(),
    p_age: String(input.age),
    p_committee: {
      ar: input.committee.ar,
      en: input.committee.en,
    },
    p_bio: input.bio?.trim() || null,
  });

  if (error) {
    const translated = translateSupabaseError(
      error,
      'تعذر إعادة تقديم طلب العضوية. يرجى التحقق من البيانات والمحاولة مجدداً.',
      'Could not re-submit membership application. Please check your details and try again.'
    );
    return { ok: false, ...translated };
  }

  return { ok: true };
}

export async function reviewMembershipApplicationSupabase(
  applicationId: string,
  approve: boolean,
  reason?: string
): Promise<{
  ok: boolean;
  errorAr?: string;
  errorEn?: string;
}> {
  const cleanReason = (reason || '').trim();
  if (!approve && !cleanReason) {
    return {
      ok: false,
      errorAr: 'يرجى كتابة سبب الرفض ليظهر للمتقدم.',
      errorEn: 'Please provide a clear rejection reason for the applicant.',
    };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      errorAr: 'تعذر الاتصال بقاعدة البيانات حالياً.',
      errorEn: 'Database service is unavailable right now.',
    };
  }

  const { error } = await supabase.rpc('review_membership_application', {
    p_application_id: applicationId,
    p_approve: approve,
    p_reason: approve ? null : cleanReason,
  });

  if (error) {
    const translated = translateSupabaseError(
      error,
      'تعذر تنفيذ قرار مراجعة الطلب. يرجى التأكد من صلاحياتك والمحاولة مجدداً.',
      'Could not save application review decision. Please verify your permissions and retry.'
    );
    return { ok: false, ...translated };
  }

  return { ok: true };
}

export async function updateProfileSupabase(
  userId: string,
  updates: {
    fullName?: string;
    phone?: string;
    avatarUrl?: string | null;
  }
): Promise<{
  ok: boolean;
  profile?: AuthUser;
  errorAr?: string;
  errorEn?: string;
}> {
  const supabase = await getSupabaseClient();
  if (!supabase || !userId) {
    return {
      ok: false,
      errorAr: 'تعذر الاتصال بقاعدة البيانات حالياً.',
      errorEn: 'Database service is unavailable right now.',
    };
  }

  const payload: Record<string, string | null> = {};
  if (typeof updates.fullName === 'string') {
    const cleanName = updates.fullName.trim();
    if (!cleanName) {
      return {
        ok: false,
        errorAr: 'يرجى إدخال الاسم الكامل للملف الشخصي.',
        errorEn: 'Please enter your full name.',
      };
    }
    payload.full_name = cleanName;
  }
  if (typeof updates.phone === 'string') {
    payload.phone = updates.phone.trim() || null;
  }
  if (updates.avatarUrl !== undefined) {
    const nextAvatar = updates.avatarUrl ? updates.avatarUrl.trim() : null;
    if (nextAvatar && !isValidAvatarUrl(nextAvatar)) {
      return {
        ok: false,
        errorAr:
          'لا يمكن حفظ صور base64 مباشرة في قاعدة البيانات. يرجى استخدام رابط صورة صالح (https://).',
        errorEn:
          'Base64 images cannot be stored in the database. Please provide a valid http(s) image URL.',
      };
    }
    payload.avatar_url = nextAvatar || null;
  }

  if (Object.keys(payload).length === 0) {
    return { ok: true };
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select(
      'id, email, full_name, phone, avatar_url, role, membership_status, auth_status, membership_number, rejection_reason, created_at, updated_at'
    )
    .maybeSingle();

  if (error || !data) {
    const translated = translateSupabaseError(
      error,
      'تعذر حفظ تعديلات الملف الشخصي. يرجى المحاولة مجدداً.',
      'Could not save profile changes. Please try again.'
    );
    return { ok: false, ...translated };
  }

  return {
    ok: true,
    profile: mapProfileRowToAuthUser(data as ProfileRow),
  };
}
