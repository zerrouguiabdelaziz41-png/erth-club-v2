import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Clock,
  FlaskConical,
  Home,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  Send,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { ACTIVITY_CATEGORIES } from '../data/clubData';
import {
  AccountRole,
  AuthUser,
  BilingualText,
  Language,
  MembershipApplication,
  PageId,
} from '../types';
import { canAccessDashboard, canEnterApprovedPortal, toUiRole } from '../services/rbac';
import { ErthLogo } from './ErthLogo';
import { NoticeBanner } from './MotionPrimitives';

interface RouteGuardProps {
  language: Language;
  isAuthenticated: boolean;
  currentUser: AuthUser | null;
  activeRole: AccountRole;
  isSandboxMode: boolean;
  latestApplication?: MembershipApplication | null;
  onOpenLogin: () => void;
  onEnterSandbox?: () => void;
  onSelectRole: (role: AccountRole) => void;
  onReapplyMembership: (details: {
    fullName: string;
    phone: string;
    age: string;
    committee: BilingualText;
    bio?: string;
  }) =>
    | Promise<{ ok: boolean; errorAr?: string; errorEn?: string }>
    | { ok: boolean; errorAr?: string; errorEn?: string };
  onSignOut: () => void;
  onNavigate: (page: PageId) => void;
  children: React.ReactNode;
}

const AGE_OPTIONS = Array.from({ length: 28 }, (_, i) => String(18 + i));

export const RouteGuard: React.FC<RouteGuardProps> = ({
  language,
  isAuthenticated,
  currentUser,
  activeRole,
  isSandboxMode,
  latestApplication,
  onOpenLogin,
  onEnterSandbox,
  onSelectRole,
  onReapplyMembership,
  onSignOut,
  onNavigate,
  children,
}) => {
  const isAr = language === 'ar';

  const [reapplyOpen, setReapplyOpen] = useState(false);
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [age, setAge] = useState(latestApplication?.age || '22');
  const [committeeName, setCommitteeName] = useState(
    latestApplication
      ? isAr
        ? latestApplication.committee.ar
        : latestApplication.committee.en
      : ''
  );
  const [bio, setBio] = useState(latestApplication?.bio || '');
  const [reapplyError, setReapplyError] = useState('');
  const [reapplySuccess, setReapplySuccess] = useState(false);
  const [reapplySubmitting, setReapplySubmitting] = useState(false);

  // 1. Unauthenticated access attempt -> Blocked cleanly
  if (!isAuthenticated || !currentUser) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-28 pb-16">
        <div className="rounded-3xl erth-glass p-7 sm:p-10 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-sky-500/15 border border-sky-400/30 text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display font-extrabold text-2xl text-[#08203a] dark:text-white">
              {isAr ? 'تسجيل الدخول مطلوب' : 'Authentication Required'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-sky-100/80 leading-relaxed max-w-md mx-auto">
              {isAr
                ? 'يرجى تسجيل الدخول بحسابك المعتمد للوصول إلى لوحة التحكم الخاصة بدورك، أو تقديم طلب انضمام جديد.'
                : 'Please sign in with your verified account to access your role-authorized dashboard, or submit a membership application.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-6 py-3 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white font-bold text-sm inline-flex items-center gap-2 shadow-[0_8px_24px_rgba(249,115,22,0.4)] cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{isAr ? 'تسجيل الدخول' : 'Sign In'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('membership')}
              className="px-5 py-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/65 dark:bg-white/5 text-sm font-bold text-[#08203a] dark:text-white hover:border-[#38bdf8] cursor-pointer"
            >
              {isAr ? 'تقديم طلب انضمام' : 'Apply for Membership'}
            </button>
            {onEnterSandbox && (
              <button
                type="button"
                onClick={onEnterSandbox}
                className="px-5 py-3 rounded-xl border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <FlaskConical className="w-4 h-4" />
                <span>{isAr ? 'دخول بيئة الاختبار [تجريبي]' : 'Enter Test Sandbox [TEST]'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 2. Suspended Auth Account -> Blocked even if membership was once active
  if (currentUser.authStatus === 'suspended') {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-28 pb-16">
        <div className="rounded-3xl erth-glass p-7 sm:p-10 text-center space-y-5 border-rose-500/30">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/15 border border-rose-400/35 text-rose-500 dark:text-rose-300 flex items-center justify-center">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display font-extrabold text-2xl text-[#08203a] dark:text-white">
              {isAr ? 'تم تعليق حساب الدخول' : 'Login Account Suspended'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-sky-100/80 leading-relaxed max-w-md mx-auto">
              {isAr
                ? 'تم تعليق صلاحية الدخول لهذا الحساب مؤقتاً من قبل إدارة النادي. يرجى التواصل مع الإدارة للمراجعة.'
                : 'Sign-in access for this account has been suspended by club administration.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-5 py-2.5 rounded-xl bg-[#f97316] text-white text-sm font-bold cursor-pointer"
            >
              {isAr ? 'تواصل مع الإدارة' : 'Contact Administration'}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="px-5 py-2.5 rounded-xl border border-rose-400/35 bg-rose-500/10 text-rose-600 dark:text-rose-300 text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. Pending or Missing Membership Approval -> STRICT GATE (Cannot enter Member Dashboard)
  if (currentUser.membershipStatus === 'pending' || currentUser.membershipStatus === 'none') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-28 pb-16 space-y-5">
        {isSandboxMode && (
          <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <FlaskConical className="w-4 h-4 shrink-0" />
              <span>
                {isAr
                  ? 'بيئة اختبار تجريبية — تعرض هذه الشاشة كيف يُمنع المتقدم قيد المراجعة من دخول لوحة العضو.'
                  : 'Test Sandbox Mode — demonstrating how pending applicants are blocked from Member Dashboard.'}
              </span>
            </span>
          </div>
        )}

        <div className="rounded-3xl erth-glass p-7 sm:p-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-sky-900/10 dark:border-sky-300/18">
            <div className="flex items-center gap-3.5">
              <ErthLogo size="sm" />
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-700 dark:text-amber-300 text-[11px] font-bold mb-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{isAr ? 'بانتظار مراجعة الإدارة' : 'Pending Club Review'}</span>
                </span>
                <h1 className="font-display font-extrabold text-xl sm:text-2xl text-[#08203a] dark:text-white">
                  {isAr ? 'طلبك قيد مراجعة إدارة النادي' : 'Your application is under club management review'}
                </h1>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-center"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
            </button>
          </div>

          <div className="rounded-2xl erth-glass-subtle p-5 space-y-3">
            <p className="text-sm text-slate-700 dark:text-sky-50/90 leading-relaxed">
              {isAr
                ? `مرحباً ${currentUser.fullName}، تم التحقق من حساب دخولك بنجاح. وفق سياسة نادي إرث، لا يتم تفعيل لوحة العضو أو منح صلاحيات العضوية إلا بعد مراجعة طلب الانضمام والموافقة عليه من قِبل إدارة النادي.`
                : `Hello ${currentUser.fullName}, your login credentials are active. Per Erth Club policy, Member Dashboard access is granted only after club administration reviews and approves your application.`}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
              <div className="rounded-xl bg-white/60 dark:bg-[#021327]/55 p-3 border border-sky-900/10 dark:border-sky-300/15">
                <span className="text-slate-500 dark:text-sky-200/70 block mb-0.5">
                  {isAr ? 'البريد الإلكتروني' : 'Email'}
                </span>
                <span className="font-bold text-[#08203a] dark:text-white break-all" dir="ltr">
                  {currentUser.email}
                </span>
              </div>
              <div className="rounded-xl bg-white/60 dark:bg-[#021327]/55 p-3 border border-sky-900/10 dark:border-sky-300/15">
                <span className="text-slate-500 dark:text-sky-200/70 block mb-0.5">
                  {isAr ? 'حالة حساب الدخول' : 'Auth Account'}
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-300 inline-flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5" />
                  {isAr ? 'نشط' : 'Active'}
                </span>
              </div>
              <div className="rounded-xl bg-white/60 dark:bg-[#021327]/55 p-3 border border-sky-900/10 dark:border-sky-300/15">
                <span className="text-slate-500 dark:text-sky-200/70 block mb-0.5">
                  {isAr ? 'حالة طلب العضوية' : 'Membership Status'}
                </span>
                <span className="font-bold text-amber-600 dark:text-amber-300 inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {isAr ? 'قيد المراجعة' : 'Pending Review'}
                </span>
              </div>
            </div>

            {latestApplication && (
              <div className="pt-2 text-xs text-slate-600 dark:text-sky-100/75 flex flex-wrap gap-4">
                <span>
                  {isAr ? 'اللجنة المختارة:' : 'Selected Committee:'}{' '}
                  <strong className="text-[#08203a] dark:text-white">
                    {isAr ? latestApplication.committee.ar : latestApplication.committee.en}
                  </strong>
                </span>
                <span>
                  {isAr ? 'تاريخ التقديم:' : 'Submitted:'}{' '}
                  <strong className="text-[#08203a] dark:text-white">
                    {latestApplication.submittedAt}
                  </strong>
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="px-4 py-2.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 text-xs font-bold text-[#08203a] dark:text-white hover:border-[#38bdf8] inline-flex items-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4 text-[#38bdf8]" />
              <span>{isAr ? 'العودة إلى الرئيسية' : 'Back to Home'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('activities')}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{isAr ? 'استعراض أنشطة النادي' : 'Browse Club Activities'}</span>
              {isAr ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 4. Rejected Membership -> Shows exact rejection reason + Re-apply flow (Still blocked from dashboard)
  if (currentUser.membershipStatus === 'rejected') {
    const handleReapplySubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (reapplySubmitting) return;
      if (!fullName.trim() || !phone.trim() || !age) {
        setReapplyError(
          isAr
            ? 'يرجى تعبئة الاسم الكامل ورقم الهاتف والعمر.'
            : 'Please complete full name, phone number, and age.'
        );
        return;
      }
      const chosenCat =
        ACTIVITY_CATEGORIES.find(
          (c) => c.name.ar === committeeName || c.name.en === committeeName
        ) || ACTIVITY_CATEGORIES[0];

      setReapplySubmitting(true);
      const res = await onReapplyMembership({
        fullName: fullName.trim(),
        phone: phone.trim(),
        age,
        committee: {
          ar: `اللجنة ال${chosenCat.name.ar}`,
          en: `${chosenCat.name.en} Committee`,
        },
        bio: bio.trim() || undefined,
      });
      setReapplySubmitting(false);

      if (!res.ok) {
        setReapplyError(
          isAr
            ? res.errorAr || 'تعذر إعادة تقديم الطلب.'
            : res.errorEn || 'Could not re-submit application.'
        );
        return;
      }
      setReapplyError('');
      setReapplySuccess(true);
      setReapplyOpen(false);
    };

    const rejectionText =
      currentUser.rejectionReason ||
      latestApplication?.rejectionReason ||
      (isAr
        ? 'لم يتم استيفاء بعض البيانات المطلوبة في الطلب السابق.'
        : 'Some required details were incomplete in the previous application.');

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-28 pb-16 space-y-5">
        <div className="rounded-3xl erth-glass p-7 sm:p-10 space-y-6 border-rose-500/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-sky-900/10 dark:border-sky-300/18">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-rose-500 dark:text-rose-300 flex items-center justify-center shrink-0">
                <XCircle className="w-6 h-6" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-600 dark:text-rose-300 text-[11px] font-bold mb-1">
                  {isAr ? 'حالة طلب العضوية: مرفوض' : 'Membership Application: Declined'}
                </span>
                <h1 className="font-display font-extrabold text-xl sm:text-2xl text-[#08203a] dark:text-white">
                  {isAr ? 'تم رفض طلب الانضمام السابق' : 'Previous Membership Application Declined'}
                </h1>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
            </button>
          </div>

          <NoticeBanner show={reapplySuccess} variant="success">
            {isAr
              ? 'تم إرسال طلبك الجديد بنجاح وهو الآن قيد مراجعة إدارة النادي.'
              : 'Your new application has been submitted and is now pending review.'}
          </NoticeBanner>

          <div className="rounded-2xl border border-rose-400/35 bg-rose-500/10 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-700 dark:text-rose-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{isAr ? 'سبب الرفض من إدارة النادي:' : 'Rejection Reason from Club Management:'}</span>
            </div>
            <p className="text-sm text-slate-800 dark:text-white leading-relaxed">
              {rejectionText}
            </p>
          </div>

          {!reapplyOpen ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="px-4 py-2.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 text-xs font-bold text-[#08203a] dark:text-white inline-flex items-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>{isAr ? 'العودة للرئيسية' : 'Back to Home'}</span>
              </button>
              <button
                type="button"
                onClick={() => setReapplyOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold inline-flex items-center gap-2 shadow-[0_8px_22px_rgba(249,115,22,0.38)] cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{isAr ? 'تقديم طلب انضمام جديد' : 'Submit New Application'}</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleReapplySubmit} className="space-y-4 pt-2 border-t border-sky-900/10 dark:border-sky-300/18">
              <h2 className="font-display font-bold text-base text-[#08203a] dark:text-white">
                {isAr ? 'تحديث البيانات وإعادة تقديم طلب الانضمام' : 'Update Details & Re-apply'}
              </h2>
              <NoticeBanner show={Boolean(reapplyError)} variant="error">
                {reapplyError}
              </NoticeBanner>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    {isAr ? 'الاسم الكامل *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    {isAr ? 'رقم الهاتف *' : 'Phone Number *'}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    {isAr ? 'العمر *' : 'Age *'}
                  </label>
                  <select
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] text-sm"
                  >
                    {AGE_OPTIONS.map((yr) => (
                      <option key={yr} value={yr}>
                        {isAr ? `${yr} سنة` : `${yr} yrs`}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    {isAr ? 'اللجنة / الاهتمامات' : 'Committee / Interests'}
                  </label>
                  <select
                    value={committeeName}
                    onChange={(e) => setCommitteeName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] text-sm"
                  >
                    {ACTIVITY_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={isAr ? cat.name.ar : cat.name.en}>
                        {isAr ? cat.name.ar : cat.name.en}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  {isAr ? 'نبذة تعريفية محدثة' : 'Updated Short Bio'}
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm"
                />
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReapplyOpen(false)}
                  className="px-4 py-2 rounded-xl border border-sky-900/15 dark:border-sky-300/25 text-xs font-bold cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={reapplySubmitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-70"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {reapplySubmitting
                      ? isAr
                        ? 'جارٍ الإرسال...'
                        : 'Submitting...'
                      : isAr
                        ? 'إرسال الطلب الجديد'
                        : 'Submit Application'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  // 5. Role-Level Guard for Approved Accounts
  if (!canEnterApprovedPortal(currentUser) || !canAccessDashboard(currentUser, activeRole)) {
    const allowedUiRole = toUiRole(currentUser.role);
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-28 pb-16">
        <div className="rounded-3xl erth-glass p-7 sm:p-10 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/35 text-amber-500 flex items-center justify-center">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="font-display font-extrabold text-xl text-[#08203a] dark:text-white">
            {isAr ? 'صلاحيات الدور غير مطابقة' : 'Role Access Restricted'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-sky-100/80">
            {isAr
              ? 'لا يسمح نظام الصلاحيات بدخول لوحة تحكم أعلى من دور حسابك المعتمد.'
              : 'RBAC policy prevents opening a dashboard above your assigned account role.'}
          </p>
          <button
            type="button"
            onClick={() => onSelectRole(allowedUiRole)}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] text-white text-sm font-bold cursor-pointer"
          >
            {isAr ? 'الانتقال إلى لوحة دوري المعتمد' : 'Return to My Authorized Dashboard'}
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
