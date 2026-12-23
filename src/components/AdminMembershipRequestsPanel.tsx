import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  FlaskConical,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import {
  AuthAccountStatus,
  AuthUser,
  Language,
  MembershipApplication,
} from '../types';
import { AvatarIllustration } from './ErthLogo';

interface AdminMembershipRequestsPanelProps {
  language: Language;
  applications: MembershipApplication[];
  authUsers: AuthUser[];
  isSandboxMode?: boolean;
  onApproveApplication: (
    appId: string
  ) => Promise<{ ok: boolean; errorAr?: string; errorEn?: string }> | { ok: boolean; errorAr?: string; errorEn?: string };
  onRejectApplication: (
    appId: string,
    reason: string
  ) => Promise<{ ok: boolean; errorAr?: string; errorEn?: string }> | { ok: boolean; errorAr?: string; errorEn?: string };
  onToggleAuthAccountStatus?: (email: string, nextStatus: AuthAccountStatus) => void;
  showFeedback: (msg: string) => void;
}

export const AdminMembershipRequestsPanel: React.FC<
  AdminMembershipRequestsPanelProps
> = ({
  language,
  applications,
  authUsers,
  isSandboxMode = false,
  onApproveApplication,
  onRejectApplication,
  onToggleAuthAccountStatus,
  showFeedback,
}) => {
  const isAr = language === 'ar';
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>(
    'pending'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [rejectTarget, setRejectTarget] = useState<MembershipApplication | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyAppId, setBusyAppId] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      all: applications.length,
      pending: applications.filter((a) => a.status === 'pending').length,
      approved: applications.filter((a) => a.status === 'approved').length,
      rejected: applications.filter((a) => a.status === 'rejected').length,
    }),
    [applications]
  );

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter !== 'all' && app.status !== statusFilter) return false;
      if (!q) return true;
      return (
        app.fullName.toLowerCase().includes(q) ||
        app.email.toLowerCase().includes(q) ||
        app.phone.toLowerCase().includes(q) ||
        app.committee.ar.toLowerCase().includes(q) ||
        app.committee.en.toLowerCase().includes(q)
      );
    });
  }, [applications, statusFilter, searchQuery]);

  const handleApprove = async (app: MembershipApplication) => {
    if (busyAppId) return;
    setActionError('');
    setBusyAppId(app.id);
    const res = await onApproveApplication(app.id);
    setBusyAppId(null);
    if (!res.ok) {
      setActionError(isAr ? res.errorAr || 'تعذر قبول الطلب.' : res.errorEn || 'Approval failed.');
      return;
    }
    showFeedback(
      isAr
        ? `تم قبول طلب انضمام "${app.fullName}" ومنحه صلاحية عضو معتمد.`
        : `Approved "${app.fullName}" and granted Member role.`
    );
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || busyAppId) return;
    setBusyAppId(rejectTarget.id);
    const res = await onRejectApplication(rejectTarget.id, rejectReason);
    setBusyAppId(null);
    if (!res.ok) {
      setActionError(
        isAr ? res.errorAr || 'يرجى كتابة سبب الرفض.' : res.errorEn || 'Rejection reason required.'
      );
      return;
    }
    const applicantName = rejectTarget.fullName;
    setRejectTarget(null);
    setRejectReason('');
    setActionError('');
    showFeedback(
      isAr
        ? `تم رفض طلب "${applicantName}" وإرسال سبب الرفض لحسابه.`
        : `Declined "${applicantName}" with reason delivered.`
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Summary */}
      <div className="rounded-2xl erth-glass p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-extrabold text-lg text-[#08203a] dark:text-white flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#f97316]" />
              <span>{isAr ? 'مراجعة طلبات الانضمام للعضوية' : 'Membership Applications Review'}</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-sky-100/75 mt-1">
              {isAr
                ? 'لا يدخل أي متقدم إلى لوحة العضو إلا بعد مراجعة طلبه والموافقة عليه هنا ومنحه دور "عضو" عبر نظام الصلاحيات.'
                : 'Applicants remain blocked from Member Dashboard until reviewed and granted the Member role here.'}
            </p>
          </div>
          {isSandboxMode && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-xs font-bold text-amber-700 dark:text-amber-300">
              <FlaskConical className="w-4 h-4" />
              <span>{isAr ? 'طلبات تجريبية معزولة' : 'Isolated Test Queue'}</span>
            </span>
          )}
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'pending' as const, ar: 'قيد المراجعة', en: 'Pending', count: counts.pending },
                { id: 'approved' as const, ar: 'مقبولة', en: 'Approved', count: counts.approved },
                { id: 'rejected' as const, ar: 'مرفوضة', en: 'Rejected', count: counts.rejected },
                { id: 'all' as const, ar: 'الكل', en: 'All', count: counts.all },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#f97316] text-white'
                      : 'border border-sky-900/15 dark:border-sky-300/20 text-slate-600 dark:text-sky-100/80 hover:border-[#38bdf8]'
                  }`}
                >
                  <span>{isAr ? tab.ar : tab.en}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-sky-950/10 dark:bg-white/10'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'بحث بالاسم أو البريد...' : 'Search name or email...'}
              className="w-full h-9 ps-9 pe-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/70 dark:bg-[#021327]/55 text-xs"
            />
          </div>
        </div>

        {actionError && (
          <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}
      </div>

      {/* Applications List */}
      {filteredApps.length === 0 ? (
        <div className="rounded-2xl erth-glass p-10 text-center space-y-2">
          <UserCheck className="w-10 h-10 mx-auto text-sky-400/60" />
          <p className="font-bold text-sm text-[#08203a] dark:text-white">
            {isAr ? 'لا توجد طلبات انضمام ضمن هذا التصنيف حالياً' : 'No membership applications match this filter'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredApps.map((app) => {
            const linkedUser = authUsers.find(
              (u) => u.id === app.userId || u.email.toLowerCase() === app.email.toLowerCase()
            );
            const authStatus = linkedUser?.authStatus || 'active';

            return (
              <div
                key={app.id}
                className="rounded-2xl erth-glass p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {app.avatarDataUrl ? (
                    <img
                      src={app.avatarDataUrl}
                      alt={app.fullName}
                      className="w-14 h-14 rounded-2xl object-cover border border-sky-400/35 shrink-0"
                    />
                  ) : (
                    <AvatarIllustration
                      gender="male"
                      name={app.fullName}
                      variant={1}
                      className="w-14 h-14 rounded-2xl shrink-0"
                    />
                  )}

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white">
                        {app.fullName}
                      </h3>

                      {app.status === 'pending' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-amber-700 dark:text-amber-300 text-[11px] font-bold">
                          <Clock className="w-3 h-3" />
                          <span>{isAr ? 'قيد المراجعة' : 'Pending'}</span>
                        </span>
                      )}
                      {app.status === 'approved' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{isAr ? 'تم القبول (عضو)' : 'Approved (Member)'}</span>
                        </span>
                      )}
                      {app.status === 'rejected' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-rose-500/15 border border-rose-400/35 text-rose-700 dark:text-rose-300 text-[11px] font-bold">
                          <XCircle className="w-3 h-3" />
                          <span>{isAr ? 'مرفوض' : 'Rejected'}</span>
                        </span>
                      )}

                      {app.attemptNumber > 1 && (
                        <span className="px-2 py-0.5 rounded-md bg-sky-500/15 text-[#0284c7] dark:text-[#38bdf8] text-[10px] font-bold">
                          {isAr ? `طلب رقم #${app.attemptNumber}` : `Attempt #${app.attemptNumber}`}
                        </span>
                      )}

                      {app.isMock && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                          {isAr ? 'تجريبي' : 'TEST'}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-sky-100/75">
                      <span className="inline-flex items-center gap-1" dir="ltr">
                        <Mail className="w-3.5 h-3.5 text-[#38bdf8]" />
                        {app.email}
                      </span>
                      <span className="inline-flex items-center gap-1" dir="ltr">
                        <Phone className="w-3.5 h-3.5 text-[#fb923c]" />
                        {app.phone}
                      </span>
                      <span>
                        {isAr ? `العمر: ${app.age} سنة` : `Age: ${app.age}`}
                      </span>
                      <span>
                        {isAr ? app.committee.ar : app.committee.en}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-sky-400" />
                        {app.submittedAt}
                      </span>
                    </div>

                    {app.bio && (
                      <p className="text-xs text-slate-700 dark:text-sky-50/85 bg-white/45 dark:bg-[#021327]/45 rounded-xl px-3 py-2 border border-sky-900/10 dark:border-sky-300/15">
                        {app.bio}
                      </p>
                    )}

                    {app.rejectionReason && (
                      <p className="text-xs text-rose-700 dark:text-rose-200 bg-rose-500/10 rounded-xl px-3 py-2 border border-rose-400/25">
                        <strong>{isAr ? 'سبب الرفض: ' : 'Rejection Reason: '}</strong>
                        {app.rejectionReason}
                      </p>
                    )}

                    {linkedUser && (
                      <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px]">
                        <span className="inline-flex items-center gap-1 text-slate-600 dark:text-sky-100/75">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#38bdf8]" />
                          {isAr ? 'حالة حساب الدخول:' : 'Auth Account:'}{' '}
                          <strong
                            className={
                              authStatus === 'active'
                                ? 'text-emerald-600 dark:text-emerald-300'
                                : 'text-rose-600 dark:text-rose-300'
                            }
                          >
                            {authStatus === 'active'
                              ? isAr
                                ? 'نشط'
                                : 'Active'
                              : isAr
                                ? 'موقوف'
                                : 'Suspended'}
                          </strong>
                        </span>
                        {onToggleAuthAccountStatus && (
                          <button
                            type="button"
                            disabled
                            title={isAr ? 'قريباً' : 'Coming soon'}
                            className="inline-flex items-center gap-1.5 text-slate-400 dark:text-sky-200/45 cursor-not-allowed opacity-75"
                          >
                            <span>
                              {authStatus === 'active'
                                ? isAr
                                  ? 'تعليق الدخول'
                                  : 'Suspend Login'
                                : isAr
                                  ? 'إعادة تفعيل الدخول'
                                  : 'Reactivate Login'}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-slate-500/15 text-[10px] font-bold">
                              {isAr ? 'قريباً' : 'Soon'}
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {app.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={busyAppId === app.id}
                      onClick={() => handleApprove(app)}
                      className="px-4 py-2 rounded-xl bg-gradient-to-l from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {busyAppId === app.id
                          ? isAr
                            ? 'جارٍ التنفيذ...'
                            : 'Processing...'
                          : isAr
                            ? 'قبول ومنح عضوية'
                            : 'Approve Member'}
                      </span>
                    </button>
                  )}

                  {app.status !== 'rejected' && (
                    <button
                      type="button"
                      disabled={busyAppId === app.id}
                      onClick={() => {
                        setRejectTarget(app);
                        setRejectReason('');
                        setActionError('');
                      }}
                      className="px-4 py-2 rounded-xl border border-rose-400/40 bg-rose-500/12 hover:bg-rose-500/22 text-rose-700 dark:text-rose-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>{isAr ? 'رفض مع سبب' : 'Decline'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Rejection Reason Modal */}
      {rejectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#021327]/75 backdrop-blur-md"
        >
          <form
            onSubmit={handleConfirmReject}
            className="w-full max-w-md rounded-2xl erth-glass p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-sky-900/10 dark:border-sky-300/18 pb-3">
              <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white">
                {isAr ? `رفض طلب: ${rejectTarget.fullName}` : `Decline: ${rejectTarget.fullName}`}
              </h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">
                {isAr
                  ? 'سبب الرفض (سيظهر للمتقدم مع إمكانية إعادة التقديم) *'
                  : 'Rejection Reason (visible to applicant for re-applying) *'}
              </label>
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={
                  isAr
                    ? 'مثال: يرجى توضيح مجال الاهتمام أو إرفاق نبذة مختصرة وإعادة الإرسال.'
                    : 'e.g. Please clarify your area of interest and re-submit.'
                }
                className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/60 text-sm"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 rounded-xl border border-sky-900/15 dark:border-sky-300/25 text-xs font-bold cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={Boolean(busyAppId)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {busyAppId
                  ? isAr
                    ? 'جارٍ التنفيذ...'
                    : 'Processing...'
                  : isAr
                    ? 'تأكيد الرفض'
                    : 'Confirm Decline'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
