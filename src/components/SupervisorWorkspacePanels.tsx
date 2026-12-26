import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Download,
  Edit3,
  FileCheck2,
  FileText,
  GraduationCap,
  Hourglass,
  Image as ImageIcon,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  Printer,
  Search,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { IMAGES } from '../data/clubData';
import {
  ActivityReport,
  BilingualText,
  ClubActivity,
  EnrollmentRequest,
  Language,
  NewsArticle,
  ParticipantMessage,
  RequestStatus,
} from '../types';
import { AvatarIllustration } from './ErthLogo';
import { SafeImage } from './SafeImage';
import { NoticeBanner, tactileTap } from './MotionPrimitives';
import { OdometerCounter, SpotlightSurface, TideProgressBar } from './UiMoments';

interface SupervisorOverviewPanelProps {
  language: Language;
  supervisedActivities: ClubActivity[];
  supervisorEnrollmentRequests: EnrollmentRequest[];
  supervisorChangeRequests: EnrollmentRequest[];
  activityReports: ActivityReport[];
  news: NewsArticle[];
  onOpenAddActivity: () => void;
  onNavigateTab: (tab: string) => void;
}

export const SupervisorOverviewPanel: React.FC<SupervisorOverviewPanelProps> = ({
  language,
  supervisedActivities,
  supervisorEnrollmentRequests,
  supervisorChangeRequests,
  activityReports,
  news,
  onOpenAddActivity,
  onNavigateTab,
}) => {
  const isAr = language === 'ar';

  const publishedActivities = supervisedActivities.filter(
    (a) => !a.publicationStatus || a.publicationStatus === 'published'
  );
  const draftActivities = supervisedActivities.filter(
    (a) => a.publicationStatus === 'draft' || a.publicationStatus === 'rejected'
  );
  const pendingApprovalActivities = supervisedActivities.filter(
    (a) => a.publicationStatus === 'pending_approval'
  );
  const pendingChangeCount = supervisorChangeRequests.filter((r) => r.status === 'pending').length;
  const awaitingManagerCount = pendingApprovalActivities.length + pendingChangeCount;

  const pendingEnrollmentCount = supervisorEnrollmentRequests.filter(
    (r) => r.status === 'pending'
  ).length;
  const waitlistedCount = supervisorEnrollmentRequests.filter(
    (r) => r.status === 'waitlisted'
  ).length;

  const totalParticipants = publishedActivities.reduce((sum, a) => sum + a.participantsCount, 0);
  const totalCapacity = publishedActivities.reduce((sum, a) => sum + a.capacity, 0);
  const availableSeats = Math.max(0, totalCapacity - totalParticipants);

  const supervisedIds = new Set(supervisedActivities.map((a) => a.id));
  const myReports = activityReports.filter((r) => supervisedIds.has(r.activityId));

  return (
    <div className="space-y-5">
      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <SpotlightSurface
          asButton
          onClick={() => onNavigateTab('activities')}
          spotlightColor="rgba(16, 185, 129, 0.14)"
          className="rounded-xl erth-glass p-4 flex items-center justify-between text-start cursor-pointer"
        >
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-medium text-slate-600 dark:text-sky-100/75 block">
                {isAr ? 'الأنشطة المنشورة' : 'Published Activities'}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-sky-100/60 tabular-nums">
                {isAr ? `${draftActivities.length} مسودة` : `${draftActivities.length} drafts`}
              </span>
            </div>
          </div>
          <span className="relative z-10 font-display font-extrabold text-2xl text-[#08203a] dark:text-white tabular-nums">
            <OdometerCounter value={publishedActivities.length} />
          </span>
        </SpotlightSurface>

        <SpotlightSurface
          asButton
          onClick={() => onNavigateTab('activities')}
          spotlightColor="rgba(245, 158, 11, 0.14)"
          className="rounded-xl erth-glass p-4 flex items-center justify-between text-start cursor-pointer"
        >
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-300 flex items-center justify-center">
              <Hourglass className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-medium text-slate-600 dark:text-sky-100/75 block">
                {isAr ? 'بانتظار موافقة المدير' : 'Awaiting Approval'}
              </span>
              <span className="text-[11px] text-amber-600 dark:text-amber-300 font-semibold tabular-nums">
                {isAr
                  ? `${pendingApprovalActivities.length} جديد · ${pendingChangeCount} تعديل/حذف`
                  : `${pendingApprovalActivities.length} new · ${pendingChangeCount} edits`}
              </span>
            </div>
          </div>
          <span className="relative z-10 font-display font-extrabold text-2xl text-[#08203a] dark:text-white tabular-nums">
            <OdometerCounter value={awaitingManagerCount} />
          </span>
        </SpotlightSurface>

        <SpotlightSurface
          asButton
          onClick={() => onNavigateTab('participants')}
          spotlightColor="rgba(56, 189, 248, 0.14)"
          className="rounded-xl erth-glass p-4 flex items-center justify-between text-start cursor-pointer"
        >
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-sky-500/15 border border-sky-400/30 text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-medium text-slate-600 dark:text-sky-100/75 block">
                {isAr ? 'المشاركون المسجلون' : 'Enrolled Participants'}
              </span>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-300 font-semibold tabular-nums">
                {isAr ? `${availableSeats} مقعد متاح` : `${availableSeats} seats left`}
              </span>
            </div>
          </div>
          <span className="relative z-10 font-display font-extrabold text-2xl text-[#08203a] dark:text-white tabular-nums">
            <OdometerCounter value={totalParticipants} />
          </span>
        </SpotlightSurface>

        <SpotlightSurface
          asButton
          onClick={() => onNavigateTab('requests')}
          spotlightColor="rgba(249, 115, 22, 0.14)"
          className="rounded-xl erth-glass p-4 flex items-center justify-between text-start cursor-pointer"
        >
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-orange-500/15 border border-orange-500/30 text-[#f97316] dark:text-[#fb923c] flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-medium text-slate-600 dark:text-sky-100/75 block">
                {isAr ? 'طلبات التسجيل' : 'Enrollment Queue'}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-sky-100/60 tabular-nums">
                {isAr ? `${waitlistedCount} قائمة انتظار` : `${waitlistedCount} waitlisted`}
              </span>
            </div>
          </div>
          <span className="relative z-10 font-display font-extrabold text-2xl text-[#08203a] dark:text-white tabular-nums">
            <OdometerCounter value={pendingEnrollmentCount} />
          </span>
        </SpotlightSurface>
      </div>

      {/* Action Bar + Supervised Activities & Reports Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Supervised Activities Capacity Snapshot */}
        <div className="lg:col-span-7 rounded-2xl erth-glass p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white">
                {isAr ? 'متابعة الأنشطة والمقاعد' : 'Supervised Activities & Capacity'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-sky-100/70">
                {isAr
                  ? 'نظرة سريعة على نسب التسجيل والمقاعد المتوفرة وحالة الاعتماد'
                  : 'Real-time enrollment fill, remaining seats, and approval states'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                whileTap={tactileTap}
                onClick={onOpenAddActivity}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'نشاط جديد' : 'New Activity'}</span>
              </motion.button>
              <button
                type="button"
                onClick={() => onNavigateTab('activities')}
                className="text-xs font-semibold text-[#0284c7] dark:text-[#38bdf8] hover:underline cursor-pointer"
              >
                {isAr ? 'إدارة الكل' : 'Manage All'}
              </button>
            </div>
          </div>

          {supervisedActivities.length === 0 ? (
            <div className="py-10 rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 text-center text-xs text-slate-500 dark:text-sky-100/75">
              {isAr
                ? 'لا توجد أنشطة تحت إشرافك حالياً. أضف نشاطاً جديداً أو مسودة للبدء.'
                : 'No supervised activities yet. Create a new activity or draft to get started.'}
            </div>
          ) : (
            <div className="space-y-3">
              {supervisedActivities.slice(0, 4).map((act) => {
                const pubStatus = act.publicationStatus || 'published';
                const remaining = Math.max(0, act.capacity - act.participantsCount);
                return (
                  <div
                    key={act.id}
                    className="rounded-xl erth-glass-subtle p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-sm text-[#08203a] dark:text-white truncate">
                          {isAr ? act.title.ar : act.title.en}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                            pubStatus === 'published'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                              : pubStatus === 'pending_approval'
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                : pubStatus === 'rejected'
                                  ? 'bg-red-500/15 text-red-600 dark:text-red-300 border-red-500/30'
                                  : 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30'
                          }`}
                        >
                          {pubStatus === 'published'
                            ? isAr
                              ? 'منشور'
                              : 'Published'
                            : pubStatus === 'pending_approval'
                              ? isAr
                                ? 'بانتظار الموافقة'
                                : 'Pending Approval'
                              : pubStatus === 'rejected'
                                ? isAr
                                  ? 'مرفوض'
                                  : 'Declined'
                                : isAr
                                  ? 'مسودة'
                                  : 'Draft'}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
                        {act.participantsCount}/{act.capacity} ·{' '}
                        {isAr ? `متبقي ${remaining}` : `${remaining} left`}
                      </span>
                    </div>
                    <TideProgressBar
                      value={act.participantsCount}
                      max={Math.max(act.capacity, 1)}
                      heightClass="h-1.5"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Reports & Announcements Column */}
        <div className="lg:col-span-5 space-y-5">
          {/* Closing Activity Reports Widget */}
          <div className="rounded-2xl erth-glass p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[#f97316]" />
                <span>{isAr ? 'تقارير الأنشطة الختامية' : 'Closing Activity Reports'}</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('reports')}
                className="text-xs font-semibold text-[#0284c7] dark:text-[#38bdf8] hover:underline cursor-pointer"
              >
                {isAr ? 'فتح النموذج' : 'Open Form'}
              </button>
            </div>

            {myReports.length === 0 ? (
              <div className="rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 p-5 text-center space-y-2.5">
                <p className="text-xs text-slate-500 dark:text-sky-100/75">
                  {isAr
                    ? 'سجّل الحضور الفعلي، الصور، الملخص والنتائج بعد إتمام النشاط.'
                    : 'Submit actual attendance, photos, summary, and outcomes after completing an activity.'}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('reports')}
                  className="px-4 py-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-bold cursor-pointer"
                >
                  {isAr ? 'إعداد تقرير ختامي' : 'Create Activity Report'}
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {myReports.slice(0, 2).map((rep) => (
                  <div key={rep.id} className="rounded-xl erth-glass-subtle p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-[#08203a] dark:text-white truncate">
                        {isAr ? rep.activityTitle.ar : rep.activityTitle.en}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-sky-100/65 tabular-nums">
                        {rep.reportDate}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-sky-100/75 line-clamp-1">
                      {rep.summary}
                    </p>
                    <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-300 tabular-nums">
                      {isAr
                        ? `الحضور الفعلي: ${rep.actualAttendanceCount} من ${rep.registeredCount} · ${rep.photos.length} صور`
                        : `Actual attendance: ${rep.actualAttendanceCount}/${rep.registeredCount} · ${rep.photos.length} photos`}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Latest Club Announcements */}
          <div className="rounded-2xl erth-glass p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white">
                {isAr ? 'أحدث إعلانات النادي' : 'Recent Club Announcements'}
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('news')}
                className="text-xs font-semibold text-[#0284c7] dark:text-[#38bdf8] hover:underline cursor-pointer"
              >
                {isAr ? 'عرض الكل' : 'View All'}
              </button>
            </div>
            <div className="space-y-2.5">
              {news.slice(0, 2).map((item) => (
                <div key={item.id} className="flex items-center gap-3 p-2.5 rounded-xl erth-glass-subtle">
                  <SafeImage
                    src={item.image}
                    alt={isAr ? item.title.ar : item.title.en}
                    className="w-12 h-10 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#08203a] dark:text-white line-clamp-1">
                      {isAr ? item.title.ar : item.title.en}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-sky-100/60 tabular-nums">
                      {isAr ? item.date.ar : item.date.en}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface SupervisorActivitiesPanelProps {
  language: Language;
  supervisedActivities: ClubActivity[];
  pendingEditByActivityId: Map<string, EnrollmentRequest>;
  pendingDeleteByActivityId: Map<string, EnrollmentRequest>;
  onOpenAddActivity: (defaultStatus?: 'draft' | 'pending_approval') => void;
  onOpenEditActivity: (act: ClubActivity) => void;
  onRequestDeleteActivity: (act: ClubActivity) => void;
  onDirectDeleteDraft: (act: ClubActivity) => void;
  onSubmitDraftForApproval?: (
    activityId: string
  ) => void | Promise<void | { ok: boolean; errorAr?: string; errorEn?: string }>;
}

export const SupervisorActivitiesPanel: React.FC<SupervisorActivitiesPanelProps> = ({
  language,
  supervisedActivities,
  pendingEditByActivityId,
  pendingDeleteByActivityId,
  onOpenAddActivity,
  onOpenEditActivity,
  onRequestDeleteActivity,
  onDirectDeleteDraft,
  onSubmitDraftForApproval,
}) => {
  const isAr = language === 'ar';
  const [sectionFilter, setSectionFilter] = useState<'all' | 'published' | 'drafts' | 'awaiting'>('all');
  const [previewDiffActivityId, setPreviewDiffActivityId] = useState<string | null>(null);

  const publishedActivities = useMemo(
    () =>
      supervisedActivities.filter(
        (a) => !a.publicationStatus || a.publicationStatus === 'published'
      ),
    [supervisedActivities]
  );

  const draftActivities = useMemo(
    () =>
      supervisedActivities.filter(
        (a) => a.publicationStatus === 'draft' || a.publicationStatus === 'rejected'
      ),
    [supervisedActivities]
  );

  const awaitingActivities = useMemo(
    () =>
      supervisedActivities.filter(
        (a) =>
          a.publicationStatus === 'pending_approval' ||
          pendingEditByActivityId.has(a.id) ||
          pendingDeleteByActivityId.has(a.id)
      ),
    [supervisedActivities, pendingEditByActivityId, pendingDeleteByActivityId]
  );

  const renderActivityCard = (act: ClubActivity, mode: 'published' | 'draft' | 'awaiting') => {
    const pubStatus = act.publicationStatus || 'published';
    const pendingEdit = pendingEditByActivityId.get(act.id);
    const pendingDelete = pendingDeleteByActivityId.get(act.id);
    const remainingSeats = Math.max(0, act.capacity - act.participantsCount);
    const isDraftOrRejected = pubStatus === 'draft' || pubStatus === 'rejected';
    const showDiff = previewDiffActivityId === act.id && pendingEdit?.proposedChanges;

    return (
      <SpotlightSurface
        key={`${mode}-${act.id}`}
        spotlightColor="rgba(249, 115, 22, 0.12)"
        className="rounded-xl erth-glass-subtle p-4 flex flex-col justify-between gap-3"
      >
        <div className="relative z-10 flex items-start gap-3.5">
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
                  pubStatus === 'published'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                    : pubStatus === 'pending_approval'
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                      : pubStatus === 'rejected'
                        ? 'bg-red-500/15 text-red-600 dark:text-red-300 border-red-500/30'
                        : pubStatus === 'archived'
                          ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30'
                          : 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30'
                }`}
              >
                {pubStatus === 'published'
                  ? isAr
                    ? 'منشور'
                    : 'Published'
                  : pubStatus === 'pending_approval'
                    ? isAr
                      ? 'بانتظار موافقة المدير'
                      : 'Awaiting Manager Approval'
                    : pubStatus === 'rejected'
                      ? isAr
                        ? 'مرفوض — مسودة'
                        : 'Declined — Draft'
                      : pubStatus === 'archived'
                        ? isAr
                          ? 'مؤرشف'
                          : 'Archived'
                        : isAr
                          ? 'مسودة'
                          : 'Draft'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-sky-100/70">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#38bdf8]" />
                <span className="truncate max-w-[160px]">
                  {isAr ? act.location.ar : act.location.en}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3 h-3 text-[#fb923c]" />
                {isAr ? act.schedule.ar : act.schedule.en}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-sky-100/65 tabular-nums pt-0.5">
              <span>{act.dateRange}</span>
              <span className="font-semibold text-[#0284c7] dark:text-[#38bdf8]">
                {act.participantsCount}/{act.capacity} ·{' '}
                {isAr ? `متوفر ${remainingSeats}` : `${remainingSeats} left`}
              </span>
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-2.5">
          <TideProgressBar
            value={act.participantsCount}
            max={Math.max(act.capacity, 1)}
            heightClass="h-1.5"
          />

          {pubStatus === 'rejected' && act.rejectionReason && (
            <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-2.5 text-[11px] text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">{isAr ? 'سبب الرفض:' : 'Decline reason:'} </span>
                <span>{isAr ? act.rejectionReason.ar : act.rejectionReason.en}</span>
              </div>
            </div>
          )}

          {(pendingEdit || pendingDelete) && (
            <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-2.5 text-[11px] text-amber-800 dark:text-amber-200 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Clock className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                  {pendingDelete
                    ? isAr
                      ? 'طلب حذف بانتظار موافقة مدير الموقع (النسخة المنشورة باقية كما هي)'
                      : 'Delete request awaiting approval (live version unchanged)'
                    : isAr
                      ? 'طلب تعديل بانتظار موافقة مدير الموقع (النسخة المنشورة لم تتغير)'
                      : 'Edit request awaiting approval (live version unchanged)'}
                </span>
                {pendingEdit?.proposedChanges && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewDiffActivityId(showDiff ? null : act.id)
                    }
                    className="text-[11px] font-bold text-[#0284c7] dark:text-[#38bdf8] hover:underline cursor-pointer shrink-0"
                  >
                    {showDiff
                      ? isAr
                        ? 'إخفاء المقترح'
                        : 'Hide'
                      : isAr
                        ? 'عرض التعديل المقترح'
                        : 'Preview Edit'}
                  </button>
                )}
              </div>

              {showDiff && pendingEdit?.proposedChanges && (
                <div className="pt-1.5 border-t border-amber-500/25 space-y-1 text-[11px]">
                  <div>
                    <span className="font-bold">{isAr ? 'العنوان المقترح:' : 'Proposed title:'}</span>{' '}
                    {isAr ? pendingEdit.proposedChanges.title.ar : pendingEdit.proposedChanges.title.en}
                  </div>
                  <div>
                    <span className="font-bold">{isAr ? 'الموعد والمكان:' : 'Schedule & venue:'}</span>{' '}
                    {isAr ? pendingEdit.proposedChanges.location.ar : pendingEdit.proposedChanges.location.en} ·{' '}
                    {pendingEdit.proposedChanges.dateRange} ({pendingEdit.proposedChanges.capacity}{' '}
                    {isAr ? 'مقعد' : 'seats'})
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            {isDraftOrRejected && onSubmitDraftForApproval && (
              <motion.button
                type="button"
                whileTap={tactileTap}
                onClick={() => onSubmitDraftForApproval(act.id)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isAr ? 'إرسال لموافقة المدير' : 'Submit for Approval'}</span>
              </motion.button>
            )}

            {pubStatus !== 'pending_approval' && (
              <motion.button
                type="button"
                whileTap={tactileTap}
                disabled={pubStatus === 'published' && Boolean(pendingEdit)}
                onClick={() => onOpenEditActivity(act)}
                className="px-3 py-1.5 rounded-lg border border-[#38bdf8]/45 bg-sky-500/10 hover:bg-[#0284c7] hover:text-white disabled:opacity-45 disabled:cursor-not-allowed text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>
                  {isDraftOrRejected
                    ? isAr
                      ? 'تعديل المسودة'
                      : 'Edit Draft'
                    : pendingEdit
                      ? isAr
                        ? 'تعديل قيد المراجعة'
                        : 'Edit Pending'
                      : isAr
                        ? 'طلب تعديل'
                        : 'Request Edit'}
                </span>
              </motion.button>
            )}

            {pubStatus !== 'pending_approval' && (
              <motion.button
                type="button"
                whileTap={tactileTap}
                disabled={pubStatus === 'published' && Boolean(pendingDelete)}
                onClick={() =>
                  isDraftOrRejected ? onDirectDeleteDraft(act) : onRequestDeleteActivity(act)
                }
                className="px-3 py-1.5 rounded-lg border border-red-500/35 bg-red-500/10 hover:bg-red-600 hover:text-white disabled:opacity-45 disabled:cursor-not-allowed text-xs font-bold text-red-600 dark:text-red-300 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {isDraftOrRejected
                    ? isAr
                      ? 'حذف المسودة'
                      : 'Delete Draft'
                    : pendingDelete
                      ? isAr
                        ? 'حذف قيد المراجعة'
                        : 'Delete Pending'
                      : isAr
                        ? 'طلب حذف'
                        : 'Request Delete'}
                </span>
              </motion.button>
            )}
          </div>
        </div>
      </SpotlightSurface>
    );
  };

  return (
    <div className="rounded-2xl erth-glass p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-sky-900/10 dark:border-sky-300/18">
        <div>
          <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
            {isAr ? 'إدارة الأنشطة التي أشرف عليها' : 'Manage Supervised Activities'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-sky-100/70 mt-0.5">
            {isAr
              ? 'فصل الأنشطة المنشورة، المسودات، والطلبات المنتظرة لموافقة المدير — أي تعديل أو حذف لنشاط منشور يبقى قيد الانتظار دون المساس بالنسخة المنشورة.'
              : 'Published activities, drafts, and awaiting-approval items stay clearly separated. Edits or deletes on published activities never alter live data until approved.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenAddActivity('draft')}
            className="px-3.5 py-2 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-white/5 hover:border-[#38bdf8] text-xs font-bold text-[#08203a] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#38bdf8]" />
            <span>{isAr ? 'حفظ كمسودة' : 'New Draft'}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenAddActivity('pending_approval')}
            className="px-4 py-2 rounded-lg bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white shadow-[0_6px_20px_rgba(249,115,22,0.35)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إضافة نشاط للموافقة' : 'Add Activity'}</span>
          </button>
        </div>
      </div>

      {/* 3-State Separation Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all' as const, ar: `الكل (${supervisedActivities.length})`, en: `All (${supervisedActivities.length})` },
            { id: 'published' as const, ar: `الأنشطة المنشورة (${publishedActivities.length})`, en: `Published (${publishedActivities.length})` },
            { id: 'drafts' as const, ar: `المسودات (${draftActivities.length})`, en: `Drafts (${draftActivities.length})` },
            { id: 'awaiting' as const, ar: `تنتظر موافقة المدير (${awaitingActivities.length})`, en: `Awaiting Approval (${awaitingActivities.length})` },
          ] as const
        ).map((tab) => {
          const active = sectionFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSectionFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                active
                  ? 'bg-[#f97316] text-white shadow-sm'
                  : 'border border-sky-900/15 dark:border-sky-300/25 text-slate-600 dark:text-sky-100/80 hover:border-[#f97316]'
              }`}
            >
              {isAr ? tab.ar : tab.en}
            </button>
          );
        })}
      </div>

      {/* Section 1: Awaiting Manager Approval */}
      {(sectionFilter === 'all' || sectionFilter === 'awaiting') && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-display font-bold text-sm text-[#08203a] dark:text-white flex items-center gap-2">
              <Hourglass className="w-4 h-4 text-amber-500" />
              <span>
                {isAr
                  ? 'أنشطة وطلبات تعديل/حذف تنتظر موافقة المدير'
                  : 'Activities & Change Requests Awaiting Manager Approval'}
              </span>
            </h4>
            <span className="text-xs font-bold text-amber-600 dark:text-amber-300 tabular-nums">
              {awaitingActivities.length}
            </span>
          </div>
          {awaitingActivities.length === 0 ? (
            <div className="py-6 rounded-xl border border-dashed border-sky-900/15 dark:border-sky-300/20 text-center text-xs text-slate-500 dark:text-sky-100/65">
              {isAr
                ? 'لا توجد أنشطة أو طلبات تعديل/حذف قيد انتظار موافقة مدير الموقع حالياً.'
                : 'No activities or change requests awaiting manager approval.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {awaitingActivities.map((act) => renderActivityCard(act, 'awaiting'))}
            </div>
          )}
        </section>
      )}

      {/* Section 2: Published Activities */}
      {(sectionFilter === 'all' || sectionFilter === 'published') && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-display font-bold text-sm text-[#08203a] dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>{isAr ? 'الأنشطة المنشورة حالياً' : 'Published Live Activities'}</span>
            </h4>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-300 tabular-nums">
              {publishedActivities.length}
            </span>
          </div>
          {publishedActivities.length === 0 ? (
            <div className="py-6 rounded-xl border border-dashed border-sky-900/15 dark:border-sky-300/20 text-center text-xs text-slate-500 dark:text-sky-100/65">
              {isAr ? 'لا توجد أنشطة منشورة تحت إشرافك بعد.' : 'No published activities under your supervision yet.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {publishedActivities.map((act) => renderActivityCard(act, 'published'))}
            </div>
          )}
        </section>
      )}

      {/* Section 3: Drafts & Declined Submissions */}
      {(sectionFilter === 'all' || sectionFilter === 'drafts') && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-display font-bold text-sm text-[#08203a] dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#38bdf8]" />
              <span>{isAr ? 'المسودات والمقترحات غير المنشورة' : 'Drafts & Unpublished Activities'}</span>
            </h4>
            <span className="text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
              {draftActivities.length}
            </span>
          </div>
          {draftActivities.length === 0 ? (
            <div className="py-6 rounded-xl border border-dashed border-sky-900/15 dark:border-sky-300/20 text-center text-xs text-slate-500 dark:text-sky-100/65">
              {isAr
                ? 'لا توجد مسودات محفوظة حالياً. يمكنك إنشاء مسودة وحفظها قبل إرسالها للاعتماد.'
                : 'No saved drafts yet. Create a draft to prepare an activity before submitting for approval.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {draftActivities.map((act) => renderActivityCard(act, 'draft'))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

interface SupervisorParticipantsPanelProps {
  language: Language;
  supervisedActivities: ClubActivity[];
  supervisorEnrollmentRequests: EnrollmentRequest[];
  filteredSupervisorParticipants: EnrollmentRequest[];
  participantActivityFilter: string;
  setParticipantActivityFilter: (val: string) => void;
  participantStatusFilter: 'all' | RequestStatus;
  setParticipantStatusFilter: (val: 'all' | RequestStatus) => void;
  participantSearch: string;
  setParticipantSearch: (val: string) => void;
  dayCheckInMode: boolean;
  setDayCheckInMode: React.Dispatch<React.SetStateAction<boolean>>;
  supervisorCheckedInCount: number;
  supervisorSentMessages: ParticipantMessage[];
  onExportCsv: () => void;
  onUpdateRequestStatus: (
    id: string,
    status: RequestStatus,
    reason?: string
  ) =>
    | { ok: boolean; errorAr?: string; errorEn?: string }
    | Promise<{ ok: boolean; errorAr?: string; errorEn?: string }>
    | void;
  onRejectParticipant: (req: EnrollmentRequest) => void;
  onToggleAttendanceConfirmed?: (requestId: string) => void;
  onToggleDayCheckIn?: (requestId: string) => void;
  onOpenMessageModal: (
    type: 'message' | 'reminder',
    activityId?: string,
    recipientEmail?: string,
    recipientName?: BilingualText
  ) => void;
  renderStatusBadge: (status: RequestStatus, onMemberSurface?: boolean) => React.ReactNode;
  showFeedback: (msg: string) => void;
}

export const SupervisorParticipantsPanel: React.FC<SupervisorParticipantsPanelProps> = ({
  language,
  supervisedActivities,
  supervisorEnrollmentRequests,
  filteredSupervisorParticipants,
  participantActivityFilter,
  setParticipantActivityFilter,
  participantStatusFilter,
  setParticipantStatusFilter,
  participantSearch,
  setParticipantSearch,
  dayCheckInMode,
  setDayCheckInMode,
  supervisorCheckedInCount,
  supervisorSentMessages,
  onExportCsv,
  onUpdateRequestStatus,
  onRejectParticipant,
  onToggleAttendanceConfirmed,
  onToggleDayCheckIn,
  onOpenMessageModal,
  renderStatusBadge,
  showFeedback,
}) => {
  const isAr = language === 'ar';

  const totalEnrolled = supervisedActivities.reduce((sum, a) => sum + a.participantsCount, 0);
  const totalCapacity = supervisedActivities.reduce((sum, a) => sum + a.capacity, 0);
  const availableSeats = Math.max(0, totalCapacity - totalEnrolled);

  const visibleActivitiesForBreakdown =
    participantActivityFilter === 'all'
      ? supervisedActivities
      : supervisedActivities.filter((a) => a.id === participantActivityFilter);

  return (
    <div className="space-y-5">
      {/* Summary & Organizer Action Toolbar */}
      <div className="rounded-2xl erth-glass p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
              {isAr
                ? 'المشاركون والمقاعد لكل نشاط على حدة'
                : 'Participants & Seats by Activity'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-sky-100/70 mt-0.5">
              {isAr
                ? 'عرض عدد المسجلين، المقاعد المتبقية، قائمة الانتظار، وقائمة المشاركين لكل نشاط بشكل مستقل.'
                : 'View registered counts, remaining seats, waitlist, and participant rosters per individual activity.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
            <span className="px-3 py-1.5 rounded-lg bg-sky-500/15 text-[#0284c7] dark:text-[#38bdf8] border border-sky-400/30">
              {isAr ? `إجمالي المسجلين: ${totalEnrolled}` : `Enrolled: ${totalEnrolled}`}
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              {isAr ? `المقاعد المتبقية: ${availableSeats}` : `Remaining: ${availableSeats}`}
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-orange-500/15 text-[#f97316] dark:text-[#fb923c] border border-orange-500/30">
              {isAr
                ? `الحضور اليوم: ${supervisorCheckedInCount}`
                : `Checked-In: ${supervisorCheckedInCount}`}
            </span>
          </div>
        </div>

        {/* Organizer Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-sky-900/10 dark:border-sky-300/18">
          <motion.button
            type="button"
            whileTap={tactileTap}
            onClick={onExportCsv}
            className="px-3.5 py-2 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-white/10 hover:border-[#38bdf8] text-xs font-bold text-[#08203a] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#38bdf8]" />
            <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={tactileTap}
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-white/10 hover:border-[#38bdf8] text-xs font-bold text-[#08203a] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#38bdf8]" />
            <span>{isAr ? 'طباعة' : 'Print'}</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={tactileTap}
            onClick={() => setDayCheckInMode((prev) => !prev)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              dayCheckInMode
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>{isAr ? 'وضع تسجيل الحضور اليوم' : 'Day Check-In Mode'}</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={tactileTap}
            onClick={() => onOpenMessageModal('message')}
            className="px-3.5 py-2 rounded-xl border border-[#f97316]/40 bg-orange-500/10 hover:bg-[#f97316] hover:text-white text-xs font-bold text-[#f97316] dark:text-[#fb923c] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{isAr ? 'مراسلة المشاركين' : 'Message All'}</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={tactileTap}
            onClick={() => onOpenMessageModal('reminder')}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>{isAr ? 'إرسال تذكير' : 'Send Reminder'}</span>
          </motion.button>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all' as const, ar: 'الكل', en: 'All' },
                { id: 'approved' as const, ar: 'مقبول', en: 'Approved' },
                { id: 'pending' as const, ar: 'قيد المراجعة', en: 'Pending' },
                { id: 'waitlisted' as const, ar: 'قائمة انتظار', en: 'Waitlisted' },
                { id: 'rejected' as const, ar: 'مرفوض', en: 'Rejected' },
              ] as const
            ).map((pill) => {
              const active = participantStatusFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setParticipantStatusFilter(pill.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#f97316] text-white shadow-sm'
                      : 'border border-sky-900/15 dark:border-sky-300/25 text-slate-600 dark:text-sky-100/80 hover:border-[#f97316]'
                  }`}
                >
                  {isAr ? pill.ar : pill.en}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={participantActivityFilter}
              onChange={(e) => setParticipantActivityFilter(e.target.value)}
              aria-label={isAr ? 'تصفية حسب النشاط' : 'Filter by activity'}
              className="h-9 px-3 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:border-[#0284c7]"
            >
              <option value="all">{isAr ? 'جميع الأنشطة' : 'All Activities'}</option>
              {supervisedActivities.map((act) => (
                <option key={act.id} value={act.id}>
                  {isAr ? act.title.ar : act.title.en}
                </option>
              ))}
            </select>

            <div className="relative w-52">
              <Search
                className={`w-3.5 h-3.5 text-slate-400 dark:text-sky-200/60 absolute top-2.5 ${
                  isAr ? 'left-3' : 'right-3'
                }`}
              />
              <input
                type="text"
                value={participantSearch}
                onChange={(e) => setParticipantSearch(e.target.value)}
                placeholder={isAr ? 'بحث بالاسم أو البريد...' : 'Search participant...'}
                className={`w-full h-9 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] ${
                  isAr ? 'pr-3 pl-8' : 'pl-3 pr-8'
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Per-Activity Participant Sections */}
      {visibleActivitiesForBreakdown.length === 0 ? (
        <div className="rounded-2xl erth-glass p-10 text-center text-sm text-slate-500 dark:text-sky-100/75">
          {isAr ? 'لا توجد أنشطة مشرف عليها حالياً.' : 'No supervised activities found.'}
        </div>
      ) : (
        <div className="space-y-5">
          {visibleActivitiesForBreakdown.map((act) => {
            const actAllReqs = supervisorEnrollmentRequests.filter(
              (r) => r.activityId === act.id
            );
            const actFilteredParticipants = filteredSupervisorParticipants.filter(
              (r) => r.activityId === act.id
            );
            const remainingSeats = Math.max(0, act.capacity - act.participantsCount);
            const actWaitlistedCount = actAllReqs.filter((r) => r.status === 'waitlisted').length;

            return (
              <div key={act.id} className="rounded-2xl erth-glass p-5 sm:p-6 space-y-4">
                {/* Activity Header with Registered / Remaining / Waitlist */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-sky-900/10 dark:border-sky-300/18">
                  <div className="flex items-center gap-3.5">
                    <SafeImage
                      src={act.image}
                      alt={isAr ? act.title.ar : act.title.en}
                      className="w-16 h-12 rounded-lg object-contain bg-[#021327] p-0.5 shrink-0 border border-sky-900/10 dark:border-sky-300/20"
                    />
                    <div>
                      <h4 className="font-display font-bold text-base text-[#08203a] dark:text-white">
                        {isAr ? act.title.ar : act.title.en}
                      </h4>
                      <div className="text-xs text-slate-500 dark:text-sky-100/70 tabular-nums flex flex-wrap items-center gap-2">
                        <span>{act.dateRange}</span>
                        <span>·</span>
                        <span>{isAr ? act.location.ar : act.location.en}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
                    <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-[#0284c7] dark:text-[#38bdf8] border border-sky-400/30">
                      {isAr
                        ? `المسجلون: ${act.participantsCount} / ${act.capacity}`
                        : `Registered: ${act.participantsCount}/${act.capacity}`}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                      {isAr ? `المتبقية: ${remainingSeats}` : `Remaining: ${remainingSeats}`}
                    </span>
                    {actWaitlistedCount > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                        {isAr ? `قائمة انتظار: ${actWaitlistedCount}` : `Waitlist: ${actWaitlistedCount}`}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenMessageModal('reminder', act.id)}
                      className="px-2.5 py-1 rounded-lg border border-orange-500/35 bg-orange-500/10 hover:bg-[#f97316] hover:text-white text-[#f97316] dark:text-[#fb923c] transition-colors cursor-pointer"
                    >
                      {isAr ? 'تذكير المجموعة' : 'Remind Group'}
                    </button>
                  </div>
                </div>

                <TideProgressBar
                  value={act.participantsCount}
                  max={Math.max(act.capacity, 1)}
                  heightClass="h-1.5"
                />

                {actFilteredParticipants.length === 0 ? (
                  <div className="py-6 rounded-xl border border-dashed border-sky-900/15 dark:border-sky-300/20 text-center text-xs text-slate-500 dark:text-sky-100/70">
                    {isAr
                      ? 'لا يوجد مشاركون مطابقون في هذا النشاط حالياً.'
                      : 'No matching participants in this activity.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {actFilteredParticipants.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-xl erth-glass-subtle p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <AvatarIllustration
                              name={isAr ? p.applicantName.ar : p.applicantName.en}
                              gender={p.gender}
                              avatarUrl={p.avatarDataUrl}
                              size="sm"
                            />
                            <div className="min-w-0 space-y-0.5">
                              <div className="font-bold text-sm text-[#08203a] dark:text-white truncate">
                                {isAr ? p.applicantName.ar : p.applicantName.en}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-sky-100/70 tabular-nums">
                                {p.date}
                                {p.checkedInAt ? ` · ${isAr ? 'حضور:' : 'In:'} ${p.checkedInAt}` : ''}
                              </div>
                            </div>
                          </div>
                          {renderStatusBadge(p.status)}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-600 dark:text-sky-100/80">
                          {p.phone && (
                            <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                              <Phone className="w-3 h-3 text-[#38bdf8]" />
                              {p.phone}
                            </span>
                          )}
                          {p.email && (
                            <span className="inline-flex items-center gap-1 font-mono truncate">
                              <Mail className="w-3 h-3 text-[#38bdf8]" />
                              {p.email}
                            </span>
                          )}
                          {p.educationStage && (
                            <span className="inline-flex items-center gap-1">
                              <GraduationCap className="w-3 h-3 text-[#fb923c]" />
                              {p.educationStage}
                            </span>
                          )}
                          {p.age && (
                            <span>{isAr ? `العمر: ${p.age}` : `Age: ${p.age}`}</span>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-sky-900/10 dark:border-sky-300/15">
                          {p.status !== 'approved' && (
                            <motion.button
                              type="button"
                              whileTap={tactileTap}
                              onClick={async () => {
                                const res = await onUpdateRequestStatus(p.id, 'approved');
                                if (res && !res.ok) {
                                  showFeedback(
                                    isAr
                                      ? res.errorAr || 'تعذر قبول المشارك.'
                                      : res.errorEn || 'Unable to approve participant.'
                                  );
                                  return;
                                }
                                showFeedback(isAr ? 'تم قبول المشارك.' : 'Participant approved.');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              <span>{isAr ? 'قبول' : 'Approve'}</span>
                            </motion.button>
                          )}

                          {p.status !== 'waitlisted' && (
                            <motion.button
                              type="button"
                              whileTap={tactileTap}
                              onClick={() => {
                                onUpdateRequestStatus(p.id, 'waitlisted');
                                showFeedback(
                                  isAr
                                    ? 'تم وضع المشارك في قائمة الانتظار.'
                                    : 'Participant moved to waitlist.'
                                );
                              }}
                              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Hourglass className="w-3 h-3" />
                              <span>{isAr ? 'قائمة انتظار' : 'Waitlist'}</span>
                            </motion.button>
                          )}

                          {p.status !== 'rejected' && (
                            <motion.button
                              type="button"
                              whileTap={tactileTap}
                              onClick={() => onRejectParticipant(p)}
                              className="px-2.5 py-1 rounded-lg bg-slate-600 hover:bg-red-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                              <span>{isAr ? 'رفض' : 'Decline'}</span>
                            </motion.button>
                          )}

                          <motion.button
                            type="button"
                            whileTap={tactileTap}
                            onClick={() => {
                              onToggleAttendanceConfirmed?.(p.id);
                              showFeedback(
                                p.attendanceConfirmed
                                  ? isAr
                                    ? 'تم إلغاء تأكيد الحضور.'
                                    : 'Confirmation removed.'
                                  : isAr
                                    ? 'تم تأكيد الحضور.'
                                    : 'Attendance confirmed.'
                              );
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                              p.attendanceConfirmed
                                ? 'bg-[#0284c7] text-white'
                                : 'border border-[#38bdf8]/45 bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] hover:bg-[#0284c7] hover:text-white'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>
                              {p.attendanceConfirmed
                                ? isAr
                                  ? 'حضور مؤكد'
                                  : 'Confirmed'
                                : isAr
                                  ? 'تأكيد الحضور'
                                  : 'Confirm'}
                            </span>
                          </motion.button>

                          <motion.button
                            type="button"
                            whileTap={tactileTap}
                            onClick={() => {
                              onToggleDayCheckIn?.(p.id);
                              showFeedback(
                                p.checkedInToday
                                  ? isAr
                                    ? 'تم مسح تسجيل اليوم.'
                                    : 'Check-in cleared.'
                                  : isAr
                                    ? 'تم تسجيل حضور اليوم.'
                                    : 'Checked in today.'
                              );
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                              p.checkedInToday
                                ? 'bg-emerald-600 text-white'
                                : 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white'
                            }`}
                          >
                            <CheckSquare className="w-3 h-3" />
                            <span>
                              {p.checkedInToday
                                ? isAr
                                  ? 'حضر اليوم'
                                  : 'Checked In'
                                : isAr
                                  ? 'حضور اليوم'
                                  : 'Day Check-In'}
                            </span>
                          </motion.button>

                          <motion.button
                            type="button"
                            whileTap={tactileTap}
                            onClick={() =>
                              onOpenMessageModal('message', p.activityId, p.email, p.applicantName)
                            }
                            className="px-2.5 py-1 rounded-lg border border-orange-500/35 bg-orange-500/10 text-[#f97316] dark:text-[#fb923c] hover:bg-[#f97316] hover:text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>{isAr ? 'مراسلة' : 'Message'}</span>
                          </motion.button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Sent Messages & Reminders Log */}
      {supervisorSentMessages.length > 0 && (
        <div className="rounded-2xl erth-glass p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-display font-bold text-base text-[#08203a] dark:text-white flex items-center gap-2">
              <Send className="w-4 h-4 text-[#f97316]" />
              <span>{isAr ? 'سجل الرسائل والتذكيرات المرسلة' : 'Sent Messages & Reminders'}</span>
            </h4>
            <span className="text-xs font-bold text-slate-500 dark:text-sky-100/70 tabular-nums">
              {supervisorSentMessages.length}
            </span>
          </div>
          <div className="space-y-2">
            {supervisorSentMessages.slice(0, 6).map((msg) => (
              <div
                key={msg.id}
                className="rounded-xl erth-glass-subtle p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        msg.type === 'reminder'
                          ? 'bg-orange-500/15 text-[#f97316] dark:text-[#fb923c] border border-orange-500/30'
                          : 'bg-sky-500/15 text-[#0284c7] dark:text-[#38bdf8] border border-sky-400/30'
                      }`}
                    >
                      {msg.type === 'reminder'
                        ? isAr
                          ? 'تذكير'
                          : 'Reminder'
                        : isAr
                          ? 'رسالة'
                          : 'Message'}
                    </span>
                    <span className="text-xs font-bold text-[#08203a] dark:text-white">
                      {msg.subject}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-sky-100/75 line-clamp-2">
                    {msg.body}
                  </p>
                  <div className="text-[11px] text-slate-500 dark:text-sky-100/60">
                    {isAr ? msg.activityTitle.ar : msg.activityTitle.en}
                  </div>
                </div>
                <span className="text-[11px] font-mono text-slate-500 dark:text-sky-100/60 shrink-0 tabular-nums">
                  {msg.sentAt}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface SupervisorReportsPanelProps {
  language: Language;
  supervisedActivities: ClubActivity[];
  activityReports: ActivityReport[];
  organizerName: string;
  organizerEmail: string;
  onSubmitActivityReport?: (report: Omit<ActivityReport, 'id' | 'reportDate'>) => void;
  showFeedback: (msg: string) => void;
}

export const SupervisorReportsPanel: React.FC<SupervisorReportsPanelProps> = ({
  language,
  supervisedActivities,
  activityReports,
  organizerName,
  organizerEmail,
  onSubmitActivityReport,
  showFeedback,
}) => {
  const isAr = language === 'ar';
  const defaultActivity = supervisedActivities[0];
  const [selectedActivityId, setSelectedActivityId] = useState(defaultActivity?.id || '');
  const [actualAttendance, setActualAttendance] = useState<number>(
    defaultActivity?.participantsCount || 0
  );
  const [summary, setSummary] = useState('');
  const [outcomes, setOutcomes] = useState('');
  const [recommendations, setRecommendations] = useState('');
  const [photos, setPhotos] = useState<string[]>([IMAGES.workshopSeminar]);
  const [photoError, setPhotoError] = useState('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const selectedActivity =
    supervisedActivities.find((a) => a.id === selectedActivityId) || supervisedActivities[0];

  const photoPresets = [
    { id: 'ws', src: IMAGES.workshopSeminar, ar: 'ورشة', en: 'Workshop' },
    { id: 'team', src: IMAGES.outdoorTeam, ar: 'فريق', en: 'Team' },
    { id: 'award', src: IMAGES.techAward, ar: 'تكريم', en: 'Awards' },
    { id: 'read', src: IMAGES.readingCircle, ar: 'قراءة', en: 'Reading' },
  ];

  const handlePhotoUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setPhotoError('');
    Array.from(files)
      .slice(0, 4)
      .forEach((file) => {
        if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
          setPhotoError(isAr ? 'صور PNG أو JPG فقط.' : 'PNG or JPG images only.');
          return;
        }
        if (file.size > 2 * 1024 * 1024) {
          setPhotoError(isAr ? 'الحجم الأقصى للصورة 2MB.' : 'Max image size 2MB.');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setPhotos((prev) => (prev.includes(reader.result as string) ? prev : [...prev, reader.result as string].slice(0, 6)));
          }
        };
        reader.readAsDataURL(file);
      });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedActivity || !summary.trim() || !outcomes.trim()) return;
    onSubmitActivityReport?.({
      activityId: selectedActivity.id,
      activityTitle: selectedActivity.title,
      organizerName,
      organizerEmail,
      actualAttendanceCount: Math.max(0, Number(actualAttendance) || 0),
      registeredCount: selectedActivity.participantsCount,
      photos: photos.length > 0 ? photos : [selectedActivity.image || IMAGES.workshopSeminar],
      summary: summary.trim(),
      outcomes: outcomes.trim(),
      recommendations: recommendations.trim() || undefined,
    });
    setSummary('');
    setOutcomes('');
    setRecommendations('');
    showFeedback(
      isAr
        ? 'تم حفظ وإرسال التقرير الختامي للنشاط بنجاح.'
        : 'Closing activity report submitted successfully.'
    );
  };

  const supervisedIds = new Set(supervisedActivities.map((a) => a.id));
  const myReports = activityReports.filter((r) => supervisedIds.has(r.activityId));

  return (
    <div className="space-y-5">
      {/* Closing Report Form */}
      <div className="rounded-2xl erth-glass p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-900/10 dark:border-sky-300/18 pb-4">
          <div>
            <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-[#f97316]" />
              <span>{isAr ? 'نموذج التقرير الختامي للنشاط' : 'Closing Activity Report Form'}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-sky-100/70 mt-0.5">
              {isAr
                ? 'وثّق الحضور الفعلي، صور النشاط، الملخص التنفيذي، والنتائج المتحققة لرفعها لإدارة النادي.'
                : 'Document actual attendance, event photos, activity summary, and outcomes for club records.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'النشاط المشرف عليه *' : 'Supervised Activity *'}
              </label>
              <select
                required
                value={selectedActivity?.id || ''}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedActivityId(id);
                  const found = supervisedActivities.find((a) => a.id === id);
                  if (found) setActualAttendance(found.participantsCount);
                }}
                className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7]"
              >
                {supervisedActivities.map((act) => (
                  <option key={act.id} value={act.id}>
                    {isAr ? act.title.ar : act.title.en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'الحضور الفعلي *' : 'Actual Attendance *'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={500}
                  required
                  value={actualAttendance}
                  onChange={(e) => setActualAttendance(Number(e.target.value) || 0)}
                  className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-[#0284c7]"
                />
                {selectedActivity && (
                  <span className="text-xs font-bold text-slate-500 dark:text-sky-100/70 shrink-0 tabular-nums">
                    / {selectedActivity.participantsCount}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Activity Photos */}
          <div className="rounded-xl erth-glass-subtle p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-sky-50 inline-flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-[#f97316]" />
                <span>{isAr ? 'صور وتوثيق النشاط' : 'Activity Photos'}</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/jpg"
                  multiple
                  onChange={(e) => handlePhotoUpload(e.target.files)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-white/10 hover:border-[#f97316] text-xs font-bold text-[#08203a] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#f97316]" />
                  <span>{isAr ? 'رفع صور' : 'Upload Photos'}</span>
                </button>
                {photoPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setPhotos((prev) =>
                        prev.includes(preset.src) ? prev : [...prev, preset.src].slice(0, 6)
                      )
                    }
                    className="px-2.5 py-1 rounded-lg border border-sky-900/15 dark:border-sky-300/25 text-[11px] font-semibold text-slate-600 dark:text-sky-100/80 hover:border-[#38bdf8] cursor-pointer"
                  >
                    + {isAr ? preset.ar : preset.en}
                  </button>
                ))}
              </div>
            </div>

            <NoticeBanner show={Boolean(photoError)} variant="error">
              {photoError}
            </NoticeBanner>

            <div className="flex flex-wrap gap-2.5">
              {photos.map((src, idx) => (
                <div
                  key={`${src}-${idx}`}
                  className="relative w-24 h-16 rounded-lg overflow-hidden border border-sky-900/15 dark:border-sky-300/25"
                >
                  <SafeImage src={src} alt={`Report ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    aria-label={isAr ? 'إزالة الصورة' : 'Remove'}
                    onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer hover:bg-red-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
              {isAr ? 'ملخص النشاط وسير التنفيذ *' : 'Activity Summary *'}
            </label>
            <textarea
              rows={3}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={
                isAr
                  ? 'لخّص محاور النشاط، مستوى تفاعل المشاركين، وأبرز المحطات الميدانية...'
                  : 'Summarize key sessions, participant engagement, and highlights...'
              }
              className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'النتائج والمخرجات المتحققة *' : 'Key Outcomes & Results *'}
              </label>
              <textarea
                rows={3}
                required
                value={outcomes}
                onChange={(e) => setOutcomes(e.target.value)}
                placeholder={
                  isAr
                    ? 'اذكر النتائج والمخرجات العملية أو المهارات المكتسبة...'
                    : 'List tangible results, deliverables, or skills achieved...'
                }
                className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'التوصيات والمقترحات القادمة (اختياري)' : 'Recommendations (Optional)'}
              </label>
              <textarea
                rows={3}
                value={recommendations}
                onChange={(e) => setRecommendations(e.target.value)}
                placeholder={
                  isAr
                    ? 'توصيات للنسخ القادمة من النشاط أو متطلبات الدعم...'
                    : 'Suggestions for future editions...'
                }
                className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7]"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <motion.button
              type="submit"
              whileTap={tactileTap}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-[0_6px_20px_rgba(249,115,22,0.38)] cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isAr ? 'اعتماد وإرسال التقرير الختامي' : 'Submit Closing Report'}</span>
            </motion.button>
          </div>
        </form>
      </div>

      {/* Submitted Reports Archive */}
      <div className="rounded-2xl erth-glass p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-display font-bold text-base text-[#08203a] dark:text-white flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#38bdf8]" />
            <span>{isAr ? 'أرشيف التقارير الختامية المقدمة' : 'Submitted Activity Reports'}</span>
          </h4>
          <span className="text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
            {myReports.length}
          </span>
        </div>

        {myReports.length === 0 ? (
          <div className="py-8 rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 text-center text-xs text-slate-500 dark:text-sky-100/70">
            {isAr
              ? 'لم يتم تقديم تقارير ختامية بعد. استخدم النموذج أعلاه لتوثيق أول نشاط.'
              : 'No closing reports submitted yet. Use the form above to document an activity.'}
          </div>
        ) : (
          <div className="space-y-4">
            {myReports.map((rep) => {
              const rate =
                rep.registeredCount > 0
                  ? Math.round((rep.actualAttendanceCount / rep.registeredCount) * 100)
                  : 100;
              return (
                <div key={rep.id} className="rounded-xl erth-glass-subtle p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-[#08203a] dark:text-white">
                        {isAr ? rep.activityTitle.ar : rep.activityTitle.en}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-sky-100/65 tabular-nums">
                        {rep.reportDate} · {rep.organizerName}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                        {isAr
                          ? `الحضور الفعلي: ${rep.actualAttendanceCount} (${rate}%)`
                          : `Actual Attendance: ${rep.actualAttendanceCount} (${rate}%)`}
                      </span>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-2.5 py-1 rounded-lg border border-sky-900/15 dark:border-sky-300/25 text-slate-600 dark:text-sky-100 hover:border-[#38bdf8] cursor-pointer inline-flex items-center gap-1"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{isAr ? 'طباعة' : 'Print'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-white/50 dark:bg-[#021327]/45 border border-sky-900/10 dark:border-sky-300/15 p-3">
                      <span className="font-bold text-[#0284c7] dark:text-[#38bdf8] block mb-1">
                        {isAr ? 'ملخص النشاط' : 'Summary'}
                      </span>
                      <p className="text-slate-700 dark:text-sky-100/85 leading-relaxed">
                        {rep.summary}
                      </p>
                    </div>
                    <div className="rounded-lg bg-white/50 dark:bg-[#021327]/45 border border-sky-900/10 dark:border-sky-300/15 p-3">
                      <span className="font-bold text-[#f97316] dark:text-[#fb923c] block mb-1">
                        {isAr ? 'النتائج والمخرجات' : 'Outcomes'}
                      </span>
                      <p className="text-slate-700 dark:text-sky-100/85 leading-relaxed">
                        {rep.outcomes}
                      </p>
                    </div>
                  </div>

                  {rep.photos.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {rep.photos.map((img, i) => (
                        <SafeImage
                          key={`${rep.id}-img-${i}`}
                          src={img}
                          alt={`Photo ${i + 1}`}
                          className="w-24 h-16 rounded-lg object-cover border border-sky-900/15 dark:border-sky-300/20"
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
