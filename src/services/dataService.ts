import {
  AuthAccountStatus,
  AuthAttemptResult,
  AuthSession,
  AuthUser,
  BilingualText,
  ClubMemberRecord,
  MembershipApplication,
  PasswordRecoveryResult,
  RbacRole,
} from '../types';
import {
  assertAuthorized,
  resolvePostLoginDestination,
} from './rbac';

/**
 * Erth Club Data & Auth Service Abstraction (Supabase-Ready Architecture)
 * ---------------------------------------------------------------------------
 * SECURITY MODEL (Phase 1 Hardened):
 *   - WebCrypto PBKDF2-HMAC-SHA256 (100,000 iterations) with per-user 128-bit CSPRNG salt
 *   - Zero plaintext passwords or weak non-cryptographic hashes
 *   - Zero passwordless login or default-password fallbacks
 *   - Zero privileged roles ('admin' / 'organizer') assignable from public registration
 */

export const STORAGE_KEYS = {
  authUsers: 'erth_auth_users_v1',
  authSession: 'erth_auth_session_v1',
  membershipApps: 'erth_membership_apps_v1',
} as const;

const PBKDF2_PREFIX = 'pbkdf2_v1';
const PBKDF2_ITERATIONS = 100_000;

export interface SignUpApplicantInput {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  age: string;
  committee: BilingualText;
  bio?: string;
  avatarDataUrl?: string;
}

export interface ReapplyMembershipInput {
  fullName: string;
  phone: string;
  age: string;
  committee: BilingualText;
  bio?: string;
  avatarDataUrl?: string;
}

// Ephemeral in-memory recovery codes for local preview before Supabase Auth email delivery
const pendingRecoveryCodes = new Map<
  string,
  { code: string; expiresAt: number }
>();

function getWebCrypto(): Crypto {
  const c = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (!c || !c.getRandomValues || !c.subtle) {
    throw new Error('WebCrypto API (crypto.subtle & getRandomValues) is required.');
  }
  return c;
}

function getStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access restriction
  }
  return null;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  getWebCrypto().getRandomValues(bytes);
  return bytesToHex(bytes);
}

export function generateSecureId(prefix: string): string {
  const bytes = new Uint8Array(8);
  getWebCrypto().getRandomValues(bytes);
  return `${prefix}-${Date.now()}-${bytesToHex(bytes)}`;
}

function generateNumericOtp(digits = 6): string {
  const cryptoApi = getWebCrypto();
  const maxRange = 10 ** digits;
  const limit = Math.floor(0x1_0000_0000 / maxRange) * maxRange;
  const buf = new Uint32Array(1);
  let val = 0;
  do {
    cryptoApi.getRandomValues(buf);
    val = buf[0];
  } while (val >= limit);
  return String(val % maxRange).padStart(digits, '0');
}

export async function hashSecretPBKDF2(
  secret: string,
  saltHex: string,
  iterations: number = PBKDF2_ITERATIONS
): Promise<string> {
  if (!secret || !saltHex) {
    throw new Error('Secret and salt are required for password hashing.');
  }
  const cryptoApi = getWebCrypto();
  const saltBytes = hexToBytes(saltHex) ?? new TextEncoder().encode(saltHex);
  const keyMaterial = await cryptoApi.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derivedBits = await cryptoApi.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const digestHex = bytesToHex(new Uint8Array(derivedBits));
  return `${PBKDF2_PREFIX}:${iterations}:${digestHex}`;
}

export async function verifySecretPBKDF2(
  candidate: string,
  salt: string,
  storedHash: string
): Promise<boolean> {
  if (!candidate || !salt || !storedHash) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== PBKDF2_PREFIX) {
    return false;
  }
  const iterations = Number(parts[1]);
  const expectedHex = parts[2];
  if (!Number.isFinite(iterations) || iterations < 10_000 || !expectedHex) {
    return false;
  }
  const computed = await hashSecretPBKDF2(candidate, salt, iterations);
  return constantTimeEqual(computed, storedHash);
}

/**
 * Cleans up legacy insecure plaintext password artifacts from localStorage
 * (`erth_role_passwords_v1` and any `.password` field on `erth_members_v2`).
 */
export function scrubLegacySecretsFromStorage(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem('erth_role_passwords_v1');
    const rawMembers = storage.getItem('erth_members_v2');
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
        storage.setItem('erth_members_v2', JSON.stringify(sanitized));
      }
    }
  } catch {
    // Ignore storage cleanup errors
  }
}

export function todayFormatted(): string {
  return new Date().toISOString().slice(0, 10).replace(/-/g, '/');
}

export function loadAuthUsers(): AuthUser[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEYS.authUsers);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AuthUser[];
    return Array.isArray(parsed) ? parsed.filter((u) => !u.isMock) : [];
  } catch {
    return [];
  }
}

export function saveAuthUsers(users: AuthUser[]): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    const clean = users.filter((u) => !u.isMock);
    storage.setItem(STORAGE_KEYS.authUsers, JSON.stringify(clean));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadMembershipApplications(): MembershipApplication[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEYS.membershipApps);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as MembershipApplication[];
    return Array.isArray(parsed) ? parsed.filter((a) => !a.isMock) : [];
  } catch {
    return [];
  }
}

export function saveMembershipApplications(
  apps: MembershipApplication[]
): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    const clean = apps.filter((a) => !a.isMock);
    storage.setItem(
      STORAGE_KEYS.membershipApps,
      JSON.stringify(clean)
    );
  } catch {
    // Ignore storage quota issues
  }
}

export function loadAuthSession(): AuthSession | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEYS.authSession);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    return parsed?.isMock ? null : parsed;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthSession | null): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    if (!session || session.isMock) {
      storage.removeItem(STORAGE_KEYS.authSession);
      return;
    }
    storage.setItem(
      STORAGE_KEYS.authSession,
      JSON.stringify(session)
    );
  } catch {
    // Ignore storage errors
  }
}

/**
 * Registers a brand-new Membership Applicant.
 * - Creates AuthUser with authStatus='active', role=null, membershipStatus='pending'
 * - Hashes password with PBKDF2-HMAC-SHA256 + 128-bit random salt
 * - Creates MembershipApplication with status='pending'
 * - NEVER accepts or grants 'member', 'organizer', or 'admin' from public sign-up
 */
export async function registerMembershipApplicant(
  input: SignUpApplicantInput & { role?: unknown },
  existingUsers: AuthUser[],
  existingApps: MembershipApplication[]
): Promise<{
  ok: boolean;
  user?: AuthUser;
  application?: MembershipApplication;
  nextUsers?: AuthUser[];
  nextApps?: MembershipApplication[];
  errorAr?: string;
  errorEn?: string;
}> {
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanName = input.fullName.trim();

  // Explicitly block any attempt to request privileged roles from public registration
  if (
    'role' in input &&
    input.role !== undefined &&
    input.role !== null
  ) {
    return {
      ok: false,
      errorAr: 'لا يمكن تحديد الصلاحية أو إنشاء حساب إداري/تنظيمي من التسجيل العام.',
      errorEn: 'Privileged roles cannot be selected or created via public registration.',
    };
  }

  if (!cleanName || !cleanEmail || !input.phone.trim() || !input.age) {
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

  const duplicateUser = existingUsers.find(
    (u) => u.email.toLowerCase() === cleanEmail
  );

  if (duplicateUser) {
    if (duplicateUser.membershipStatus === 'approved') {
      return {
        ok: false,
        errorAr: 'هذا البريد الإلكتروني مسجل وعضويته معتمدة بالفعل. يرجى تسجيل الدخول.',
        errorEn: 'This email already has an approved membership. Please sign in.',
      };
    }
    if (duplicateUser.membershipStatus === 'pending') {
      return {
        ok: false,
        errorAr: 'لديك طلب انضمام قيد المراجعة بالفعل بهذا البريد الإلكتروني. يمكنك تسجيل الدخول لمتابعة حالته.',
        errorEn: 'A pending application already exists for this email. Sign in to view its status.',
      };
    }

    const passwordMatches = await verifySecretPBKDF2(
      input.password,
      duplicateUser.passwordSalt,
      duplicateUser.passwordHash
    );
    if (!passwordMatches) {
      return {
        ok: false,
        errorAr: 'يوجد حساب مرتبط بهذا البريد الإلكتروني. يرجى تسجيل الدخول بكلمتك الصحيحة لإعادة التقديم.',
        errorEn: 'An account exists for this email. Please sign in with your valid password to re-apply.',
      };
    }

    const today = todayFormatted();
    const priorAttempts = existingApps.filter((a) => a.userId === duplicateUser.id).length;
    const updatedUser: AuthUser = {
      ...duplicateUser,
      fullName: cleanName,
      phone: input.phone.trim(),
      avatarDataUrl: input.avatarDataUrl || duplicateUser.avatarDataUrl,
      role: null,
      membershipStatus: 'pending',
      rejectionReason: undefined,
      updatedAt: today,
    };
    const nextApp: MembershipApplication = {
      id: generateSecureId('app'),
      userId: duplicateUser.id,
      fullName: cleanName,
      email: cleanEmail,
      phone: input.phone.trim(),
      age: input.age,
      committee: input.committee,
      bio: input.bio?.trim() || undefined,
      avatarDataUrl: input.avatarDataUrl || duplicateUser.avatarDataUrl,
      status: 'pending',
      submittedAt: today,
      attemptNumber: priorAttempts + 1,
    };
    return {
      ok: true,
      user: updatedUser,
      application: nextApp,
      nextUsers: existingUsers.map((u) => (u.id === duplicateUser.id ? updatedUser : u)),
      nextApps: [nextApp, ...existingApps],
    };
  }

  const today = todayFormatted();
  const salt = generateSalt();
  const passwordHash = await hashSecretPBKDF2(input.password, salt);
  const userId = generateSecureId('usr');

  const newUser: AuthUser = {
    id: userId,
    email: cleanEmail,
    fullName: cleanName,
    phone: input.phone.trim(),
    avatarDataUrl: input.avatarDataUrl,
    passwordHash,
    passwordSalt: salt,
    authStatus: 'active',
    role: null, // Strictly unassigned until Admin approves membership
    membershipStatus: 'pending',
    createdAt: today,
    updatedAt: today,
  };

  const newApp: MembershipApplication = {
    id: generateSecureId('app'),
    userId,
    fullName: cleanName,
    email: cleanEmail,
    phone: input.phone.trim(),
    age: input.age,
    committee: input.committee,
    bio: input.bio?.trim() || undefined,
    avatarDataUrl: input.avatarDataUrl,
    status: 'pending',
    submittedAt: today,
    attemptNumber: 1,
  };

  return {
    ok: true,
    user: newUser,
    application: newApp,
    nextUsers: [newUser, ...existingUsers],
    nextApps: [newApp, ...existingApps],
  };
}

/**
 * Allows an authenticated applicant whose previous application was rejected
 * to submit a fresh application while preserving audit history.
 */
export function reapplyForMembership(
  user: AuthUser,
  input: ReapplyMembershipInput,
  existingUsers: AuthUser[],
  existingApps: MembershipApplication[]
): {
  ok: boolean;
  user?: AuthUser;
  application?: MembershipApplication;
  nextUsers?: AuthUser[];
  nextApps?: MembershipApplication[];
  errorAr?: string;
  errorEn?: string;
} {
  if (user.authStatus !== 'active') {
    return {
      ok: false,
      errorAr: 'هذا الحساب موقوف حالياً.',
      errorEn: 'This account is suspended.',
    };
  }
  if (user.membershipStatus === 'approved') {
    return {
      ok: false,
      errorAr: 'عضويتك معتمدة بالفعل.',
      errorEn: 'Your membership is already approved.',
    };
  }

  const today = todayFormatted();
  const priorCount = existingApps.filter(
    (a) => a.userId === user.id || a.email.toLowerCase() === user.email.toLowerCase()
  ).length;

  const updatedUser: AuthUser = {
    ...user,
    fullName: input.fullName.trim() || user.fullName,
    phone: input.phone.trim() || user.phone,
    avatarDataUrl: input.avatarDataUrl ?? user.avatarDataUrl,
    membershipStatus: 'pending',
    rejectionReason: undefined,
    updatedAt: today,
  };

  const createdApp: MembershipApplication = {
    id: generateSecureId('app'),
    userId: user.id,
    fullName: updatedUser.fullName,
    email: user.email,
    phone: input.phone.trim() || user.phone || '',
    age: input.age,
    committee: input.committee,
    bio: input.bio?.trim() || undefined,
    avatarDataUrl: input.avatarDataUrl ?? user.avatarDataUrl,
    status: 'pending',
    submittedAt: today,
    attemptNumber: priorCount + 1,
  };

  return {
    ok: true,
    user: updatedUser,
    application: createdApp,
    nextUsers: existingUsers.map((u) => (u.id === user.id ? updatedUser : u)),
    nextApps: [createdApp, ...existingApps],
  };
}

/**
 * Unified Sign-In (Hardened):
 * - Accepts ONLY valid email + non-empty password
 * - Strictly requires a registered AuthUser record with PBKDF2-SHA256 hash + salt
 * - NEVER falls back to passwordless member records, default passwords, or UI role choice
 */
export async function authenticateUnified(
  email: string,
  password: string,
  authUsers: AuthUser[]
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

  const authUser = authUsers.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!authUser) {
    return {
      ok: false,
      errorAr: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      errorEn: 'Incorrect email or password.',
    };
  }

  if (authUser.authStatus === 'suspended') {
    return {
      ok: false,
      errorAr: 'تم تعليق حساب الدخول الخاص بك. يرجى مراجعة إدارة النادي.',
      errorEn: 'Your login account is suspended. Please contact club administration.',
    };
  }

  if (!authUser.passwordHash || !authUser.passwordSalt) {
    return {
      ok: false,
      errorAr: 'لم يتم تعيين كلمة مرور صالحة لهذا الحساب. يرجى استخدام خيار استعادة كلمة المرور.',
      errorEn: 'No valid password is set on this account. Please reset your password.',
    };
  }

  const valid = await verifySecretPBKDF2(
    password,
    authUser.passwordSalt,
    authUser.passwordHash
  );
  if (!valid) {
    return {
      ok: false,
      errorAr: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      errorEn: 'Incorrect email or password.',
    };
  }

  const dest = resolvePostLoginDestination(authUser);
  return {
    ok: true,
    user: authUser,
    role: dest.uiRole,
    rbacRole: authUser.role,
    membershipStatus: authUser.membershipStatus,
    isSandbox: Boolean(authUser.isMock),
    targetPage: dest.page,
  };
}

/**
 * Initiates Password Recovery for an existing active AuthUser email using CSPRNG OTP.
 */
export function requestPasswordRecovery(
  email: string,
  authUsers: AuthUser[]
): PasswordRecoveryResult {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return {
      ok: false,
      errorAr: 'يرجى إدخال بريد إلكتروني صحيح.',
      errorEn: 'Please enter a valid email address.',
    };
  }

  const matched = authUsers.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!matched) {
    return {
      ok: false,
      errorAr: 'لا يوجد حساب مسجل بهذا البريد الإلكتروني.',
      errorEn: 'No registered account found with this email address.',
    };
  }
  if (matched.authStatus === 'suspended') {
    return {
      ok: false,
      errorAr: 'الحساب موقوف ولا يمكن إعادة تعيين كلمة المرور ذاتياً.',
      errorEn: 'Account is suspended; please contact club administration.',
    };
  }

  const code = generateNumericOtp(6);
  pendingRecoveryCodes.set(cleanEmail, {
    code,
    expiresAt: Date.now() + 10 * 60 * 1000,
  });

  return {
    ok: true,
    devVerificationCode: code,
  };
}

export async function completePasswordRecovery(
  email: string,
  code: string,
  newPassword: string,
  authUsers: AuthUser[]
): Promise<{
  ok: boolean;
  nextUsers?: AuthUser[];
  errorAr?: string;
  errorEn?: string;
}> {
  const cleanEmail = email.trim().toLowerCase();
  const entry = pendingRecoveryCodes.get(cleanEmail);

  if (!entry || Date.now() > entry.expiresAt) {
    return {
      ok: false,
      errorAr: 'انتهت صلاحية رمز التحقق أو لم يتم طلبه.',
      errorEn: 'Verification code expired or not requested.',
    };
  }
  if (!constantTimeEqual(entry.code, code.trim())) {
    return {
      ok: false,
      errorAr: 'رمز التحقق غير صحيح.',
      errorEn: 'Incorrect verification code.',
    };
  }
  if (newPassword.trim().length < 6) {
    return {
      ok: false,
      errorAr: 'يجب أن تتكون كلمة المرور الجديدة من 6 أحرف على الأقل.',
      errorEn: 'New password must be at least 6 characters long.',
    };
  }

  const nextSalt = generateSalt();
  const nextHash = await hashSecretPBKDF2(newPassword.trim(), nextSalt);
  pendingRecoveryCodes.delete(cleanEmail);

  const nextUsers = authUsers.map((u) =>
    u.email.toLowerCase() === cleanEmail
      ? {
          ...u,
          passwordSalt: nextSalt,
          passwordHash: nextHash,
          updatedAt: todayFormatted(),
        }
      : u
  );

  return { ok: true, nextUsers };
}

/**
 * Authenticated password change with PBKDF2-SHA256 verification and re-hashing.
 */
export async function changeUserPassword(
  user: AuthUser | null,
  currentPassword: string,
  newPassword: string,
  authUsers: AuthUser[]
): Promise<{
  ok: boolean;
  updatedUser?: AuthUser;
  nextUsers?: AuthUser[];
  errorAr?: string;
  errorEn?: string;
}> {
  if (!user || user.authStatus !== 'active') {
    return {
      ok: false,
      errorAr: 'يجب تسجيل الدخول بحساب نشط لتغيير كلمة المرور.',
      errorEn: 'An active authenticated session is required to change your password.',
    };
  }
  if (newPassword.trim().length < 6) {
    return {
      ok: false,
      errorAr: 'يجب أن تتكون كلمة المرور الجديدة من 6 أحرف على الأقل.',
      errorEn: 'New password must be at least 6 characters long.',
    };
  }
  if (user.passwordHash && user.passwordSalt) {
    const verified = await verifySecretPBKDF2(
      currentPassword,
      user.passwordSalt,
      user.passwordHash
    );
    if (!verified) {
      return {
        ok: false,
        errorAr: 'كلمة المرور الحالية غير صحيحة.',
        errorEn: 'Current password is incorrect.',
      };
    }
  }

  const nextSalt = generateSalt();
  const nextHash = await hashSecretPBKDF2(newPassword.trim(), nextSalt);
  const updatedUser: AuthUser = {
    ...user,
    passwordSalt: nextSalt,
    passwordHash: nextHash,
    updatedAt: todayFormatted(),
  };
  const nextUsers = authUsers.some((u) => u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase())
    ? authUsers.map((u) =>
        u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase()
          ? updatedUser
          : u
      )
    : [updatedUser, ...authUsers];

  return { ok: true, updatedUser, nextUsers };
}

/**
 * Admin Action: Approve Membership Application
 * - Enforces RBAC ('admin:review_membership_applications')
 * - Updates application status -> 'approved'
 * - Grants role='member' and membershipStatus='approved' on AuthUser
 * - Provisions active ClubMemberRecord
 */
export function approveApplicationByAdmin(
  appId: string,
  actingAdmin: AuthUser | null,
  applications: MembershipApplication[],
  authUsers: AuthUser[],
  members: ClubMemberRecord[]
): {
  ok: boolean;
  application?: MembershipApplication;
  nextApplications?: MembershipApplication[];
  nextUsers?: AuthUser[];
  createdOrUpdatedMember?: ClubMemberRecord;
  errorAr?: string;
  errorEn?: string;
} {
  const authCheck = assertAuthorized(
    actingAdmin,
    'admin:review_membership_applications'
  );
  if (!authCheck.ok) return authCheck;

  const targetApp = applications.find((a) => a.id === appId);
  if (!targetApp) {
    return {
      ok: false,
      errorAr: 'تعذر العثور على طلب الانضمام المحدد.',
      errorEn: 'Membership application not found.',
    };
  }

  const today = todayFormatted();
  const membershipNumber = String(260100 + members.length + 1);

  const updatedApp: MembershipApplication = {
    ...targetApp,
    status: 'approved',
    reviewedAt: today,
    reviewedByEmail: actingAdmin?.email,
    rejectionReason: undefined,
  };

  const nextApplications = applications.map((a) =>
    a.id === appId ? updatedApp : a
  );

  const nextUsers = authUsers.map((u) =>
    u.id === targetApp.userId ||
    u.email.toLowerCase() === targetApp.email.toLowerCase()
      ? {
          ...u,
          role: u.role ?? ('member' as RbacRole),
          membershipStatus: 'approved' as const,
          membershipNumber: u.membershipNumber || membershipNumber,
          rejectionReason: undefined,
          updatedAt: today,
        }
      : u
  );

  const existingMember = members.find(
    (m) => m.email.toLowerCase() === targetApp.email.toLowerCase()
  );
  const createdOrUpdatedMember: ClubMemberRecord = existingMember
    ? {
        ...existingMember,
        status: 'active',
        role: existingMember.role || 'member',
        membershipNumber: existingMember.membershipNumber || membershipNumber,
      }
    : {
        id: generateSecureId('mem'),
        membershipNumber,
        name: { ar: targetApp.fullName, en: targetApp.fullName },
        email: targetApp.email,
        role: 'member',
        committee: targetApp.committee,
        joinedDate: today,
        status: 'active',
        gender: 'male',
        age: targetApp.age,
        phone: targetApp.phone,
        bio: targetApp.bio,
        avatarDataUrl: targetApp.avatarDataUrl,
      };

  return {
    ok: true,
    application: updatedApp,
    nextApplications,
    nextUsers,
    createdOrUpdatedMember,
  };
}

/**
 * Admin Action: Reject Membership Application with required reason
 */
export function rejectApplicationByAdmin(
  appId: string,
  reason: string,
  actingAdmin: AuthUser | null,
  applications: MembershipApplication[],
  authUsers: AuthUser[]
): {
  ok: boolean;
  application?: MembershipApplication;
  nextApplications?: MembershipApplication[];
  nextUsers?: AuthUser[];
  errorAr?: string;
  errorEn?: string;
} {
  const authCheck = assertAuthorized(
    actingAdmin,
    'admin:review_membership_applications'
  );
  if (!authCheck.ok) return authCheck;

  const cleanReason = reason.trim();
  if (!cleanReason) {
    return {
      ok: false,
      errorAr: 'يرجى كتابة سبب الرفض ليظهر للمتقدم.',
      errorEn: 'Please provide a clear rejection reason for the applicant.',
    };
  }

  const targetApp = applications.find((a) => a.id === appId);
  if (!targetApp) {
    return {
      ok: false,
      errorAr: 'تعذر العثور على طلب الانضمام المحدد.',
      errorEn: 'Membership application not found.',
    };
  }

  const today = todayFormatted();
  const updatedApp: MembershipApplication = {
    ...targetApp,
    status: 'rejected',
    reviewedAt: today,
    reviewedByEmail: actingAdmin?.email,
    rejectionReason: cleanReason,
  };

  const nextApplications = applications.map((a) =>
    a.id === appId ? updatedApp : a
  );

  const nextUsers = authUsers.map((u) =>
    u.id === targetApp.userId ||
    u.email.toLowerCase() === targetApp.email.toLowerCase()
      ? {
          ...u,
          role: null,
          membershipStatus: 'rejected' as const,
          rejectionReason: cleanReason,
          updatedAt: today,
        }
      : u
  );

  return {
    ok: true,
    application: updatedApp,
    nextApplications,
    nextUsers,
  };
}

/**
 * Admin Action: Toggle Login Account Status ('active' | 'suspended')
 * Strictly separated from membership approval status.
 */
export function updateAuthAccountStatus(
  targetEmail: string,
  nextAuthStatus: AuthAccountStatus,
  actingAdmin: AuthUser | null,
  authUsers: AuthUser[]
): {
  ok: boolean;
  nextUsers?: AuthUser[];
  errorAr?: string;
  errorEn?: string;
} {
  const authCheck = assertAuthorized(actingAdmin, 'admin:manage_members_and_roles');
  if (!authCheck.ok) return authCheck;

  const nextUsers = authUsers.map((u) =>
    u.email.toLowerCase() === targetEmail.trim().toLowerCase()
      ? { ...u, authStatus: nextAuthStatus, updatedAt: todayFormatted() }
      : u
  );
  return { ok: true, nextUsers };
}
