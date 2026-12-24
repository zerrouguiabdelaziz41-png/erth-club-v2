import React, { Suspense, lazy, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Archive,
  Award,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Edit3,
  Eye,
  FileCheck2,
  Globe,
  Hourglass,
  Inbox,
  LayoutDashboard,
  Lock,
  Mail,
  MapPin,
  Megaphone,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Send,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { ACTIVITY_CATEGORIES, IMAGES } from '../data/clubData';
import {
  AccountRole,
  ActivityPublicationStatus,
  ActivityReport,
  BilingualText,
  CertificateSnapshot,
  ClubActivity,
  ClubMemberRecord,
  ClubNotification,
  ContactSubmission,
  CustomCertificateRecord,
  EnrollmentRequest,
  Language,
  NewsArticle,
  NotificationCategory,
  RequestStatus,
  RolePermissionsMatrix,
  SiteContentConfig,
  SiteInterfaceRevision,
} from '../types';
import { EligibleOrganizerOption } from '../services/activitySupabase';
import { AvatarIllustration } from './ErthLogo';
import { SafeImage } from './SafeImage';
import { tactileTap } from './MotionPrimitives';
import { OdometerCounter, SpotlightSurface, TideProgressBar } from './UiMoments';
import {
  DEFAULT_CLUB_DIRECTOR_NAME,
  ParticipationCertificate,
  downloadCertificatePng,
} from './CertificateModal';
import { getRoleDisplayLabel } from './MembershipCard';
const SiteInterfaceManagerPanel = lazy(() =>
  import('./SiteInterfaceManagerPanel').then((m) => ({
    default: m.SiteInterfaceManagerPanel,
  }))
);

// ---------------------------------------------------------------------------
// 1. Admin Overview Panel (لوحة إحصائيات عامة للموقع)
// ---------------------------------------------------------------------------

interface AdminOverviewPanelProps {
  language: Language;
  members: ClubMemberRecord[];
  activities: ClubActivity[];
  requests: EnrollmentRequest[];
  news: NewsArticle[];
  activityReports: ActivityReport[];
  contactSubmissions: ContactSubmission[];
  onNavigateTab: (tab: string) => void;
  onOpenAddActivity: () => void;
  onOpenAddMember: () => void;
  onOpenPublishNews: () => void;
}

export const AdminOverviewPanel: React.FC<AdminOverviewPanelProps> = ({
  language,
  members,
  activities,
  requests,
  news,
  activityReports,
  contactSubmissions,
  onNavigateTab,
  onOpenAddActivity,
  onOpenAddMember,
  onOpenPublishNews,
}) => {
  const isAr = language === 'ar';

  const activeMembers = members.filter((m) => m.status === 'active').length;
  const organizersCount = members.filter((m) => m.role === 'supervisor').length;
  const publishedActivities = activities.filter(
    (a) => !a.publicationStatus || a.publicationStatus === 'published'
  );
  const pendingNewActivities = activities.filter(
    (a) => a.publicationStatus === 'pending_approval'
  );
  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const totalApprovalsWaiting = pendingNewActivities.length + pendingRequests.length;

  const totalSeatsUsed = publishedActivities.reduce((s, a) => s + a.participantsCount, 0);
  const totalSeatsCapacity = publishedActivities.reduce((s, a) => s + a.capacity, 0);
  const fillRate = totalSeatsCapacity > 0 ? Math.round((totalSeatsUsed / totalSeatsCapacity) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* KPI Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <SpotlightSurface
          asButton
          onClick={() => onNavigateTab('members')}
          spotlightColor="rgba(56, 189, 248, 0.14)"
          className="rounded-xl erth-glass p-4 flex items-center justify-between text-start cursor-pointer"
        >
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-sky-500/15 border border-sky-400/30 text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-medium text-slate-600 dark:text-sky-100/75 block">
                {isAr ? 'الأعضاء والمنظمون' : 'Members & Organizers'}
              </span>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-300 font-semibold tabular-nums">
                {isAr
                  ? `${activeMembers} نشط · ${organizersCount} منظّم`
                  : `${activeMembers} active · ${organizersCount} orgs`}
              </span>
            </div>
          </div>
          <span className="relative z-10 font-display font-extrabold text-2xl text-[#08203a] dark:text-white tabular-nums">
            <OdometerCounter value={members.length} />
          </span>
        </SpotlightSurface>

        <SpotlightSurface
          asButton
          onClick={() => onNavigateTab('activities')}
          spotlightColor="rgba(249, 115, 22, 0.14)"
          className="rounded-xl erth-glass p-4 flex items-center justify-between text-start cursor-pointer"
        >
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-orange-500/15 border border-orange-500/30 text-[#f97316] dark:text-[#fb923c] flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-medium text-slate-600 dark:text-sky-100/75 block">
                {isAr ? 'الأنشطة الكلية' : 'Total Activities'}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-sky-100/60 tabular-nums">
                {isAr
                  ? `${publishedActivities.length} منشور · إشغال ${fillRate}%`
                  : `${publishedActivities.length} live · ${fillRate}% full`}
              </span>
            </div>
          </div>
          <span className="relative z-10 font-display font-extrabold text-2xl text-[#08203a] dark:text-white tabular-nums">
            <OdometerCounter value={activities.length} />
          </span>
        </SpotlightSurface>

        <SpotlightSurface
          asButton
          onClick={() => onNavigateTab('approvals')}
          spotlightColor="rgba(245, 158, 11, 0.16)"
          className="rounded-xl erth-glass p-4 flex items-center justify-between text-start cursor-pointer"
        >
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-300 flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-medium text-slate-600 dark:text-sky-100/75 block">
                {isAr ? 'مركز الموافقات الموحد' : 'Approvals Queue'}
              </span>
              <span className="text-[11px] text-amber-600 dark:text-amber-300 font-semibold tabular-nums">
                {isAr
                  ? `${pendingNewActivities.length} أنشطة · ${pendingRequests.length} طلبات`
                  : `${pendingNewActivities.length} acts · ${pendingRequests.length} reqs`}
              </span>
            </div>
          </div>
          <span className="relative z-10 font-display font-extrabold text-2xl text-[#08203a] dark:text-white tabular-nums">
            <OdometerCounter value={totalApprovalsWaiting} />
          </span>
        </SpotlightSurface>

        <SpotlightSurface
          asButton
          onClick={() => onNavigateTab('news')}
          spotlightColor="rgba(16, 185, 129, 0.14)"
          className="rounded-xl erth-glass p-4 flex items-center justify-between text-start cursor-pointer"
        >
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-medium text-slate-600 dark:text-sky-100/75 block">
                {isAr ? 'التقارير والأخبار' : 'Reports & Posts'}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-sky-100/60 tabular-nums">
                {isAr
                  ? `${activityReports.length} تقارير · ${contactSubmissions.length} رسائل`
                  : `${activityReports.length} reports · ${contactSubmissions.length} msgs`}
              </span>
            </div>
          </div>
          <span className="relative z-10 font-display font-extrabold text-2xl text-[#08203a] dark:text-white tabular-nums">
            <OdometerCounter value={news.length} />
          </span>
        </SpotlightSurface>
      </div>

      {/* Quick Admin Shortcuts & Live Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl erth-glass p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white flex items-center gap-2">
              <LayoutDashboard className="w-4 h-4 text-[#f97316]" />
              <span>{isAr ? 'توزيع الأنشطة ونسب الإشغال' : 'Activities & Seat Utilization'}</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenAddActivity}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-l from-[#f97316] to-[#ea580c] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'نشاط جديد' : 'Add Activity'}</span>
              </button>
              <button
                type="button"
                onClick={onOpenAddMember}
                className="px-3 py-1.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 text-xs font-bold text-[#08203a] dark:text-white hover:border-[#38bdf8] inline-flex items-center gap-1 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#38bdf8]" />
                <span>{isAr ? 'إضافة عضو' : 'Add Member'}</span>
              </button>
              <button
                type="button"
                onClick={onOpenPublishNews}
                className="px-3 py-1.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 text-xs font-bold text-[#08203a] dark:text-white hover:border-[#f97316] inline-flex items-center gap-1 cursor-pointer"
              >
                <Megaphone className="w-3.5 h-3.5 text-[#f97316]" />
                <span>{isAr ? 'نشر إعلان' : 'Publish Post'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {activities.slice(0, 5).map((act) => {
              const pct = act.capacity > 0 ? Math.round((act.participantsCount / act.capacity) * 100) : 0;
              return (
                <div key={act.id} className="rounded-xl erth-glass-subtle p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-[#08203a] dark:text-white truncate">
                        {isAr ? act.title.ar : act.title.en}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-sky-100/65 truncate">
                        · {isAr ? act.supervisor.ar : act.supervisor.en}
                      </span>
                    </div>
                    <span className="font-bold text-[#0284c7] dark:text-[#38bdf8] tabular-nums shrink-0">
                      {act.participantsCount}/{act.capacity} ({pct}%)
                    </span>
                  </div>
                  <TideProgressBar value={act.participantsCount} max={Math.max(act.capacity, 1)} heightClass="h-1.5" />
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          {/* Role Breakdown & Quick Module Links */}
          <div className="rounded-2xl erth-glass p-5 space-y-3.5">
            <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white">
              {isAr ? 'بنية العضوية والصلاحيات' : 'Membership & Role Distribution'}
            </h3>
            <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
              <div className="rounded-xl erth-glass-subtle p-3">
                <div className="font-display font-extrabold text-xl text-[#0284c7] dark:text-[#38bdf8]">
                  {members.filter((m) => m.role === 'member').length}
                </div>
                <div className="text-[11px] font-semibold text-slate-500 dark:text-sky-100/70">
                  {isAr ? 'أعضاء' : 'Members'}
                </div>
              </div>
              <div className="rounded-xl erth-glass-subtle p-3">
                <div className="font-display font-extrabold text-xl text-[#f97316] dark:text-[#fb923c]">
                  {organizersCount}
                </div>
                <div className="text-[11px] font-semibold text-slate-500 dark:text-sky-100/70">
                  {isAr ? 'منظّمو أنشطة' : 'Organizers'}
                </div>
              </div>
              <div className="rounded-xl erth-glass-subtle p-3">
                <div className="font-display font-extrabold text-xl text-emerald-600 dark:text-emerald-300">
                  {members.filter((m) => m.role === 'admin').length}
                </div>
                <div className="text-[11px] font-semibold text-slate-500 dark:text-sky-100/70">
                  {isAr ? 'مدراء' : 'Admins'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {[
                { tab: 'approvals', ar: 'مركز الموافقات', en: 'Approvals Center', count: totalApprovalsWaiting },
                { tab: 'certificates', ar: 'اعتماد الشهادات', en: 'Certificates', count: undefined },
                { tab: 'content', ar: 'محتوى الموقع', en: 'Site Content', count: contactSubmissions.length },
                { tab: 'permissions', ar: 'الأدوار والصلاحيات', en: 'Permissions', count: undefined },
              ].map((link) => (
                <button
                  key={link.tab}
                  type="button"
                  onClick={() => onNavigateTab(link.tab)}
                  className="rounded-xl erth-glass-subtle hover:border-[#f97316] p-3 text-start flex items-center justify-between gap-2 text-xs font-bold text-[#08203a] dark:text-white cursor-pointer transition-colors"
                >
                  <span>{isAr ? link.ar : link.en}</span>
                  {typeof link.count === 'number' && link.count > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#f97316] text-white text-[10px] tabular-nums">
                      {link.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Recent Closing Reports from Organizers */}
          <div className="rounded-2xl erth-glass p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white">
                {isAr ? 'آخر تقارير المنظّمين' : 'Latest Organizer Reports'}
              </h3>
              <span className="text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
                {activityReports.length}
              </span>
            </div>
            {activityReports.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-sky-100/70">
                {isAr
                  ? 'لم تُرسل تقارير أنشطة ختامية بعد.'
                  : 'No closing activity reports submitted yet.'}
              </p>
            ) : (
              <div className="space-y-2">
                {activityReports.slice(0, 3).map((rep) => (
                  <div key={rep.id} className="rounded-xl erth-glass-subtle p-3 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#08203a] dark:text-white truncate">
                        {isAr ? rep.activityTitle.ar : rep.activityTitle.en}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-300 tabular-nums shrink-0">
                        {rep.actualAttendanceCount}/{rep.registeredCount}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-sky-100/70 line-clamp-1">
                      {rep.organizerName} · {rep.summary}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. Unified Approvals Center (مركز موافقات موحد)
// ---------------------------------------------------------------------------

interface AdminApprovalsCenterPanelProps {
  language: Language;
  activities: ClubActivity[];
  requests: EnrollmentRequest[];
  onApproveActivityPublication?: (activityId: string, approved: boolean, reason?: string) => void;
  onUpdateRequestStatus: (
    id: string,
    status: RequestStatus,
    reason?: string
  ) => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onRejectRequest: (req: EnrollmentRequest) => void;
  renderStatusBadge: (status: RequestStatus) => React.ReactNode;
  showFeedback: (msg: string) => void;
}

export const AdminApprovalsCenterPanel: React.FC<AdminApprovalsCenterPanelProps> = ({
  language,
  activities,
  requests,
  onApproveActivityPublication,
  onUpdateRequestStatus,
  onRejectRequest,
  renderStatusBadge,
  showFeedback,
}) => {
  const isAr = language === 'ar';
  const [filterKind, setFilterKind] = useState<
    'all' | 'new_activities' | 'changes' | 'organizers' | 'enrollments'
  >('all');
  const [statusFilter, setStatusFilter] = useState<'pending' | 'all'>('pending');
  const [declineActTarget, setDeclineActTarget] = useState<ClubActivity | null>(null);
  const [declineActReason, setDeclineActReason] = useState('');

  const newPendingActivities = activities.filter((a) =>
    statusFilter === 'pending'
      ? a.publicationStatus === 'pending_approval'
      : a.publicationStatus === 'pending_approval' || a.publicationStatus === 'rejected'
  );

  const changeRequests = requests.filter(
    (r) =>
      (r.requestType === 'edit_activity' || r.requestType === 'delete_activity') &&
      (statusFilter === 'pending' ? r.status === 'pending' : true)
  );

  const organizerRequests = requests.filter(
    (r) =>
      (r.requestType === 'become_organizer' || r.requestType === 'organize') &&
      (statusFilter === 'pending' ? r.status === 'pending' : true)
  );

  const enrollmentRequests = requests.filter(
    (r) =>
      (!r.requestType || r.requestType === 'enrollment') &&
      (statusFilter === 'pending' ? r.status === 'pending' : true)
  );

  const totalPendingAll =
    activities.filter((a) => a.publicationStatus === 'pending_approval').length +
    requests.filter((r) => r.status === 'pending').length;

  return (
    <div className="rounded-2xl erth-glass p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-sky-900/10 dark:border-sky-300/18">
        <div>
          <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-[#f97316]" />
            <span>{isAr ? 'مركز الموافقات الموحد' : 'Unified Approvals Center'}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-sky-100/70 mt-0.5">
            {isAr
              ? 'مراجعة واعتماد الأنشطة الجديدة، طلبات التعديل والحذف من المنظّمين، طلبات الاعتماد كمنظّم، وطلبات التسجيل.'
              : 'Approve or decline new activities, organizer edit/delete requests, organizer applications, and registrations.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('pending')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer tabular-nums ${
              statusFilter === 'pending'
                ? 'bg-[#f97316] text-white'
                : 'border border-sky-900/15 dark:border-sky-300/25 text-slate-600 dark:text-sky-100/80'
            }`}
          >
            {isAr ? `قيد الانتظار (${totalPendingAll})` : `Pending (${totalPendingAll})`}
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-[#0284c7] text-white'
                : 'border border-sky-900/15 dark:border-sky-300/25 text-slate-600 dark:text-sky-100/80'
            }`}
          >
            {isAr ? 'السجل الكامل' : 'All History'}
          </button>
        </div>
      </div>

      {/* Category Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all' as const, ar: 'الكل', en: 'All Queues', count: newPendingActivities.length + changeRequests.length + organizerRequests.length + enrollmentRequests.length },
            { id: 'new_activities' as const, ar: 'أنشطة جديدة للنشر', en: 'New Activities', count: newPendingActivities.length },
            { id: 'changes' as const, ar: 'تعديل / حذف نشاط', en: 'Edit / Delete Requests', count: changeRequests.length },
            { id: 'organizers' as const, ar: 'ترقية المنظّمين والمقترحات', en: 'Organizers & Proposals', count: organizerRequests.length },
            { id: 'enrollments' as const, ar: 'تسجيل الأعضاء', en: 'Member Enrollments', count: enrollmentRequests.length },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterKind(tab.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
              filterKind === tab.id
                ? 'bg-[#f97316] text-white shadow-sm'
                : 'border border-sky-900/15 dark:border-sky-300/25 text-slate-600 dark:text-sky-100/80 hover:border-[#f97316]'
            }`}
          >
            <span>{isAr ? tab.ar : tab.en}</span>
            <span className="opacity-85">({tab.count})</span>
          </button>
        ))}
      </div>

      {/* Queue 1: New Activities awaiting Publication */}
      {(filterKind === 'all' || filterKind === 'new_activities') && newPendingActivities.length > 0 && (
        <section className="space-y-3">
          <h4 className="font-display font-bold text-sm text-[#08203a] dark:text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#f97316]" />
            <span>{isAr ? 'أنشطة جديدة بانتظار اعتماد النشر' : 'New Activities Pending Publication'}</span>
          </h4>
          <div className="space-y-3">
            {newPendingActivities.map((act) => (
              <div key={act.id} className="rounded-xl erth-glass-subtle p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <SafeImage
                    src={act.image}
                    alt={isAr ? act.title.ar : act.title.en}
                    className="w-20 h-16 rounded-lg object-contain bg-[#021327] p-0.5 shrink-0 border border-sky-900/10 dark:border-sky-300/20"
                  />
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#08203a] dark:text-white">
                        {isAr ? act.title.ar : act.title.en}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                        {act.publicationStatus === 'rejected'
                          ? isAr
                            ? 'مرفوض سابقاً'
                            : 'Declined'
                          : isAr
                            ? 'طلب نشر نشاط جديد'
                            : 'New Activity Submission'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-sky-100/75">
                      {isAr ? 'المنظّم:' : 'Organizer:'} {isAr ? act.supervisor.ar : act.supervisor.en} ·{' '}
                      {act.dateRange} · {act.capacity} {isAr ? 'مقعد' : 'seats'}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-sky-100/80 line-clamp-2">
                      {isAr ? act.description.ar : act.description.en}
                    </p>
                  </div>
                </div>

                {act.publicationStatus === 'pending_approval' && (
                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    <motion.button
                      type="button"
                      whileTap={tactileTap}
                      onClick={() => {
                        onApproveActivityPublication?.(act.id, true);
                        showFeedback(
                          isAr
                            ? `تم قبول ونشر نشاط "${act.title.ar}".`
                            : `Activity "${act.title.en}" approved and published.`
                        );
                      }}
                      className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isAr ? 'اعتماد ونشر' : 'Approve & Publish'}</span>
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={tactileTap}
                      onClick={() => {
                        setDeclineActTarget(act);
                        setDeclineActReason('');
                      }}
                      className="px-3.5 py-2 rounded-lg bg-slate-600 hover:bg-red-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{isAr ? 'رفض' : 'Decline'}</span>
                    </motion.button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {declineActTarget && (
            <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-4 space-y-3">
              <div className="text-xs font-bold text-red-700 dark:text-red-300">
                {isAr
                  ? `تحديد سبب رفض نشر "${declineActTarget.title.ar}"`
                  : `Decline reason for "${declineActTarget.title.en}"`}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={declineActReason}
                  onChange={(e) => setDeclineActReason(e.target.value)}
                  placeholder={isAr ? 'اكتب سبب الرفض ليصل للمنظّم...' : 'Reason sent to organizer...'}
                  className="flex-1 h-9 px-3 rounded-lg border border-red-500/30 bg-white/80 dark:bg-[#021327]/70 text-xs text-slate-900 dark:text-white"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onApproveActivityPublication?.(declineActTarget.id, false, declineActReason);
                      setDeclineActTarget(null);
                      setDeclineActReason('');
                      showFeedback(isAr ? 'تم رفض نشر النشاط وإشعار المنظّم.' : 'Activity declined.');
                    }}
                    className="px-4 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                  >
                    {isAr ? 'تأكيد الرفض' : 'Confirm'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeclineActTarget(null)}
                    className="px-3 py-1.5 rounded-lg border border-sky-900/20 dark:border-sky-300/25 text-xs font-semibold cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Queue 2: Activity Edit / Delete Requests (Comparison View) */}
      {(filterKind === 'all' || filterKind === 'changes') && changeRequests.length > 0 && (
        <section className="space-y-3">
          <h4 className="font-display font-bold text-sm text-[#08203a] dark:text-white flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-amber-500" />
            <span>{isAr ? 'طلبات تعديل وحذف الأنشطة المنشورة' : 'Published Activity Edit & Delete Requests'}</span>
          </h4>
          <div className="space-y-3">
            {changeRequests.map((req) => {
              const currentAct = activities.find((a) => a.id === req.activityId);
              const isDelete = req.requestType === 'delete_activity';
              return (
                <div key={req.id} className="rounded-xl erth-glass-subtle p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                            isDelete
                              ? 'bg-red-500/15 text-red-600 dark:text-red-300 border-red-500/30'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                          }`}
                        >
                          {isDelete
                            ? isAr
                              ? 'طلب حذف نشاط'
                              : 'Delete Request'
                            : isAr
                              ? 'طلب تعديل نشاط'
                              : 'Edit Request'}
                        </span>
                        <span className="font-bold text-sm text-[#08203a] dark:text-white">
                          {isAr ? req.activityTitle.ar : req.activityTitle.en}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-sky-100/70">
                        {isAr ? 'مقدّم من:' : 'Submitted by:'} {isAr ? req.applicantName.ar : req.applicantName.en} · {req.date}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {renderStatusBadge(req.status)}
                      {req.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const res = onUpdateRequestStatus(req.id, 'approved');
                              if (res && !res.ok) {
                                showFeedback(
                                  isAr
                                    ? res.errorAr || 'تعذر تنفيذ الموافقة.'
                                    : res.errorEn || 'Approval failed.'
                                );
                                return;
                              }
                              showFeedback(
                                isDelete
                                  ? isAr
                                    ? 'تم اعتماد الحذف وإزالة النشاط.'
                                    : 'Deletion approved.'
                                  : isAr
                                    ? 'تم اعتماد التعديلات وتحديث النشاط.'
                                    : 'Edits approved and applied.'
                              );
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{isAr ? 'موافقة' : 'Approve'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectRequest(req)}
                            className="px-3 py-1.5 rounded-lg bg-slate-600 hover:bg-red-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>{isAr ? 'رفض' : 'Decline'}</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Current vs Proposed Side-by-Side Diff for Edit Requests */}
                  {!isDelete && req.proposedChanges && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-2 border-t border-sky-900/10 dark:border-sky-300/15">
                      <div className="rounded-lg bg-white/50 dark:bg-[#021327]/45 p-3 space-y-1">
                        <div className="font-bold text-slate-500 dark:text-sky-100/70">
                          {isAr ? 'النسخة المنشورة حالياً (مفعّلة)' : 'Current Live Version'}
                        </div>
                        {currentAct ? (
                          <>
                            <div className="font-bold text-[#08203a] dark:text-white">
                              {isAr ? currentAct.title.ar : currentAct.title.en}
                            </div>
                            <div className="text-slate-600 dark:text-sky-100/75">
                              {isAr ? currentAct.location.ar : currentAct.location.en} ·{' '}
                              {currentAct.dateRange} · {currentAct.capacity}{' '}
                              {isAr ? 'مقعد' : 'seats'}
                            </div>
                          </>
                        ) : (
                          <div className="text-slate-500">—</div>
                        )}
                      </div>

                      <div className="rounded-lg bg-amber-500/10 border border-amber-500/25 p-3 space-y-1">
                        <div className="font-bold text-amber-700 dark:text-amber-300">
                          {isAr ? 'التعديلات المقترحة من المنظّم' : 'Organizer Proposed Changes'}
                        </div>
                        <div className="font-bold text-[#08203a] dark:text-white">
                          {isAr ? req.proposedChanges.title.ar : req.proposedChanges.title.en}
                        </div>
                        <div className="text-amber-800 dark:text-amber-200/90">
                          {isAr ? req.proposedChanges.location.ar : req.proposedChanges.location.en} ·{' '}
                          {req.proposedChanges.dateRange} · {req.proposedChanges.capacity}{' '}
                          {isAr ? 'مقعد' : 'seats'}
                        </div>
                      </div>
                    </div>
                  )}

                  {req.notes && (
                    <div className="text-xs text-slate-600 dark:text-sky-100/75">
                      <span className="font-bold">{isAr ? 'السبب / الملاحظات:' : 'Notes:'}</span>{' '}
                      {isAr ? req.notes.ar : req.notes.en}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Queue 3 & 4: Organizer Applications, Proposals & Enrollments */}
      {(filterKind === 'all' || filterKind === 'organizers' || filterKind === 'enrollments') && (
        <div className="space-y-3">
          {(filterKind === 'all' || filterKind === 'organizers' ? organizerRequests : [])
            .concat(filterKind === 'all' || filterKind === 'enrollments' ? enrollmentRequests : [])
            .map((req) => (
              <div
                key={req.id}
                className="rounded-xl erth-glass-subtle p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <AvatarIllustration
                    name={isAr ? req.applicantName.ar : req.applicantName.en}
                    gender={req.gender}
                    avatarUrl={req.avatarDataUrl}
                    size="sm"
                  />
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#08203a] dark:text-white">
                        {isAr ? req.applicantName.ar : req.applicantName.en}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-500/15 text-[#0284c7] dark:text-[#38bdf8] border border-sky-400/30">
                        {req.requestType === 'become_organizer'
                          ? isAr
                            ? 'طلب اعتماد منظم'
                            : 'Organizer App'
                          : req.requestType === 'organize'
                            ? isAr
                              ? 'مقترح نشاط'
                              : 'Proposal'
                            : isAr
                              ? 'تسجيل عضو'
                              : 'Enrollment'}
                      </span>
                    </div>
                    <div className="text-xs text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
                      {isAr ? req.activityTitle.ar : req.activityTitle.en} · {req.date}
                    </div>
                    {req.notes && (
                      <p className="text-xs text-slate-600 dark:text-sky-100/75 line-clamp-2">
                        {isAr ? req.notes.ar : req.notes.en}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {renderStatusBadge(req.status)}
                  {req.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = onUpdateRequestStatus(req.id, 'approved');
                        if (res && !res.ok) {
                          showFeedback(
                            isAr
                              ? res.errorAr || 'تعذر تنفيذ الموافقة.'
                              : res.errorEn || 'Approval failed.'
                          );
                          return;
                        }
                        showFeedback(isAr ? 'تمت الموافقة بنجاح.' : 'Approved.');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isAr ? 'قبول' : 'Approve'}</span>
                    </button>
                  )}
                  {req.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => onRejectRequest(req)}
                      className="px-3 py-1.5 rounded-lg bg-slate-600 hover:bg-red-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{isAr ? 'رفض' : 'Decline'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
        </div>
      )}

      {newPendingActivities.length === 0 &&
        changeRequests.length === 0 &&
        organizerRequests.length === 0 &&
        enrollmentRequests.length === 0 && (
          <div className="py-12 rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 text-center space-y-2">
            <CheckCircle2 className="w-9 h-9 text-emerald-500 mx-auto" />
            <p className="text-sm text-slate-500 dark:text-sky-100/75">
              {isAr
                ? 'لا توجد طلبات معلّقة حالياً في مركز الموافقات.'
                : 'All clear — no pending approvals in the queue.'}
            </p>
          </div>
        )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. Members & Organizers Management (إدارة جميع الأعضاء والمنظّمين)
// ---------------------------------------------------------------------------

interface AdminMembersPanelProps {
  language: Language;
  members: ClubMemberRecord[];
  onOpenAddMember: () => void;
  onUpdateMember?: (
    memberId: string,
    updates: Partial<Pick<ClubMemberRecord, 'role' | 'status' | 'committee' | 'phone' | 'name'>>
  ) => void;
  onDeleteMember?: (memberId: string) => void;
  showFeedback: (msg: string) => void;
}

export const AdminMembersPanel: React.FC<AdminMembersPanelProps> = ({
  language,
  members,
  onOpenAddMember,
  onUpdateMember,
  onDeleteMember,
  showFeedback,
}) => {
  const isAr = language === 'ar';
  const [roleFilter, setRoleFilter] = useState<'all' | AccountRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (roleFilter !== 'all' && m.role !== roleFilter) return false;
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      const name = (isAr ? m.name.ar : m.name.en).toLowerCase();
      const com = (isAr ? m.committee.ar : m.committee.en).toLowerCase();
      return (
        name.includes(q) ||
        com.includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.membershipNumber || '').includes(q)
      );
    });
  }, [members, roleFilter, statusFilter, search, isAr]);

  return (
    <div className="rounded-2xl erth-glass p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-[#38bdf8]" />
            <span>{isAr ? 'إدارة جميع الأعضاء والمنظّمين' : 'Members & Organizers Directory'}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-sky-100/70 mt-0.5 tabular-nums">
            {isAr
              ? `إجمالي السجلات: ${members.length} · المنظّمون: ${members.filter((m) => m.role === 'supervisor').length}`
              : `Total records: ${members.length} · Organizers: ${members.filter((m) => m.role === 'supervisor').length}`}
          </p>
        </div>

        <motion.button
          type="button"
          whileTap={tactileTap}
          onClick={onOpenAddMember}
          className="px-4 py-2 rounded-lg bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white shadow-[0_6px_20px_rgba(249,115,22,0.35)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>{isAr ? 'إضافة عضو / منظّم' : 'Add Member'}</span>
        </motion.button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all' as const, ar: 'الكل', en: 'All' },
              { id: 'member' as const, ar: 'الأعضاء', en: 'Members' },
              { id: 'supervisor' as const, ar: 'منظّمو الأنشطة', en: 'Organizers' },
              { id: 'admin' as const, ar: 'المدراء', en: 'Admins' },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setRoleFilter(chip.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                roleFilter === chip.id
                  ? 'bg-[#f97316] text-white'
                  : 'border border-sky-900/15 dark:border-sky-300/25 text-slate-600 dark:text-sky-100/80'
              }`}
            >
              {isAr ? chip.ar : chip.en}
            </button>
          ))}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
            aria-label={isAr ? 'حالة الحساب' : 'Account status'}
            className="h-8 px-2.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-xs font-semibold text-slate-800 dark:text-white"
          >
            <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
            <option value="active">{isAr ? 'نشط فقط' : 'Active Only'}</option>
            <option value="inactive">{isAr ? 'موقوف' : 'Inactive'}</option>
          </select>
        </div>

        <div className="relative w-full sm:w-60">
          <Search
            className={`w-3.5 h-3.5 text-slate-400 absolute top-2.5 ${isAr ? 'left-3' : 'right-3'}`}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? 'بحث بالاسم، البريد، رقم العضوية...' : 'Search name, email, ID...'}
            className={`w-full h-9 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white ${
              isAr ? 'pr-3 pl-8' : 'pl-3 pr-8'
            }`}
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-start">
          <thead>
            <tr className="border-b border-sky-900/10 dark:border-sky-300/18 text-xs text-slate-500 dark:text-sky-200/75">
              <th className="py-2.5 px-3 text-start">{isAr ? 'العضو' : 'Member'}</th>
              <th className="py-2.5 px-3 text-start">{isAr ? 'اللجنة' : 'Committee'}</th>
              <th className="py-2.5 px-3 text-start">{isAr ? 'الدور / الصلاحية' : 'Role'}</th>
              <th className="py-2.5 px-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
              <th className="py-2.5 px-3 text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-900/10 dark:divide-sky-300/15">
            {filtered.map((m, idx) => (
              <tr key={m.id} className="hover:bg-sky-900/[0.03] dark:hover:bg-white/[0.03]">
                <td className="py-3 px-3">
                  <div className="flex items-center gap-2.5">
                    <AvatarIllustration
                      name={isAr ? m.name.ar : m.name.en}
                      gender={m.gender}
                      avatarUrl={m.avatarDataUrl}
                      variant={idx}
                      size="sm"
                    />
                    <div>
                      <div className="font-bold text-[#08203a] dark:text-white">
                        {isAr ? m.name.ar : m.name.en}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-sky-100/65">
                        #{m.membershipNumber || '—'} · {m.email}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-3 text-xs text-slate-600 dark:text-sky-100/80">
                  {isAr ? m.committee.ar : m.committee.en}
                </td>
                <td className="py-3 px-3">
                  <div className="inline-flex items-center gap-1.5">
                    <select
                      value={m.role}
                      disabled
                      aria-label={isAr ? 'تغيير الدور (قريباً)' : 'Change role (coming soon)'}
                      title={isAr ? 'قريباً' : 'Coming soon'}
                      className="h-8 px-2 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/50 dark:bg-[#021327]/45 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-xs font-bold text-[#f97316]/60 dark:text-[#fb923c]/60 opacity-65 cursor-not-allowed"
                    >
                      <option value="member">{isAr ? 'عضو' : 'Member'}</option>
                      <option value="supervisor">{isAr ? 'منظّم نشاط' : 'Activity Organizer'}</option>
                      <option value="admin">{isAr ? 'مدير الموقع' : 'Site Admin'}</option>
                    </select>
                    <span className="px-1.5 py-0.5 rounded bg-slate-500/15 text-slate-600 dark:text-sky-200/70 text-[10px] font-bold whitespace-nowrap">
                      {isAr ? 'قريباً' : 'Soon'}
                    </span>
                  </div>
                </td>
                <td className="py-3 px-3">
                  <button
                    type="button"
                    disabled
                    title={isAr ? 'قريباً' : 'Coming soon'}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold border opacity-65 cursor-not-allowed inline-flex items-center gap-1.5 ${
                      m.status === 'active'
                        ? 'bg-emerald-500/10 text-emerald-700/75 dark:text-emerald-300/75 border-emerald-500/25'
                        : 'bg-red-500/10 text-red-600/75 dark:text-red-300/75 border-red-500/25'
                    }`}
                  >
                    <span>
                      {m.status === 'active'
                        ? isAr
                          ? 'نشط'
                          : 'Active'
                        : isAr
                          ? 'موقوف'
                          : 'Inactive'}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-500/15 text-slate-600 dark:text-sky-200/70 text-[10px] font-bold">
                      {isAr ? 'قريباً' : 'Soon'}
                    </span>
                  </button>
                </td>
                <td className="py-3 px-3 text-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (members.length <= 1) return;
                      onDeleteMember?.(m.id);
                      showFeedback(isAr ? 'تمت إزالة السجل.' : 'Record deleted.');
                    }}
                    disabled={members.length <= 1}
                    title={isAr ? 'حذف العضو' : 'Delete member'}
                    className="p-1.5 rounded-lg border border-red-500/30 text-red-600 dark:text-red-300 hover:bg-red-600 hover:text-white disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. Activities Management & Organizer Assignment (إدارة الأنشطة وتعيين المنظّمين)
// ---------------------------------------------------------------------------

interface AdminActivitiesPanelProps {
  language: Language;
  activities: ClubActivity[];
  members: ClubMemberRecord[];
  eligibleOrganizers?: EligibleOrganizerOption[];
  activityReports: ActivityReport[];
  onOpenAddActivity: () => void;
  onOpenEditActivity: (act: ClubActivity) => void;
  onDeleteActivity: (act: ClubActivity) => void;
  onAssignSupervisor?: (
    activityId: string,
    supervisorMember: ClubMemberRecord
  ) => void | Promise<{ ok: boolean; errorAr?: string; errorEn?: string }>;
  onTogglePublication?: (
    activityId: string,
    status: ActivityPublicationStatus
  ) => void | Promise<{ ok: boolean; errorAr?: string; errorEn?: string }>;
  showFeedback: (msg: string) => void;
}

export const AdminActivitiesPanel: React.FC<AdminActivitiesPanelProps> = ({
  language,
  activities,
  members,
  eligibleOrganizers = [],
  activityReports,
  onOpenAddActivity,
  onOpenEditActivity,
  onDeleteActivity,
  onAssignSupervisor,
  onTogglePublication,
  showFeedback,
}) => {
  const isAr = language === 'ar';
  const [pubFilter, setPubFilter] = useState<'all' | ActivityPublicationStatus>('all');
  const [search, setSearch] = useState('');

  const organizersPool = useMemo<ClubMemberRecord[]>(() => {
    if (eligibleOrganizers.length > 0) {
      return eligibleOrganizers.map((org) => ({
        id: org.id,
        name: { ar: org.fullName, en: org.fullName },
        email: org.email,
        phone: '',
        membershipNumber: '',
        role: org.role === 'admin' ? 'admin' : 'supervisor',
        status: 'active',
        committee: { ar: 'لجنة التنظيم', en: 'Organizing Committee' },
        joinedDate: '',
        gender: 'male',
      }));
    }
    return members.filter((m) => m.role === 'supervisor' || m.role === 'admin');
  }, [eligibleOrganizers, members]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((a) => {
      const pub = a.publicationStatus || 'published';
      if (pubFilter !== 'all' && pub !== pubFilter) return false;
      if (!q) return true;
      const title = (isAr ? a.title.ar : a.title.en).toLowerCase();
      const sup = (isAr ? a.supervisor.ar : a.supervisor.en).toLowerCase();
      return title.includes(q) || sup.includes(q);
    });
  }, [activities, pubFilter, search, isAr]);

  return (
    <div className="rounded-2xl erth-glass p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#f97316]" />
            <span>{isAr ? 'إدارة الأنشطة وتعيين المنظّمين' : 'Activities & Organizer Assignment'}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-sky-100/70 mt-0.5">
            {isAr
              ? 'إضافة وتعديل وحذف الأنشطة، تغيير حالة النشر والأرشفة، وتعيين منظّم كل نشاط مع إشعاره فوراً.'
              : 'Manage all club activities, toggle publication or archive visibility, and assign organizers.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddActivity}
          className="px-4 py-2 rounded-lg bg-gradient-to-l from-[#f97316] to-[#ea580c] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'إضافة نشاط مباشر' : 'Add Live Activity'}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all' as const, ar: `الكل (${activities.length})`, en: `All (${activities.length})` },
              { id: 'published' as const, ar: 'منشور', en: 'Published' },
              { id: 'pending_approval' as const, ar: 'بانتظار الموافقة', en: 'Pending Approval' },
              { id: 'draft' as const, ar: 'مسودات', en: 'Drafts' },
              { id: 'archived' as const, ar: 'مؤرشف', en: 'Archived' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setPubFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer tabular-nums ${
                pubFilter === f.id
                  ? 'bg-[#f97316] text-white'
                  : 'border border-sky-900/15 dark:border-sky-300/25 text-slate-600 dark:text-sky-100/80'
              }`}
            >
              {isAr ? f.ar : f.en}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-56">
          <Search
            className={`w-3.5 h-3.5 text-slate-400 absolute top-2.5 ${isAr ? 'left-3' : 'right-3'}`}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? 'بحث بعنوان النشاط أو المنظّم...' : 'Search activity or organizer...'}
            className={`w-full h-9 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white ${
              isAr ? 'pr-3 pl-8' : 'pl-3 pr-8'
            }`}
          />
        </div>
      </div>

      {/* Activities Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((act) => {
          const pub = act.publicationStatus || 'published';
          const hasReport = activityReports.some((r) => r.activityId === act.id);
          const matchedSupMember = organizersPool.find(
            (m) =>
              (act.organizerId && m.id === act.organizerId) ||
              (act.supervisorEmail &&
                m.email.toLowerCase() === act.supervisorEmail.toLowerCase()) ||
              m.name.ar === act.supervisor.ar ||
              m.name.en === act.supervisor.en
          );

          return (
            <div key={act.id} className="rounded-xl erth-glass-subtle p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <SafeImage
                  src={act.image}
                  alt={isAr ? act.title.ar : act.title.en}
                  className="w-20 h-16 rounded-lg object-contain bg-[#021327] p-0.5 shrink-0 border border-sky-900/10 dark:border-sky-300/20"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-bold text-sm text-[#08203a] dark:text-white line-clamp-1">
                      {isAr ? act.title.ar : act.title.en}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                        pub === 'published'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                          : pub === 'pending_approval'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                            : pub === 'archived'
                              ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30'
                              : pub === 'rejected'
                                ? 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30'
                                : 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30'
                      }`}
                    >
                      {pub === 'published'
                        ? isAr
                          ? 'منشور'
                          : 'Published'
                        : pub === 'pending_approval'
                          ? isAr
                            ? 'بانتظار الموافقة'
                            : 'Pending'
                          : pub === 'archived'
                            ? isAr
                              ? 'مؤرشف'
                              : 'Archived'
                            : pub === 'rejected'
                              ? isAr
                                ? 'مرفوض'
                                : 'Rejected'
                              : isAr
                                ? 'مسودة'
                                : 'Draft'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-sky-100/70 tabular-nums">
                    {act.dateRange || (isAr ? 'تاريخ غير محدد' : 'No date')} · {act.participantsCount}/{act.capacity} {isAr ? 'مشارك' : 'enrolled'}
                    {hasReport && (
                      <span className="mx-1.5 text-emerald-600 dark:text-emerald-300 font-bold">
                        · {isAr ? '✓ تقرير ختامي مرفوع' : '✓ Report Submitted'}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Assign Organizer Dropdown */}
              <div className="rounded-lg bg-white/50 dark:bg-[#021327]/50 border border-sky-900/10 dark:border-sky-300/15 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-600 dark:text-sky-100/80 inline-flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span>{isAr ? 'المنظّم المسؤول:' : 'Assigned Organizer:'}</span>
                </span>
                <select
                  value={matchedSupMember?.id || ''}
                  onChange={async (e) => {
                    const sourceList = organizersPool.length > 0 ? organizersPool : members;
                    const target = sourceList.find((m) => m.id === e.target.value);
                    if (target && onAssignSupervisor) {
                      const res = await onAssignSupervisor(act.id, target);
                      if (res && !res.ok) {
                        showFeedback(
                          (isAr ? res.errorAr : res.errorEn) ||
                            (isAr ? 'تعذر تعيين المنظّم.' : 'Could not assign organizer.')
                        );
                        return;
                      }
                      showFeedback(
                        isAr
                          ? `تم تعيين ${target.name.ar} منظّماً لنشاط "${act.title.ar}" وإشعاره.`
                          : `Assigned ${target.name.en} to "${act.title.en}".`
                      );
                    }
                  }}
                  aria-label={isAr ? 'تعيين منظّم النشاط' : 'Assign activity organizer'}
                  className="h-8 px-2.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white dark:bg-[#041d38] text-xs font-semibold text-[#08203a] dark:text-white"
                >
                  {!matchedSupMember && (
                    <option value="">{isAr ? act.supervisor.ar : act.supervisor.en}</option>
                  )}
                  {(organizersPool.length > 0 ? organizersPool : members).map((m) => (
                    <option key={m.id} value={m.id}>
                      {isAr ? m.name.ar : m.name.en} ({getRoleDisplayLabel(m.role, isAr)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const nextPub: ActivityPublicationStatus =
                        pub === 'published' ? 'draft' : 'published';
                      const res = await onTogglePublication?.(act.id, nextPub);
                      if (res && !res.ok) {
                        showFeedback(
                          (isAr ? res.errorAr : res.errorEn) ||
                            (isAr ? 'تعذر تحديث حالة النشاط.' : 'Could not update status.')
                        );
                        return;
                      }
                      showFeedback(
                        nextPub === 'published'
                          ? isAr
                            ? 'تم نشر النشاط للجمهور.'
                            : 'Activity published.'
                          : isAr
                            ? 'تم تحويل النشاط إلى مسودة.'
                            : 'Activity moved to draft.'
                      );
                    }}
                    className="px-3 py-1.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 text-xs font-bold text-[#08203a] dark:text-white hover:border-[#38bdf8] cursor-pointer"
                  >
                    {pub === 'published'
                      ? isAr
                        ? 'تحويل لمسودة'
                        : 'Move to Draft'
                      : isAr
                        ? 'نشر مباشر'
                        : 'Publish Live'}
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      const nextPub: ActivityPublicationStatus =
                        pub === 'archived' ? 'draft' : 'archived';
                      const res = await onTogglePublication?.(act.id, nextPub);
                      if (res && !res.ok) {
                        showFeedback(
                          (isAr ? res.errorAr : res.errorEn) ||
                            (isAr ? 'تعذر أرشفة النشاط.' : 'Could not archive activity.')
                        );
                        return;
                      }
                      showFeedback(
                        nextPub === 'archived'
                          ? isAr
                            ? 'تمت أرشفة النشاط بنجاح.'
                            : 'Activity archived.'
                          : isAr
                            ? 'تمت استعادة النشاط كمسودة.'
                            : 'Activity restored as draft.'
                      );
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 text-xs font-bold text-slate-600 dark:text-sky-100/80 hover:border-amber-400 hover:text-amber-600 dark:hover:text-amber-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>
                      {pub === 'archived'
                        ? isAr
                          ? 'استعادة'
                          : 'Restore'
                        : isAr
                          ? 'أرشفة'
                          : 'Archive'}
                    </span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenEditActivity(act)}
                    className="px-3 py-1.5 rounded-lg border border-[#38bdf8]/45 bg-sky-500/10 hover:bg-[#0284c7] hover:text-white text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تعديل' : 'Edit'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteActivity(act)}
                    className="px-3 py-1.5 rounded-lg border border-red-500/35 bg-red-500/10 hover:bg-red-600 hover:text-white text-xs font-bold text-red-600 dark:text-red-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'حذف' : 'Delete'}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 5. Site Content & Pages Editor + Contact Inbox (إدارة المحتوى والصفحات)
// ---------------------------------------------------------------------------

interface AdminContentPagesPanelProps {
  language: Language;
  siteContent: SiteContentConfig;
  siteContentDraft?: SiteContentConfig | null;
  siteContentHistory?: SiteInterfaceRevision[];
  contactSubmissions: ContactSubmission[];
  onUpdateSiteContent?: (next: SiteContentConfig) => void;
  onResetSiteContent?: () => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onSaveSiteDraft?: (nextDraft: SiteContentConfig) => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onPublishSiteContent?: (configToPublish: SiteContentConfig, note?: string) => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onDiscardSiteDraft?: () => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onRestoreSiteRevision?: (revisionId: string, publishImmediately?: boolean) => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  showFeedback: (msg: string) => void;
}

export const AdminContentPagesPanel: React.FC<AdminContentPagesPanelProps> = ({
  language,
  siteContent,
  siteContentDraft = null,
  siteContentHistory = [],
  contactSubmissions,
  onUpdateSiteContent,
  onResetSiteContent,
  onSaveSiteDraft,
  onPublishSiteContent,
  onDiscardSiteDraft,
  onRestoreSiteRevision,
  showFeedback,
}) => {
  const isAr = language === 'ar';

  return (
    <div className="space-y-5">
      <Suspense
        fallback={
          <div
            role="status"
            aria-live="polite"
            className="min-h-[220px] rounded-2xl erth-glass flex flex-col items-center justify-center gap-2.5 p-6"
          >
            <span className="w-7 h-7 rounded-full border-2 border-[#f97316]/25 border-t-[#f97316] animate-spin" />
            <span className="text-xs font-medium text-slate-600 dark:text-sky-100/80">
              {isAr ? 'جاري تحميل محرر الواجهة...' : 'Loading interface manager...'}
            </span>
          </div>
        }
      >
      <SiteInterfaceManagerPanel
        language={language}
        publishedContent={siteContent}
        draftContent={siteContentDraft}
        revisionHistory={siteContentHistory}
        onSaveDraft={(nextDraft) => {
          if (onSaveSiteDraft) return onSaveSiteDraft(nextDraft);
          onUpdateSiteContent?.(nextDraft);
          return { ok: true };
        }}
        onPublishDraft={(configToPublish, note) => {
          if (onPublishSiteContent) return onPublishSiteContent(configToPublish, note);
          onUpdateSiteContent?.(configToPublish);
          return { ok: true };
        }}
        onDiscardDraft={() => {
          if (onDiscardSiteDraft) return onDiscardSiteDraft();
          return { ok: true };
        }}
        onRestoreRevision={(revId, publishImmediately) => {
          if (onRestoreSiteRevision) return onRestoreSiteRevision(revId, publishImmediately);
          return { ok: true };
        }}
        onResetDefaults={() => {
          if (onResetSiteContent) return onResetSiteContent();
          return { ok: true };
        }}
        showFeedback={showFeedback}
      />
      </Suspense>

      {/* Contact Page Submissions Inbox */}
      <div className="rounded-2xl erth-glass p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-display font-bold text-base text-[#08203a] dark:text-white flex items-center gap-2">
            <Inbox className="w-4 h-4 text-[#f97316]" />
            <span>{isAr ? 'صندوق رسائل "تواصل معنا"' : 'Contact Form Inbox'}</span>
          </h4>
          <span className="text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
            {contactSubmissions.length}
          </span>
        </div>

        {contactSubmissions.length === 0 ? (
          <div className="py-8 rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 text-center text-xs text-slate-500 dark:text-sky-100/70">
            {isAr ? 'لا توجد رسائل واردة من صفحة تواصل معنا بعد.' : 'No contact submissions yet.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {contactSubmissions.map((msg) => (
              <div key={msg.id} className="rounded-xl erth-glass-subtle p-4 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#08203a] dark:text-white">
                    {msg.subject} — {msg.name}
                  </span>
                  <span className="font-mono text-slate-500 dark:text-sky-100/60 tabular-nums">
                    {msg.email} · {msg.submittedAt.slice(0, 10)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-sky-100/80">{msg.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 6. Certificates Accreditation Console (إدارة الشهادات واعتمادها)
// ---------------------------------------------------------------------------

interface AdminCertificatesPanelProps {
  language: Language;
  members: ClubMemberRecord[];
  activities: ClubActivity[];
  requests: EnrollmentRequest[];
  certificateApprovals: Record<string, boolean>;
  customCertificates: CustomCertificateRecord[];
  onSetCertificateAccreditation?: (
    certId: string,
    verified: boolean,
    meta?: {
      targetEmail?: string;
      targetRole?: AccountRole;
      activityTitle?: BilingualText;
      snapshot?: CertificateSnapshot;
    }
  ) => void;
  onIssueCustomCertificate?: (
    draft: Omit<CustomCertificateRecord, 'id' | 'certificateNumber' | 'issuedDate'>
  ) => void;
  onPreviewCertificate: (cert: ParticipationCertificate, autoPrint?: boolean) => void;
  showFeedback: (msg: string) => void;
}

interface AdminCertRow extends ParticipationCertificate {
  holderEmail?: string;
  holderUserId?: string;
}

export const AdminCertificatesPanel: React.FC<AdminCertificatesPanelProps> = ({
  language,
  members: _members,
  activities,
  requests,
  certificateApprovals,
  customCertificates,
  onSetCertificateAccreditation,
  onIssueCustomCertificate,
  onPreviewCertificate,
  showFeedback,
}) => {
  const isAr = language === 'ar';
  const [filterKind, setFilterKind] = useState<'all' | 'verified' | 'pending'>('all');
  const [holderName, setHolderName] = useState('');
  const [holderEmail, setHolderEmail] = useState('');
  const [certRole, setCertRole] = useState<AccountRole>('member');
  const [certKind, setCertKind] = useState<'participation' | 'organization'>('participation');
  const [certActivityId, setCertActivityId] = useState(activities[0]?.id || '');

  const allCertificates = useMemo<AdminCertRow[]>(() => {
    const list: AdminCertRow[] = [];

    // Supervisor organization certificates (never render supervisor signature)
    activities.forEach((act, idx) => {
      const id = `cert-org-${act.id}`;
      const isPublished = !act.publicationStatus || act.publicationStatus === 'published';
      const verified = certificateApprovals[id] ?? isPublished;
      list.push({
        id,
        certificateNumber: `ERTH-ORG-${String(2601 + idx)}`,
        holderName: isAr ? act.supervisor.ar : act.supervisor.en,
        holderEmail: act.supervisorEmail,
        role: 'supervisor',
        activityId: act.id,
        activityTitle: act.title,
        activityIconName: act.iconName,
        dateRange: act.dateRange,
        location: act.location,
        issuedDate: act.dateRange.split(' - ')[0] || '2026/12/18',
        kind: 'organization',
        directorName: DEFAULT_CLUB_DIRECTOR_NAME,
        verified,
      });
    });

    // Participant enrollment certificates (unique per activity + recipient, eligible only when approved & attendance confirmed)
    requests
      .filter((r) => !r.requestType || r.requestType === 'enrollment')
      .forEach((req, idx) => {
        const act = activities.find((a) => a.id === req.activityId);
        const recipientKey = (req.email || req.id).trim().toLowerCase();
        const certId = `cert-part-${req.activityId}-${recipientKey}`;
        const isEligible =
          req.status === 'approved' && Boolean(req.attendanceConfirmed || req.checkedInToday);
        const verified = certificateApprovals[certId] ?? isEligible;
        list.push({
          id: certId,
          certificateNumber: `ERTH-PRT-${String(2650 + idx)}`,
          holderUserId: req.userId,
          holderName: isAr ? req.applicantName.ar : req.applicantName.en,
          holderEmail: req.email,
          role: 'member',
          activityId: req.activityId,
          activityTitle: req.activityTitle,
          activityIconName: act?.iconName,
          dateRange: act?.dateRange || req.date,
          location: act?.location || { ar: 'نادي إرث الشبابي', en: 'Erth Youth Club' },
          issuedDate: req.date,
          kind: 'participation',
          directorName: DEFAULT_CLUB_DIRECTOR_NAME,
          supervisorName: act ? (isAr ? act.supervisor.ar : act.supervisor.en) : undefined,
          verified,
        });
      });

    // Custom admin-issued certificates
    customCertificates.forEach((c) => {
      const verified = certificateApprovals[c.id] ?? c.verified;
      list.push({
        ...c,
        directorName: c.directorName || DEFAULT_CLUB_DIRECTOR_NAME,
        supervisorName: c.kind === 'participation' ? c.supervisorName : undefined,
        verified,
      });
    });

    return list;
  }, [activities, requests, customCertificates, certificateApprovals, isAr]);

  const filteredCerts = allCertificates.filter((c) => {
    if (filterKind === 'verified') return c.verified;
    if (filterKind === 'pending') return !c.verified;
    return true;
  });

  const handleIssueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const act = activities.find((a) => a.id === certActivityId);
    if (!holderName.trim() || !act) return;
    onIssueCustomCertificate?.({
      holderName: holderName.trim(),
      holderEmail: holderEmail.trim() || undefined,
      role: certRole,
      activityId: act.id,
      activityTitle: act.title,
      activityIconName: act.iconName,
      dateRange: act.dateRange,
      location: act.location,
      kind: certKind,
      directorName: DEFAULT_CLUB_DIRECTOR_NAME,
      supervisorName:
        certKind === 'participation' ? (isAr ? act.supervisor.ar : act.supervisor.en) : undefined,
      verified: true,
    });
    showFeedback(
      isAr
        ? `تم إصدار واعتماد الشهادة لـ ${holderName.trim()}.`
        : `Certificate issued and accredited for ${holderName.trim()}.`
    );
  };

  return (
    <div className="space-y-5">
      {/* Custom Certificate Issuer Card */}
      <div className="rounded-2xl erth-glass p-6 space-y-4">
        <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white flex items-center gap-2">
          <Award className="w-5 h-5 text-[#f97316]" />
          <span>{isAr ? 'إصدار واعتماد شهادة رسمية جديدة' : 'Issue & Accredit New Certificate'}</span>
        </h3>

        <form onSubmit={handleIssueSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
              {isAr ? 'اسم المستفيد *' : 'Recipient Name *'}
            </label>
            <input
              type="text"
              required
              value={holderName}
              onChange={(e) => setHolderName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
              {isAr ? 'البريد (لربطه بالحساب)' : 'Email (Optional)'}
            </label>
            <input
              type="email"
              dir="ltr"
              value={holderEmail}
              onChange={(e) => setHolderEmail(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
              {isAr ? 'النشاط المرتبط *' : 'Activity *'}
            </label>
            <select
              value={certActivityId}
              onChange={(e) => setCertActivityId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-xs text-slate-900 dark:text-white"
            >
              {activities.map((a) => (
                <option key={a.id} value={a.id}>
                  {isAr ? a.title.ar : a.title.en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
              {isAr ? 'نوع الشهادة والصفة' : 'Kind & Role'}
            </label>
            <select
              value={`${certKind}-${certRole}`}
              onChange={(e) => {
                const [k, r] = e.target.value.split('-') as ['participation' | 'organization', AccountRole];
                setCertKind(k);
                setCertRole(r);
              }}
              className="w-full h-10 px-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-xs text-slate-900 dark:text-white"
            >
              <option value="participation-member">{isAr ? 'مشاركة (عضو)' : 'Participation (Member)'}</option>
              <option value="organization-supervisor">{isAr ? 'إشراف وتنظيم (منظّم)' : 'Organization (Organizer)'}</option>
            </select>
          </div>

          <motion.button
            type="submit"
            whileTap={tactileTap}
            className="h-10 px-4 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] text-white text-xs font-bold cursor-pointer"
          >
            {isAr ? 'إصدار واعتماد' : 'Issue Certificate'}
          </motion.button>
        </form>
      </div>

      {/* Certificates Accreditation Registry */}
      <div className="rounded-2xl erth-glass p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-display font-bold text-base text-[#08203a] dark:text-white">
              {isAr ? 'سجل الشهادات واعتمادها الرسمي' : 'Certificate Accreditation Registry'}
            </h4>
            <span className="text-xs text-slate-500 dark:text-sky-100/70 tabular-nums">
              {isAr
                ? `المعتمدة: ${allCertificates.filter((c) => c.verified).length} من ${allCertificates.length}`
                : `Verified: ${allCertificates.filter((c) => c.verified).length} / ${allCertificates.length}`}
            </span>
          </div>

          <div className="flex gap-1.5">
            {(
              [
                { id: 'all' as const, ar: 'الكل', en: 'All' },
                { id: 'verified' as const, ar: 'معتمدة', en: 'Verified' },
                { id: 'pending' as const, ar: 'بانتظار الاعتماد', en: 'Pending' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterKind(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  filterKind === f.id
                    ? 'bg-[#f97316] text-white'
                    : 'border border-sky-900/15 dark:border-sky-300/25 text-slate-600 dark:text-sky-100/80'
                }`}
              >
                {isAr ? f.ar : f.en}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredCerts.map((cert) => {
            const baseKey = cert.id;
            return (
              <div key={cert.id} className="rounded-xl erth-glass-subtle p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#0284c7] dark:text-[#38bdf8]">
                      {cert.kind === 'organization'
                        ? isAr
                          ? 'شهادة إشراف وتنظيم'
                          : 'Organization Certificate'
                        : isAr
                          ? 'شهادة مشاركة'
                          : 'Participation Certificate'}
                    </div>
                    <div className="font-bold text-sm text-[#08203a] dark:text-white truncate">
                      {cert.holderName} — {isAr ? cert.activityTitle.ar : cert.activityTitle.en}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-sky-100/65 tabular-nums">
                      {cert.certificateNumber} · {cert.issuedDate}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${
                      cert.verified
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {cert.verified
                      ? isAr
                        ? 'معتمدة'
                        : 'Verified'
                      : isAr
                        ? 'بانتظار الاعتماد'
                        : 'Pending'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-sky-900/10 dark:border-sky-300/15">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !cert.verified;
                      const snapshot: CertificateSnapshot | undefined = next
                        ? {
                            id: cert.id,
                            certificateNumber: cert.certificateNumber,
                            holderUserId: cert.holderUserId,
                            holderEmail: cert.holderEmail || '',
                            holderName: cert.holderName,
                            role: cert.role,
                            activityId: cert.activityId || '',
                            activityTitle: cert.activityTitle,
                            activityIconName: cert.activityIconName,
                            dateRange: cert.dateRange,
                            location: cert.location,
                            issuedDate: cert.issuedDate,
                            kind: cert.kind,
                            directorName: cert.directorName || DEFAULT_CLUB_DIRECTOR_NAME,
                            supervisorName:
                              cert.kind === 'participation' ? cert.supervisorName : undefined,
                            verified: true,
                          }
                        : undefined;
                      onSetCertificateAccreditation?.(baseKey, next, {
                        targetEmail: cert.holderEmail,
                        targetRole: cert.role,
                        activityTitle: cert.activityTitle,
                        snapshot,
                      });
                      showFeedback(
                        next
                          ? isAr
                            ? 'تم اعتماد الشهادة وإشعار صاحبها.'
                            : 'Certificate accredited.'
                          : isAr
                            ? 'تم تعليق اعتماد الشهادة مؤقتاً.'
                            : 'Accreditation revoked.'
                      );
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                      cert.verified
                        ? 'border border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/15'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>
                      {cert.verified
                        ? isAr
                          ? 'تعليق الاعتماد'
                          : 'Revoke'
                        : isAr
                          ? 'اعتماد الشهادة'
                          : 'Accredit'}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPreviewCertificate(cert, false)}
                      className="px-2.5 py-1.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#38bdf8]" />
                      <span>{isAr ? 'معاينة' : 'Preview'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        downloadCertificatePng(cert, isAr);
                        showFeedback(isAr ? 'تم تحميل الشهادة.' : 'PNG downloaded.');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#f97316] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>PNG</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onPreviewCertificate(cert, true)}
                      className="px-2.5 py-1.5 rounded-lg border border-[#38bdf8]/40 text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 7. Announcements & Instant Notifications Manager (إدارة الإعلانات والإشعارات)
// ---------------------------------------------------------------------------

interface AdminAnnouncementsNotificationsPanelProps {
  language: Language;
  news: NewsArticle[];
  notifications: ClubNotification[];
  members: ClubMemberRecord[];
  onOpenPublishNews: () => void;
  onUpdateNews?: (newsId: string, updates: Partial<NewsArticle>) => void;
  onDeleteNews?: (newsId: string) => void;
  onSendAdminNotification?: (payload: {
    targetRole: 'member' | 'supervisor' | 'all';
    targetEmail?: string;
    category: NotificationCategory;
    title: BilingualText;
    message: BilingualText;
  }) => void;
  showFeedback: (msg: string) => void;
}

export const AdminAnnouncementsNotificationsPanel: React.FC<
  AdminAnnouncementsNotificationsPanelProps
> = ({
  language,
  news,
  notifications,
  members,
  onOpenPublishNews,
  onUpdateNews,
  onDeleteNews,
  onSendAdminNotification,
  showFeedback,
}) => {
  const isAr = language === 'ar';
  const [targetRole, setTargetRole] = useState<'all' | 'member' | 'supervisor'>('all');
  const [targetEmail, setTargetEmail] = useState('');
  const [notifCategory, setNotifCategory] = useState<NotificationCategory>('club_announcement');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [editNewsTitle, setEditNewsTitle] = useState('');
  const [editNewsSummary, setEditNewsSummary] = useState('');

  const handleSendNotif = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifMessage.trim()) return;
    onSendAdminNotification?.({
      targetRole,
      targetEmail: targetEmail.trim() || undefined,
      category: notifCategory,
      title: { ar: notifTitle.trim(), en: notifTitle.trim() },
      message: { ar: notifMessage.trim(), en: notifMessage.trim() },
    });
    setNotifTitle('');
    setNotifMessage('');
    setTargetEmail('');
    showFeedback(
      isAr
        ? 'تم إرسال الإشعار الفوري بنجاح إلى الحسابات المستهدفة.'
        : 'Instant notification dispatched to target accounts.'
    );
  };

  return (
    <div className="space-y-5">
      {/* Targeted / Broadcast Notification Composer */}
      <div className="rounded-2xl erth-glass p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-900/10 dark:border-sky-300/18 pb-3">
          <div>
            <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#f97316]" />
              <span>{isAr ? 'إرسال إشعار فوري للأعضاء والمنظّمين' : 'Send Instant Notification'}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-sky-100/70">
              {isAr
                ? 'إرسال تنبيهات، إعلانات رسمية، أو دعوات مشاركة وتجديد عضوية لجميع المستخدمين أو لحساب محدد.'
                : 'Broadcast club alerts, invitations, or targeted direct messages to members and organizers.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSendNotif} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                {isAr ? 'الفئة المستهدفة' : 'Target Audience'}
              </label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value as 'all' | 'member' | 'supervisor')}
                className="w-full h-10 px-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-xs text-slate-900 dark:text-white"
              >
                <option value="all">{isAr ? 'الجميع (الأعضاء والمنظّمون)' : 'Everyone (All Roles)'}</option>
                <option value="member">{isAr ? 'الأعضاء فقط' : 'Members Only'}</option>
                <option value="supervisor">{isAr ? 'منظّمو الأنشطة فقط' : 'Organizers Only'}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                {isAr ? 'نوع الإشعار' : 'Category'}
              </label>
              <select
                value={notifCategory}
                onChange={(e) => setNotifCategory(e.target.value as NotificationCategory)}
                className="w-full h-10 px-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-xs text-slate-900 dark:text-white"
              >
                <option value="club_announcement">{isAr ? 'إعلان جديد من النادي' : 'Club Announcement'}</option>
                <option value="admin_message">{isAr ? 'رسالة من إدارة النادي' : 'Administration Message'}</option>
                <option value="activity_invitation">{isAr ? 'دعوة للمشاركة في نشاط' : 'Activity Invitation'}</option>
                <option value="management_invitation">{isAr ? 'دعوة لإدارة الأنشطة' : 'Management Invitation'}</option>
                <option value="membership_renewal">{isAr ? 'تنبيه تجديد العضوية' : 'Membership Renewal'}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                {isAr ? 'حساب محدد (اختياري)' : 'Specific Email (Optional)'}
              </label>
              <select
                value={targetEmail}
                onChange={(e) => setTargetEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-xs text-slate-900 dark:text-white"
              >
                <option value="">{isAr ? 'جميع الحسابات في الفئة' : 'All accounts in role'}</option>
                {members.map((m) => (
                  <option key={m.id} value={m.email}>
                    {isAr ? m.name.ar : m.name.en} ({m.email})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <input
            type="text"
            required
            value={notifTitle}
            onChange={(e) => setNotifTitle(e.target.value)}
            placeholder={isAr ? 'عنوان الإشعار *' : 'Notification title *'}
            className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
          />

          <textarea
            rows={2}
            required
            value={notifMessage}
            onChange={(e) => setNotifMessage(e.target.value)}
            placeholder={isAr ? 'نص الإشعار أو التنبيه *' : 'Notification body *'}
            className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
          />

          <div className="flex justify-end">
            <motion.button
              type="submit"
              whileTap={tactileTap}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isAr ? 'إرسال الإشعار الآن' : 'Dispatch Notification'}</span>
            </motion.button>
          </div>
        </form>
      </div>

      {/* Club News & Announcements CRUD */}
      <div className="rounded-2xl erth-glass p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h4 className="font-display font-bold text-base text-[#08203a] dark:text-white flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#38bdf8]" />
            <span>{isAr ? 'إدارة الإعلانات والأخبار المنشورة' : 'Published News & Announcements'}</span>
          </h4>
          <button
            type="button"
            onClick={onOpenPublishNews}
            className="px-4 py-2 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'نشر خبر جديد' : 'Publish News'}</span>
          </button>
        </div>

        <div className="space-y-3">
          {news.map((item) => {
            const isEditing = editingNewsId === item.id;
            return (
              <div key={item.id} className="rounded-xl erth-glass-subtle p-4 space-y-3">
                {isEditing ? (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      value={editNewsTitle}
                      onChange={(e) => setEditNewsTitle(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#021327]/70 text-sm text-slate-900 dark:text-white"
                    />
                    <textarea
                      rows={2}
                      value={editNewsSummary}
                      onChange={(e) => setEditNewsSummary(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#021327]/70 text-xs text-slate-900 dark:text-white"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingNewsId(null)}
                        className="px-3 py-1.5 rounded-lg border border-sky-900/15 text-xs font-semibold cursor-pointer"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateNews?.(item.id, {
                            title: { ar: editNewsTitle.trim(), en: editNewsTitle.trim() },
                            summary: { ar: editNewsSummary.trim(), en: editNewsSummary.trim() },
                          });
                          setEditingNewsId(null);
                          showFeedback(isAr ? 'تم تحديث الإعلان.' : 'Announcement updated.');
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        {isAr ? 'حفظ' : 'Save'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <SafeImage
                        src={item.image}
                        alt={isAr ? item.title.ar : item.title.en}
                        className="w-16 h-12 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[#08203a] dark:text-white truncate">
                          {isAr ? item.title.ar : item.title.en}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-sky-100/65 tabular-nums">
                          {isAr ? item.categoryLabel.ar : item.categoryLabel.en} ·{' '}
                          {isAr ? item.date.ar : item.date.en}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNewsId(item.id);
                          setEditNewsTitle(isAr ? item.title.ar : item.title.en);
                          setEditNewsSummary(isAr ? item.summary.ar : item.summary.en);
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-[#38bdf8]/40 text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تعديل' : 'Edit'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteNews?.(item.id);
                          showFeedback(isAr ? 'تم حذف الخبر.' : 'News deleted.');
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-red-500/35 text-xs font-bold text-red-600 dark:text-red-300 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'حذف' : 'Delete'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t border-sky-900/10 dark:border-sky-300/15 text-xs text-slate-500 dark:text-sky-100/70 tabular-nums">
          {isAr
            ? `إجمالي الإشعارات النشطة في المنصة: ${notifications.length} إشعار`
            : `Total active platform notifications: ${notifications.length}`}
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 8. Roles & Permissions Matrix (إدارة الأدوار والصلاحيات)
// ---------------------------------------------------------------------------

interface AdminPermissionsPanelProps {
  language: Language;
  rolePermissions: RolePermissionsMatrix;
  members: ClubMemberRecord[];
  onUpdateRolePermissions?: (next: RolePermissionsMatrix) => void;
  onUpdateMember?: (
    memberId: string,
    updates: Partial<Pick<ClubMemberRecord, 'role' | 'status' | 'committee'>>
  ) => void;
  showFeedback: (msg: string) => void;
}

export const AdminPermissionsPanel: React.FC<AdminPermissionsPanelProps> = ({
  language,
  rolePermissions,
  members,
  onUpdateRolePermissions,
  onUpdateMember,
  showFeedback,
}) => {
  const isAr = language === 'ar';

  const togglePerm = (
    role: keyof RolePermissionsMatrix,
    key: string,
    nextVal: boolean
  ) => {
    const updated: RolePermissionsMatrix = {
      ...rolePermissions,
      [role]: {
        ...rolePermissions[role],
        [key]: nextVal,
      },
    };
    onUpdateRolePermissions?.(updated);
    showFeedback(isAr ? 'تم تحديث مصفوفة الصلاحيات بنجاح.' : 'Permissions updated.');
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl erth-glass p-6 space-y-5">
        <div className="border-b border-sky-900/10 dark:border-sky-300/18 pb-4">
          <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#f97316]" />
            <span>{isAr ? 'مصفوفة الأدوار والصلاحيات' : 'Role Permissions Matrix'}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-sky-100/70 mt-0.5">
            {isAr
              ? 'ضبط صلاحيات حساب العضو ومنظّم النشاط ومدير الموقع وسياسات اعتماد التعديل والحذف.'
              : 'Configure Member, Organizer, and Site Manager permissions and approval policies.'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Member Permissions */}
          <div className="rounded-xl erth-glass-subtle p-4 space-y-3">
            <div className="font-display font-bold text-sm text-[#0284c7] dark:text-[#38bdf8]">
              {isAr ? 'صلاحيات العضو' : 'Member Permissions'}
            </div>
            {(
              [
                { key: 'canEnrollActivities', ar: 'التسجيل في الأنشطة', en: 'Enroll in activities' },
                { key: 'canProposeActivities', ar: 'اقتراح تنظيم نشاط', en: 'Propose activities' },
                { key: 'canApplyOrganizer', ar: 'التقديم كمنظّم نشاط', en: 'Apply as organizer' },
                { key: 'canDownloadCertificates', ar: 'تحميل وطباعة الشهادات', en: 'Download certificates' },
              ] as const
            ).map((item) => (
              <label key={item.key} className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                <span className="text-slate-700 dark:text-sky-100/85 font-medium">
                  {isAr ? item.ar : item.en}
                </span>
                <input
                  type="checkbox"
                  checked={rolePermissions.member[item.key]}
                  onChange={(e) => togglePerm('member', item.key, e.target.checked)}
                  className="w-4 h-4 accent-[#f97316] cursor-pointer"
                />
              </label>
            ))}
          </div>

          {/* Organizer Permissions */}
          <div className="rounded-xl erth-glass-subtle p-4 space-y-3">
            <div className="font-display font-bold text-sm text-[#f97316] dark:text-[#fb923c]">
              {isAr ? 'صلاحيات منظّم النشاط' : 'Organizer Permissions'}
            </div>
            {(
              [
                { key: 'canCreateDrafts', ar: 'إنشاء مسودات أنشطة', en: 'Create activity drafts' },
                { key: 'canSubmitNewActivities', ar: 'إرسال أنشطة للموافقة', en: 'Submit new activities' },
                { key: 'canManageParticipants', ar: 'إدارة المشاركين وقوائم الانتظار', en: 'Manage participants & waitlist' },
                { key: 'canSendParticipantMessages', ar: 'مراسلة وتذكير المشاركين', en: 'Message participants' },
                { key: 'canSubmitActivityReports', ar: 'إعداد تقارير الأنشطة الختامية', en: 'Submit closing reports' },
                { key: 'requireApprovalForEditsAndDeletes', ar: 'اشتراط موافقة المدير للتعديل/الحذف', en: 'Require approval for edits/deletes' },
              ] as const
            ).map((item) => (
              <label key={item.key} className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                <span className="text-slate-700 dark:text-sky-100/85 font-medium">
                  {isAr ? item.ar : item.en}
                </span>
                <input
                  type="checkbox"
                  checked={rolePermissions.supervisor[item.key]}
                  onChange={(e) => togglePerm('supervisor', item.key, e.target.checked)}
                  className="w-4 h-4 accent-[#f97316] cursor-pointer"
                />
              </label>
            ))}
          </div>

          {/* Admin Permissions */}
          <div className="rounded-xl erth-glass-subtle p-4 space-y-3">
            <div className="font-display font-bold text-sm text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              <span>{isAr ? 'صلاحيات مدير الموقع' : 'Site Manager Permissions'}</span>
            </div>
            {(
              [
                { key: 'canApproveActivitiesAndEdits', ar: 'اعتماد الأنشطة والتعديلات والحذف', en: 'Approve activities & changes' },
                { key: 'canManageMembersAndRoles', ar: 'إدارة الأعضاء وتعيين المنظّمين', en: 'Manage members & roles' },
                { key: 'canEditSiteContent', ar: 'تعديل محتوى الموقع والصفحات', en: 'Edit site content' },
                { key: 'canAccreditCertificates', ar: 'اعتماد وإصدار الشهادات', en: 'Accredit certificates' },
              ] as const
            ).map((item) => (
              <label key={item.key} className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                <span className="text-slate-700 dark:text-sky-100/85 font-medium">
                  {isAr ? item.ar : item.en}
                </span>
                <input
                  type="checkbox"
                  checked={rolePermissions.admin[item.key]}
                  onChange={(e) => togglePerm('admin', item.key, e.target.checked)}
                  className="w-4 h-4 accent-emerald-600 cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Role Assignment */}
      <div className="rounded-2xl erth-glass p-6 space-y-4">
        <h4 className="font-display font-bold text-base text-[#08203a] dark:text-white">
          {isAr ? 'توزيع الأدوار على الحسابات المسجلة' : 'Account Role Assignment'}
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {members.map((m) => (
            <div key={m.id} className="rounded-xl erth-glass-subtle p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-bold text-xs text-[#08203a] dark:text-white truncate">
                  {isAr ? m.name.ar : m.name.en}
                </div>
                <div className="text-[11px] font-mono text-slate-500 dark:text-sky-100/65 truncate">
                  {m.email}
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 shrink-0">
                <select
                  value={m.role}
                  disabled
                  aria-label={isAr ? 'تحديد الدور (قريباً)' : 'Select role (coming soon)'}
                  title={isAr ? 'قريباً' : 'Coming soon'}
                  className="h-8 px-2.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/60 dark:bg-[#041d38]/60 text-xs font-bold text-[#f97316]/60 dark:text-[#fb923c]/60 opacity-65 cursor-not-allowed"
                >
                  <option value="member">{isAr ? 'عضو' : 'Member'}</option>
                  <option value="supervisor">{isAr ? 'منظّم نشاط' : 'Organizer'}</option>
                  <option value="admin">{isAr ? 'مدير الموقع' : 'Site Admin'}</option>
                </select>
                <span className="px-1.5 py-0.5 rounded bg-slate-500/15 text-slate-600 dark:text-sky-200/70 text-[10px] font-bold whitespace-nowrap">
                  {isAr ? 'قريباً' : 'Soon'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
