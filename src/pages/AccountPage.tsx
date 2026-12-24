import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  FlaskConical,
  Globe,
  GraduationCap,
  Home,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  Plus,
  Printer,
  Repeat,
  Search,
  Send,
  Settings,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  DEFAULT_ROLE_PERMISSIONS,
  DEFAULT_SITE_CONTENT,
  IMAGES,
} from '../data/clubData';
import { SANDBOX_PERSONAS } from '../data/mockSandboxData';
import {
  AccountRole,
  ActivityCategoryId,
  ActivityProgramSection,
  ActivityProposedChanges,
  ActivityPublicationStatus,
  ActivityReport,
  AuthAccountStatus,
  AuthUser,
  BilingualText,
  CertificateSnapshot,
  ClubActivity,
  ClubMemberRecord,
  ClubNotification,
  ContactSubmission,
  CustomCertificateRecord,
  EnrollmentRequest,
  Language,
  MembershipApplication,
  NewsArticle,
  NotificationCategory,
  PageId,
  ParticipantMessage,
  RequestStatus,
  RolePermissionsMatrix,
  SiteContentConfig,
  SiteInterfaceRevision,
} from '../types';
import {
  ActivityValidationInput,
  EligibleOrganizerOption,
  WEEKDAY_OPTIONS,
  formatAgeRangeBilingual,
  formatScheduleBilingual,
  parseAgeBoundsFromLabel,
  parseDaysFromScheduleText,
  validateActivityFormInput,
} from '../services/activitySupabase';
import { AvatarIllustration, ErthLogo } from '../components/ErthLogo';
import { SafeImage } from '../components/SafeImage';
import {
  ERTH_EASE,
  ERTH_SPRING,
  GlassModal,
  NoticeBanner,
  tactileTap,
} from '../components/MotionPrimitives';
import {
  CopyButton,
  OdometerCounter,
  SpotlightSurface,
  TideProgressBar,
} from '../components/UiMoments';
import {
  MembershipCardData,
  MembershipCardModal,
  MembershipCardVisual,
  getRoleDisplayLabel,
} from '../components/MembershipCard';
import {
  CertificateModal,
  DEFAULT_CLUB_DIRECTOR_NAME,
  ParticipationCertificate,
  downloadCertificatePng,
} from '../components/CertificateModal';
const SupervisorActivitiesPanel = lazy(() =>
  import('../components/SupervisorWorkspacePanels').then((m) => ({
    default: m.SupervisorActivitiesPanel,
  }))
);
const SupervisorOverviewPanel = lazy(() =>
  import('../components/SupervisorWorkspacePanels').then((m) => ({
    default: m.SupervisorOverviewPanel,
  }))
);
const SupervisorParticipantsPanel = lazy(() =>
  import('../components/SupervisorWorkspacePanels').then((m) => ({
    default: m.SupervisorParticipantsPanel,
  }))
);
const SupervisorReportsPanel = lazy(() =>
  import('../components/SupervisorWorkspacePanels').then((m) => ({
    default: m.SupervisorReportsPanel,
  }))
);
const AdminActivitiesPanel = lazy(() =>
  import('../components/AdminWorkspacePanels').then((m) => ({
    default: m.AdminActivitiesPanel,
  }))
);
const AdminAnnouncementsNotificationsPanel = lazy(() =>
  import('../components/AdminWorkspacePanels').then((m) => ({
    default: m.AdminAnnouncementsNotificationsPanel,
  }))
);
const AdminApprovalsCenterPanel = lazy(() =>
  import('../components/AdminWorkspacePanels').then((m) => ({
    default: m.AdminApprovalsCenterPanel,
  }))
);
const AdminCertificatesPanel = lazy(() =>
  import('../components/AdminWorkspacePanels').then((m) => ({
    default: m.AdminCertificatesPanel,
  }))
);
const AdminContentPagesPanel = lazy(() =>
  import('../components/AdminWorkspacePanels').then((m) => ({
    default: m.AdminContentPagesPanel,
  }))
);
const AdminMembersPanel = lazy(() =>
  import('../components/AdminWorkspacePanels').then((m) => ({
    default: m.AdminMembersPanel,
  }))
);
const AdminOverviewPanel = lazy(() =>
  import('../components/AdminWorkspacePanels').then((m) => ({
    default: m.AdminOverviewPanel,
  }))
);
const AdminPermissionsPanel = lazy(() =>
  import('../components/AdminWorkspacePanels').then((m) => ({
    default: m.AdminPermissionsPanel,
  }))
);
const AdminMembershipRequestsPanel = lazy(() =>
  import('../components/AdminMembershipRequestsPanel').then((m) => ({
    default: m.AdminMembershipRequestsPanel,
  }))
);

const PanelLoadingFallback: React.FC<{ isAr: boolean }> = ({ isAr }) => (
  <div
    role="status"
    aria-live="polite"
    className="min-h-[220px] rounded-2xl erth-glass flex flex-col items-center justify-center gap-2.5 p-6"
  >
    <span className="w-7 h-7 rounded-full border-2 border-[#f97316]/25 border-t-[#f97316] animate-spin" />
    <span className="text-xs font-medium text-slate-600 dark:text-sky-100/80">
      {isAr ? 'جاري تحميل اللوحة...' : 'Loading panel...'}
    </span>
  </div>
);
import {
  computeEarnedCertificates,
  getMemberScopedNotifications,
  getMemberScopedRequests,
  resolveMemberScopedProfile,
} from '../services/clubDomain';

interface AccountPageProps {
  language: Language;
  activeRole: AccountRole;
  onSelectRole: (role: AccountRole) => void;
  currentUser?: AuthUser | null;
  activities: ClubActivity[];
  enrolledActivityIds: string[];
  news: NewsArticle[];
  requests: EnrollmentRequest[];
  members: ClubMemberRecord[];
  notifications?: ClubNotification[];
  participantMessages?: ParticipantMessage[];
  activityReports?: ActivityReport[];
  certificateApprovals?: Record<string, boolean>;
  customCertificates?: CustomCertificateRecord[];
  certificateSnapshots?: Record<string, CertificateSnapshot>;
  siteContent?: SiteContentConfig;
  siteContentDraft?: SiteContentConfig | null;
  siteContentHistory?: SiteInterfaceRevision[];
  rolePermissions?: RolePermissionsMatrix;
  contactSubmissions?: ContactSubmission[];
  userEmail?: string;
  onUpdateRequestStatus: (
    id: string,
    status: RequestStatus,
    rejectionReason?: string
  ) => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onAddActivity: (
    activity: Omit<ClubActivity, 'id' | 'participantsCount'>
  ) => void | Promise<{ ok: boolean; errorAr?: string; errorEn?: string }>;
  onSubmitActivityForApproval?: (
    activityId: string
  ) => void | Promise<{ ok: boolean; errorAr?: string; errorEn?: string }>;
  onApproveActivityPublication?: (
    activityId: string,
    approved: boolean,
    rejectionReason?: string
  ) => void | Promise<{ ok: boolean; errorAr?: string; errorEn?: string }>;
  onToggleActivityPublication?: (
    activityId: string,
    publicationStatus: ActivityPublicationStatus
  ) => void | Promise<{ ok: boolean; errorAr?: string; errorEn?: string }>;
  onAssignActivitySupervisor?: (
    activityId: string,
    supervisorMember: ClubMemberRecord
  ) => void | Promise<{ ok: boolean; errorAr?: string; errorEn?: string }>;
  onSubmitActivityReport?: (
    report: Omit<ActivityReport, 'id' | 'reportDate'>
  ) => void;
  onRequestEditActivity?: (
    activityId: string,
    proposedChanges: ActivityProposedChanges,
    reason?: string
  ) => void;
  onRequestDeleteActivity?: (activity: ClubActivity, reason?: string) => void;
  onDirectUpdateActivity?: (
    activityId: string,
    changes: ActivityProposedChanges
  ) => void | Promise<{ ok: boolean; errorAr?: string; errorEn?: string }>;
  onDirectDeleteActivity?: (
    activityId: string
  ) => void | Promise<{ ok: boolean; errorAr?: string; errorEn?: string }>;
  eligibleOrganizers?: EligibleOrganizerOption[];
  onPublishNews: (article: Omit<NewsArticle, 'id'>) => void;
  onUpdateNews?: (newsId: string, updates: Partial<NewsArticle>) => void;
  onDeleteNews?: (newsId: string) => void;
  onSendAdminNotification?: (payload: {
    targetRole: 'member' | 'supervisor' | 'all';
    targetEmail?: string;
    category: NotificationCategory;
    title: BilingualText;
    message: BilingualText;
  }) => void;
  onAddMember: (
    member: Omit<ClubMemberRecord, 'id' | 'joinedDate' | 'status'> & {
      initialPassword?: string;
    }
  ) => Promise<void> | void;
  onUpdateMember?: (
    memberId: string,
    updates: Partial<Pick<ClubMemberRecord, 'role' | 'status' | 'committee' | 'phone' | 'name'>>
  ) => void;
  onDeleteMember?: (memberId: string) => void;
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
  onUpdateSiteContent?: (next: SiteContentConfig) => void;
  onResetSiteContent?: () => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onSaveSiteDraft?: (nextDraft: SiteContentConfig) => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onPublishSiteContent?: (configToPublish: SiteContentConfig, note?: string) => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onDiscardSiteDraft?: () => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onRestoreSiteRevision?: (revisionId: string, publishImmediately?: boolean) => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onUpdateRolePermissions?: (next: RolePermissionsMatrix) => void;
  onUpdateProfile?: (updates: {
    fullName?: string;
    phone?: string;
    email?: string;
    avatarDataUrl?: string | null;
  }) =>
    | Promise<{ ok: boolean; errorAr?: string; errorEn?: string } | void>
    | { ok: boolean; errorAr?: string; errorEn?: string }
    | void;
  onChangePassword?: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; errorAr?: string; errorEn?: string }> | {
    ok: boolean;
    errorAr?: string;
    errorEn?: string;
  };
  onMarkNotificationRead?: (id: string) => void;
  onToggleNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  onToggleAttendanceConfirmed?: (requestId: string) => void;
  onToggleDayCheckIn?: (requestId: string) => void;
  onSendParticipantMessage?: (payload: {
    activityId: string;
    activityTitle: BilingualText;
    recipientEmail?: string;
    recipientName?: BilingualText;
    type: 'message' | 'reminder';
    subject: string;
    body: string;
    senderName: string;
  }) => void;
  onEnrollActivity?: (
    activity: ClubActivity,
    details?: {
      fullName?: string;
      phone?: string;
      email?: string;
      gender?: 'male' | 'female';
      avatarDataUrl?: string;
    }
  ) => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onSubmitOrganizeRequest?: (proposal: {
    requestKind?: 'become_organizer' | 'organize';
    title: string;
    category: ActivityCategoryId;
    schedule: string;
    location: string;
    description: string;
    capacity?: number;
    targetAudience?: string;
    experience?: string;
    motivation?: string;
    skills?: string;
    availability?: string;
  }) => void;
  onWithdrawRequest?: (requestId: string) => void;
  isSandboxMode?: boolean;
  sandboxPersonaId?: string;
  onSwitchSandboxPersona?: (personaId: string) => void;
  onExitSandbox?: () => void;
  membershipApplications?: MembershipApplication[];
  authUsers?: AuthUser[];
  onApproveMembershipApplication?: (
    appId: string
  ) =>
    | Promise<{ ok: boolean; errorAr?: string; errorEn?: string }>
    | { ok: boolean; errorAr?: string; errorEn?: string };
  onRejectMembershipApplication?: (
    appId: string,
    reason: string
  ) =>
    | Promise<{ ok: boolean; errorAr?: string; errorEn?: string }>
    | { ok: boolean; errorAr?: string; errorEn?: string };
  onToggleAuthAccountStatus?: (email: string, nextStatus: AuthAccountStatus) => void;
  onSignOut?: () => void;
  onNavigate: (page: PageId) => void;
  onGoBack?: () => void;
  portalRevealing?: boolean;
}

interface CircularRingProps {
  value: number;
  max?: number;
  label: string;
  displayText: string;
}

const CircularRing: React.FC<CircularRingProps> = ({
  value,
  max = 100,
  label,
  displayText,
}) => {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const r = 34;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ - (pct / 100) * circ;

  return (
    <div className="flex flex-col items-center text-center gap-2">
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
          <circle
            cx="40"
            cy="40"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            className="text-sky-950/12 dark:text-white/15"
          />
          <motion.circle
            cx="40"
            cy="40"
            r={r}
            fill="none"
            stroke="#f97316"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circ}
            initial={{ strokeDashoffset: circ }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.72, ease: ERTH_EASE }}
          />
        </svg>
        <span className="absolute font-display font-extrabold text-lg text-[#08203a] dark:text-white tabular-nums">
          {displayText}
        </span>
      </div>
      <span className="text-xs font-medium text-slate-600 dark:text-sky-100/75 leading-snug max-w-[110px]">
        {label}
      </span>
    </div>
  );
};

export const AccountPage: React.FC<AccountPageProps> = ({
  language,
  activeRole,
  onSelectRole,
  currentUser = null,
  activities,
  enrolledActivityIds,
  news,
  requests,
  members,
  notifications = [],
  participantMessages = [],
  activityReports = [],
  certificateApprovals = {},
  customCertificates = [],
  certificateSnapshots = {},
  siteContent = DEFAULT_SITE_CONTENT,
  siteContentDraft = null,
  siteContentHistory = [],
  rolePermissions = DEFAULT_ROLE_PERMISSIONS,
  contactSubmissions = [],
  userEmail = '',
  onUpdateRequestStatus,
  onAddActivity,
  onSubmitActivityForApproval,
  onApproveActivityPublication,
  onToggleActivityPublication,
  onAssignActivitySupervisor,
  onSubmitActivityReport,
  onRequestEditActivity,
  onRequestDeleteActivity,
  onDirectUpdateActivity,
  onDirectDeleteActivity,
  eligibleOrganizers = [],
  onPublishNews,
  onUpdateNews,
  onDeleteNews,
  onSendAdminNotification,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
  onSetCertificateAccreditation,
  onIssueCustomCertificate,
  onUpdateSiteContent,
  onResetSiteContent,
  onSaveSiteDraft,
  onPublishSiteContent,
  onDiscardSiteDraft,
  onRestoreSiteRevision,
  onUpdateRolePermissions,
  onUpdateProfile,
  onChangePassword,
  onMarkNotificationRead,
  onToggleNotificationRead,
  onMarkAllNotificationsRead,
  onToggleAttendanceConfirmed,
  onToggleDayCheckIn,
  onSendParticipantMessage,
  onEnrollActivity,
  onSubmitOrganizeRequest,
  onWithdrawRequest,
  isSandboxMode = false,
  sandboxPersonaId = '',
  onSwitchSandboxPersona,
  onExitSandbox,
  membershipApplications = [],
  authUsers = [],
  onApproveMembershipApplication,
  onRejectMembershipApplication,
  onToggleAuthAccountStatus,
  onSignOut,
  onNavigate,
  onGoBack,
  portalRevealing = false,
}) => {
  const [sidebarTab, setSidebarTabState] = useState<string>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [tabHistory, setTabHistory] = useState<string[]>([]);
  const [modalMode, setModalMode] = useState<'news' | 'activity' | 'edit-activity' | 'member' | null>(null);
  const [requestStatusFilter, setRequestStatusFilter] = useState<'all' | RequestStatus>('all');
  const [memberRequestFilter, setMemberRequestFilter] = useState<'all' | RequestStatus>('all');
  const [memberRequestTypeFilter, setMemberRequestTypeFilter] = useState<
    'all' | 'become_organizer' | 'organize' | 'enrollment'
  >('all');
  const [memberRequestSearch, setMemberRequestSearch] = useState('');
  const [memberActivityTab, setMemberActivityTab] = useState<'all' | 'available' | 'enrolled' | 'registrations'>('all');
  const [expandedMemberActivityId, setExpandedMemberActivityId] = useState<string | null>(null);
  const [requestSearch, setRequestSearch] = useState('');
  const [memberSearch, setMemberSearch] = useState('');

  // Quick modal states
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<ActivityCategoryId>('cultural');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<AccountRole>('member');
  const [newMemberPassword, setNewMemberPassword] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // Synchronized Activity Add / Edit form states (Sections A–F)
  const [editingActivity, setEditingActivity] = useState<ClubActivity | null>(null);
  const [actLocation, setActLocation] = useState('');
  const [actMinAge, setActMinAge] = useState('');
  const [actMaxAge, setActMaxAge] = useState('');
  const [actStartDate, setActStartDate] = useState('');
  const [actEndDate, setActEndDate] = useState('');
  const [actTime, setActTime] = useState('14:00');
  const [actDayLabel, setActDayLabel] = useState('');
  const [actScheduleDays, setActScheduleDays] = useState<string[]>(['saturday']);
  const [actIsRecurring, setActIsRecurring] = useState(true);
  const [actDetailedSchedule, setActDetailedSchedule] = useState('');
  const [actCapacity, setActCapacity] = useState('40');
  const [actImage, setActImage] = useState<string>('');
  const [actImageError, setActImageError] = useState('');
  const [actConditions, setActConditions] = useState('');
  const [actDeadline, setActDeadline] = useState('');
  const [actDetailedProgram, setActDetailedProgram] = useState('');
  const [actProgramSections, setActProgramSections] = useState<ActivityProgramSection[]>([]);
  const [actAdditionalDetails, setActAdditionalDetails] = useState('');
  const [actEditReason, setActEditReason] = useState('');
  const [actPubStatusChoice, setActPubStatusChoice] = useState<'draft' | 'pending_approval'>(
    'pending_approval'
  );
  const [actFieldErrors, setActFieldErrors] = useState<
    Partial<Record<keyof ActivityValidationInput, string>>
  >({});
  const [actFormError, setActFormError] = useState<string | null>(null);
  const [isSubmittingActivity, setIsSubmittingActivity] = useState(false);
  const activityImageInputRef = useRef<HTMLInputElement | null>(null);

  // Delete activity confirmation modal state
  const [deleteTargetActivity, setDeleteTargetActivity] = useState<ClubActivity | null>(null);
  const [deleteReason, setDeleteReason] = useState('');

  // Supervisor Participants filter, check-in, & messaging states
  const [participantActivityFilter, setParticipantActivityFilter] = useState<string>('all');
  const [participantStatusFilter, setParticipantStatusFilter] = useState<'all' | RequestStatus>('all');
  const [participantSearch, setParticipantSearch] = useState('');
  const [dayCheckInMode, setDayCheckInMode] = useState(false);
  const [messageModalOpen, setMessageModalOpen] = useState(false);
  const [msgType, setMsgType] = useState<'message' | 'reminder'>('message');
  const [msgActivityId, setMsgActivityId] = useState('');
  const [msgRecipientEmail, setMsgRecipientEmail] = useState<string>('all');
  const [msgRecipientName, setMsgRecipientName] = useState<BilingualText | undefined>(undefined);
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');

  // Notifications, Certificates, & Rejection Reason states
  const [notifCategoryFilter, setNotifCategoryFilter] = useState<'all' | NotificationCategory>('all');
  const [notifReadFilter, setNotifReadFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [activeCertificate, setActiveCertificate] = useState<ParticipationCertificate | null>(null);
  const [certAutoPrint, setCertAutoPrint] = useState(false);
  const [rejectTargetReq, setRejectTargetReq] = useState<EnrollmentRequest | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');

  // Membership card modal & Organize / Become-Organizer Request modal
  const [membershipCardOpen, setMembershipCardOpen] = useState(false);
  const [organizeModalOpen, setOrganizeModalOpen] = useState(false);
  const [orgRequestKind, setOrgRequestKind] = useState<'become_organizer' | 'organize'>('become_organizer');
  const [orgTitle, setOrgTitle] = useState('');
  const [orgCategory, setOrgCategory] = useState<ActivityCategoryId>('cultural');
  const [orgSchedule, setOrgSchedule] = useState('');
  const [orgLocation, setOrgLocation] = useState('');
  const [orgDescription, setOrgDescription] = useState('');
  const [orgCapacity, setOrgCapacity] = useState(30);
  const [orgTargetAudience, setOrgTargetAudience] = useState('');
  const [orgExperience, setOrgExperience] = useState('');
  const [orgSkills, setOrgSkills] = useState('');
  const [orgAvailability, setOrgAvailability] = useState('');
  const [orgMotivation, setOrgMotivation] = useState('');

  // Account Settings (Profile Data vs Login Credentials separated)
  const [settingsFullName, setSettingsFullName] = useState('');
  const [settingsPhone, setSettingsPhone] = useState('');
  const [settingsEmail, setSettingsEmail] = useState('');
  const [settingsAvatar, setSettingsAvatar] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState('');
  const [loginEmailError, setLoginEmailError] = useState('');
  const [loginEmailSuccess, setLoginEmailSuccess] = useState('');
  const settingsFileInputRef = useRef<HTMLInputElement | null>(null);
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  const isAr = language === 'ar';

  const setSidebarTab = (nextTab: string) => {
    if (nextTab === sidebarTab) return;
    setTabHistory((prev) => [...prev.slice(-10), sidebarTab]);
    setSidebarTabState(nextTab);
  };

  const handleGoBackStep = () => {
    if (tabHistory.length > 0) {
      const nextHistory = [...tabHistory];
      const prevTab = nextHistory.pop() || 'overview';
      setTabHistory(nextHistory);
      setSidebarTabState(prevTab);
      return;
    }
    if (sidebarTab !== 'overview') {
      setSidebarTabState('overview');
      return;
    }
    if (onGoBack) {
      onGoBack();
    } else {
      onNavigate('home');
    }
  };

  const openRequestModal = (kind: 'become_organizer' | 'organize') => {
    setOrgRequestKind(kind);
    setOrganizeModalOpen(true);
  };

  const switchRole = (role: AccountRole) => {
    onSelectRole(role);
    setTabHistory([]);
    setSidebarTabState('overview');
    setNotifCategoryFilter('all');
    setNotifReadFilter('all');
    setPasswordError('');
    setPasswordSuccess('');
    setLoginEmailError('');
    setLoginEmailSuccess('');
  };

  const showFeedback = (msg: string) => {
    setFeedbackBanner(msg);
    window.setTimeout(() => setFeedbackBanner(null), 3500);
  };

  const renderStatusBadge = (status: RequestStatus, onMemberSurface = false) => {
    if (status === 'approved') {
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold border ${
            onMemberSurface
              ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35'
              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{isAr ? 'مقبول' : 'Approved'}</span>
        </span>
      );
    }
    if (status === 'waitlisted') {
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold border ${
            onMemberSurface
              ? 'bg-sky-500/20 text-sky-200 border-sky-400/35'
              : 'bg-sky-500/15 text-[#0284c7] dark:text-[#38bdf8] border-sky-400/35'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{isAr ? 'قائمة انتظار' : 'Waitlisted'}</span>
        </span>
      );
    }
    if (status === 'pending') {
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold border ${
            onMemberSurface
              ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{isAr ? 'قيد المراجعة' : 'Pending'}</span>
        </span>
      );
    }
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold border ${
          onMemberSurface
            ? 'bg-red-500/20 text-red-200 border-red-400/35'
            : 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30'
        }`}
      >
        <XCircle className="w-3.5 h-3.5" />
        <span>{isAr ? 'مرفوض' : 'Declined'}</span>
      </span>
    );
  };

  // Sidebar Items per Role (Member untouched; Supervisor adds Reports; Admin 8 modules + Account Settings)
  const sidebarItems =
    activeRole === 'member'
      ? [
          { id: 'overview', ar: 'الرئيسية', en: 'Home', icon: Home },
          { id: 'profile', ar: 'ملفي الشخصي', en: 'My Profile', icon: User },
          { id: 'activities', ar: 'أنشطتي', en: 'My Activities', icon: Calendar },
          { id: 'requests', ar: 'طلباتي', en: 'My Requests', icon: ClipboardList },
          { id: 'certificates', ar: 'شهاداتي', en: 'My Certificates', icon: Award },
          { id: 'notifications', ar: 'الإشعارات', en: 'Notifications', icon: Bell },
          { id: 'settings', ar: 'الإعدادات', en: 'Settings', icon: Settings },
        ]
      : activeRole === 'supervisor'
        ? [
            { id: 'overview', ar: 'الصفحة الرئيسية', en: 'Supervisor Home', icon: Home },
            { id: 'activities', ar: 'إدارة الأنشطة', en: 'Manage Activities', icon: Calendar },
            { id: 'participants', ar: 'المشاركون', en: 'Participants', icon: Users },
            { id: 'requests', ar: 'الطلبات', en: 'Requests', icon: ClipboardList },
            { id: 'reports', ar: 'تقرير النشاط', en: 'Activity Reports', icon: FileCheck2 },
            { id: 'certificates', ar: 'شهادات المشاركة', en: 'Certificates', icon: Award },
            { id: 'notifications', ar: 'الإشعارات', en: 'Notifications', icon: Bell },
            { id: 'news', ar: 'الإعلانات', en: 'Announcements', icon: Megaphone },
            { id: 'settings', ar: 'إعدادات الحساب', en: 'Account Settings', icon: Settings },
          ]
        : [
            { id: 'overview', ar: 'لوحة الإحصائيات', en: 'Site Overview', icon: LayoutDashboard },
            { id: 'membership_apps', ar: 'طلبات الانضمام', en: 'Membership Apps', icon: UserPlus },
            { id: 'approvals', ar: 'مركز الموافقات', en: 'Approvals Center', icon: ClipboardCheck },
            { id: 'members', ar: 'الأعضاء والمنظّمون', en: 'Members & Organizers', icon: Users },
            { id: 'activities', ar: 'الأنشطة والتعيين', en: 'Activities & Assign', icon: Calendar },
            { id: 'content', ar: 'إدارة واجهة الموقع', en: 'Site Interface', icon: Globe },
            { id: 'certificates', ar: 'اعتماد الشهادات', en: 'Certificates', icon: Award },
            { id: 'news', ar: 'الإعلانات والإشعارات', en: 'News & Notifications', icon: Megaphone },
            { id: 'permissions', ar: 'الأدوار والصلاحيات', en: 'Roles & Permissions', icon: Shield },
            { id: 'settings', ar: 'إعدادات الحساب', en: 'Account Settings', icon: Settings },
          ];

  const normalizedLookupEmail = (currentUser?.email || userEmail || '').trim().toLowerCase();
  const {
    matchedMember,
    effectiveFullName,
    effectiveEmail,
    effectivePhone,
    effectiveJoinedDate,
    effectiveMembershipNumber: resolvedMembershipNum,
    effectiveAvatar,
  } = resolveMemberScopedProfile(currentUser, members, userEmail, language);
  const effectiveMembershipNumber = resolvedMembershipNum || '260101';

  useEffect(() => {
    const fallbackName =
      currentUser?.fullName ||
      (matchedMember
        ? isAr
          ? matchedMember.name.ar
          : matchedMember.name.en
        : normalizedLookupEmail
          ? normalizedLookupEmail.split('@')[0].replace(/[._-]+/g, ' ')
          : '');
    setSettingsFullName(fallbackName);
    setSettingsPhone(currentUser?.phone || matchedMember?.phone || '');
    setSettingsEmail(currentUser?.email || userEmail || matchedMember?.email || '');
    setSettingsAvatar(currentUser?.avatarDataUrl ?? matchedMember?.avatarDataUrl ?? null);
    setSettingsError('');
  }, [currentUser, matchedMember, normalizedLookupEmail, userEmail, isAr]);

  const effectiveRoleLabel = getRoleDisplayLabel(activeRole, isAr);

  const membershipCardData: MembershipCardData = {
    fullName: effectiveFullName,
    membershipNumber: effectiveMembershipNumber,
    role: activeRole,
    joinedDate: effectiveJoinedDate,
    email: effectiveEmail,
    phone: effectivePhone,
    gender: matchedMember?.gender || 'male',
    avatarDataUrl: effectiveAvatar,
  };

  const profileInfo = {
    greeting: isAr ? `مرحباً ${effectiveFullName}` : `Welcome, ${effectiveFullName}`,
    roleSubtitle: effectiveRoleLabel,
    gender: matchedMember?.gender || ('male' as const),
    variant: activeRole === 'member' ? 0 : activeRole === 'supervisor' ? 1 : 2,
    avatarUrl: effectiveAvatar,
  };

  const handleSettingsAvatarSelect = (_file: File | undefined | null) => {
    setSettingsError(
      isAr
        ? 'رفع الصور مباشرة إلى التخزين غير متاح حالياً. يمكنك إدخال رابط صورة صالح (https://) في حقل رابط الصورة أدناه.'
        : 'Direct image upload is not available yet. Please paste a valid https:// image URL below.'
    );
  };

  const handleSaveProfileInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = settingsPhone.trim();
    const cleanName = settingsFullName.trim();
    const cleanAvatar = settingsAvatar ? settingsAvatar.trim() : null;

    if (!cleanName) {
      setSettingsError(
        isAr ? 'يرجى إدخال الاسم الكامل للملف الشخصي.' : 'Please enter your full name.'
      );
      return;
    }

    if (cleanAvatar && /^data:/i.test(cleanAvatar)) {
      setSettingsError(
        isAr
          ? 'لا يمكن تخزين صور base64 في قاعدة البيانات. يرجى استخدام رابط صورة (https://).'
          : 'Base64 images cannot be stored in the database. Please use an https:// image URL.'
      );
      return;
    }

    if (cleanAvatar && !/^https?:\/\//i.test(cleanAvatar)) {
      setSettingsError(
        isAr
          ? 'يرجى إدخال رابط صورة يبدأ بـ https:// أو http://.'
          : 'Please enter a valid image URL starting with https:// or http://.'
      );
      return;
    }

    setSettingsError('');
    if (onUpdateProfile) {
      const res = await onUpdateProfile({
        fullName: cleanName,
        phone: cleanPhone,
        avatarDataUrl: cleanAvatar,
      });
      if (res && !res.ok) {
        setSettingsError(
          isAr
            ? res.errorAr || 'تعذر حفظ بيانات الملف الشخصي.'
            : res.errorEn || 'Could not save profile information.'
        );
        return;
      }
    }
    showFeedback(
      isAr ? 'تم حفظ بيانات الملف الشخصي بنجاح.' : 'Profile information saved successfully.'
    );
  };

  const handleSaveLoginEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginEmailSuccess('');
    setLoginEmailError(
      isAr
        ? 'تغيير البريد الإلكتروني غير مدعوم حالياً — يمكنك تعديل الاسم الكامل ورقم الهاتف ورابط الصورة الشخصية فقط.'
        : 'Email updates are not supported yet — you can edit full name, phone, and avatar URL only.'
    );
  };

  const handleConfirmRejectRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTargetReq) return;
    onUpdateRequestStatus(rejectTargetReq.id, 'rejected', rejectReasonInput);
    setRejectTargetReq(null);
    setRejectReasonInput('');
    showFeedback(
      isAr ? 'تم رفض الطلب وإشعار العضو بسبب الرفض.' : 'Request declined with reason sent.'
    );
  };

  const hasExistingPassword = Boolean(currentUser?.passwordHash);

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (hasExistingPassword && !currentPasswordInput.trim()) {
      setPasswordError(
        isAr ? 'يرجى إدخال كلمة السر الحالية.' : 'Please enter your current password.'
      );
      return;
    }

    if (newPasswordInput.trim().length < 6) {
      setPasswordError(
        isAr
          ? 'يجب أن تتكون كلمة السر الجديدة من 6 أحرف أو أرقام على الأقل.'
          : 'New password must be at least 6 characters long.'
      );
      return;
    }

    if (newPasswordInput.trim() !== confirmPasswordInput.trim()) {
      setPasswordError(
        isAr
          ? 'كلمتا السر الجديدتان غير متطابقتين.'
          : 'New password and confirmation do not match.'
      );
      return;
    }

    if (onChangePassword) {
      const result = await onChangePassword(currentPasswordInput, newPasswordInput);
      if (!result.ok) {
        setPasswordError(
          isAr
            ? result.errorAr || 'تعذر تحديث كلمة السر.'
            : result.errorEn || 'Could not update password.'
        );
        return;
      }
    }

    setCurrentPasswordInput('');
    setNewPasswordInput('');
    setConfirmPasswordInput('');
    const successMsg = isAr
      ? 'تم تغيير كلمة السر بنجاح وتطبيقها على حسابك.'
      : 'Password updated successfully for this account.';
    setPasswordSuccess(successMsg);
    showFeedback(successMsg);
  };

  const handleOrganizeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isBecomeOrganizer = orgRequestKind === 'become_organizer';
    if (!isBecomeOrganizer && !orgTitle.trim()) return;
    if (isBecomeOrganizer && !orgMotivation.trim() && !orgExperience.trim()) return;

    if (onSubmitOrganizeRequest) {
      onSubmitOrganizeRequest({
        requestKind: orgRequestKind,
        title: orgTitle.trim(),
        category: orgCategory,
        schedule: orgSchedule.trim() || (isAr ? 'يحدد بالتنسيق مع الإدارة' : 'To be scheduled'),
        location: orgLocation.trim() || (isAr ? 'مقر نادي إرث' : 'Erth Club Venue'),
        description: orgDescription.trim(),
        capacity: isBecomeOrganizer ? undefined : orgCapacity,
        targetAudience: isBecomeOrganizer ? undefined : orgTargetAudience.trim(),
        experience: isBecomeOrganizer ? orgExperience.trim() : undefined,
        skills: isBecomeOrganizer ? orgSkills.trim() : undefined,
        availability: isBecomeOrganizer ? orgAvailability.trim() : undefined,
        motivation: isBecomeOrganizer ? orgMotivation.trim() : undefined,
      });
    }
    setOrgTitle('');
    setOrgSchedule('');
    setOrgLocation('');
    setOrgDescription('');
    setOrgCapacity(30);
    setOrgTargetAudience('');
    setOrgExperience('');
    setOrgSkills('');
    setOrgAvailability('');
    setOrgMotivation('');
    setOrganizeModalOpen(false);
    setMemberRequestFilter('pending');
    setMemberRequestTypeFilter('all');
    showFeedback(
      isBecomeOrganizer
        ? isAr
          ? 'تم إرسال طلبك لتصبح منظم نشاط إلى إدارة النادي للمراجعة.'
          : 'Your request to become an Activity Organizer has been submitted for review.'
        : isAr
          ? 'تم إرسال مقترح تنظيم النشاط بنجاح وهو الآن قيد المراجعة.'
          : 'Your activity organization proposal has been submitted for review.'
    );
  };

  const handleActivityImageSelect = (file: File | undefined | null) => {
    if (!file) return;
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setActImageError(
        isAr
          ? 'يرجى اختيار صورة بصيغة PNG أو JPG أو WebP فقط.'
          : 'Please upload a PNG, JPG, or WebP image only.'
      );
      if (activityImageInputRef.current) activityImageInputRef.current.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setActImageError(
        isAr ? 'الحد الأقصى لحجم صورة النشاط هو 2MB.' : 'Maximum allowed activity image size is 2MB.'
      );
      if (activityImageInputRef.current) activityImageInputRef.current.value = '';
      return;
    }
    setActImageError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setActImage(reader.result);
      }
      if (activityImageInputRef.current) activityImageInputRef.current.value = '';
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveActivityImage = () => {
    setActImage('');
    setActImageError('');
    if (activityImageInputRef.current) activityImageInputRef.current.value = '';
  };

  const toggleScheduleDay = (dayId: string) => {
    setActScheduleDays((prev) =>
      prev.includes(dayId) ? prev.filter((d) => d !== dayId) : [...prev, dayId]
    );
    setActFieldErrors((prev) => ({ ...prev, scheduleDays: undefined }));
  };

  const addProgramSection = () => {
    setActProgramSections((prev) => [
      ...prev,
      { id: `sec-${Date.now()}-${prev.length + 1}`, title: '', timing: '', details: '' },
    ]);
  };

  const updateProgramSection = (
    id: string,
    patch: Partial<Pick<ActivityProgramSection, 'title' | 'timing' | 'details'>>
  ) => {
    setActProgramSections((prev) =>
      prev.map((sec) => (sec.id === id ? { ...sec, ...patch } : sec))
    );
  };

  const removeProgramSection = (id: string) => {
    setActProgramSections((prev) => prev.filter((sec) => sec.id !== id));
  };

  const openAddActivityModal = (defaultPubStatus?: 'draft' | 'pending_approval') => {
    const todayInput = new Date().toISOString().slice(0, 10);
    const deadlineInput = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const nextMonthInput = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    setEditingActivity(null);
    setNewTitle('');
    setNewDesc('');
    setNewCategory('cultural');
    setActLocation(
      isAr ? 'دار الشباب مراكب قدور - سوق أهراس' : 'Dar El Chebab Marakeb Kaddour - Souk Ahras'
    );
    setActMinAge('');
    setActMaxAge('');
    setActStartDate(todayInput);
    setActEndDate(nextMonthInput);
    setActDayLabel('');
    setActScheduleDays(['saturday']);
    setActIsRecurring(true);
    setActDetailedSchedule('');
    setActTime('10:00');
    setActCapacity('40');
    setActImage('');
    setActImageError('');
    if (activityImageInputRef.current) activityImageInputRef.current.value = '';
    setActConditions('');
    setActDeadline(deadlineInput);
    setActDetailedProgram('');
    setActProgramSections([]);
    setActAdditionalDetails('');
    setActEditReason('');
    setActFieldErrors({});
    setActFormError(null);
    setActPubStatusChoice(defaultPubStatus === 'draft' ? 'draft' : 'pending_approval');
    setModalMode('activity');
  };

  const openEditActivityModal = (act: ClubActivity) => {
    const [rawStart = '', rawEnd = ''] = (act.dateRange || '').split(' - ');
    const toInputDate = (val: string) => val.trim().replace(/\//g, '-');
    const scheduleStr = isAr ? act.schedule.ar : act.schedule.en;
    const timeMatch = scheduleStr.match(/(\d{1,2}:\d{2})/);
    const cleanScheduleLabel = scheduleStr
      .replace(/[•·-]?\s*\d{1,2}:\d{2}/, '')
      .trim();
    const parsedDays =
      act.scheduleDays && act.scheduleDays.length > 0
        ? act.scheduleDays
        : parseDaysFromScheduleText(scheduleStr);
    const parsedAge = parseAgeBoundsFromLabel(
      act.ageGroup ? (isAr ? act.ageGroup.ar : act.ageGroup.en) : ''
    );

    setEditingActivity(act);
    setNewTitle(isAr ? act.title.ar : act.title.en);
    setNewDesc(isAr ? act.description.ar : act.description.en);
    setNewCategory(act.category);
    setActLocation(isAr ? act.location.ar : act.location.en);
    setActMinAge(
      act.minAge !== undefined
        ? String(act.minAge)
        : parsedAge.minAge !== undefined
          ? String(parsedAge.minAge)
          : ''
    );
    setActMaxAge(
      act.maxAge !== undefined
        ? String(act.maxAge)
        : parsedAge.maxAge !== undefined
          ? String(parsedAge.maxAge)
          : ''
    );
    setActStartDate(act.startDate || toInputDate(rawStart) || new Date().toISOString().slice(0, 10));
    setActEndDate(
      act.endDate || toInputDate(rawEnd || rawStart) || new Date().toISOString().slice(0, 10)
    );
    setActScheduleDays(parsedDays);
    setActIsRecurring(
      typeof act.isRecurring === 'boolean'
        ? act.isRecurring
        : scheduleStr.includes('كل') || /every/i.test(scheduleStr)
    );
    setActDayLabel(parsedDays.length === 0 ? cleanScheduleLabel : '');
    setActDetailedSchedule(
      act.detailedSchedule ? (isAr ? act.detailedSchedule.ar : act.detailedSchedule.en) : ''
    );
    setActTime(act.scheduleTime || (timeMatch ? timeMatch[1].padStart(5, '0') : '10:00'));
    setActCapacity(String(act.capacity));
    setActImage(act.image || '');
    setActImageError('');
    if (activityImageInputRef.current) activityImageInputRef.current.value = '';
    setActConditions(act.conditions ? (isAr ? act.conditions.ar : act.conditions.en) : '');
    setActDeadline(toInputDate(act.registrationDeadline || '') || '');
    setActDetailedProgram(
      act.detailedProgram ? (isAr ? act.detailedProgram.ar : act.detailedProgram.en) : ''
    );
    setActProgramSections(
      act.programSections ? act.programSections.map((sec) => ({ ...sec })) : []
    );
    setActAdditionalDetails(
      act.additionalDetails ? (isAr ? act.additionalDetails.ar : act.additionalDetails.en) : ''
    );
    setActEditReason('');
    setActFieldErrors({});
    setActFormError(null);
    setModalMode('edit-activity');
  };

  const handleConfirmDeleteActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTargetActivity) return;

    const isDraftOrDeclined =
      deleteTargetActivity.publicationStatus === 'draft' ||
      deleteTargetActivity.publicationStatus === 'rejected';

    if ((activeRole === 'admin' || isDraftOrDeclined) && onDirectDeleteActivity) {
      const res = await onDirectDeleteActivity(deleteTargetActivity.id);
      if (res && !res.ok) {
        showFeedback(
          (isAr ? res.errorAr : res.errorEn) ||
            (isAr ? 'تعذر حذف النشاط.' : 'Could not delete activity.')
        );
        setDeleteTargetActivity(null);
        setDeleteReason('');
        return;
      }
      showFeedback(
        isAr
          ? `تم حذف "${deleteTargetActivity.title.ar}" بنجاح.`
          : `Activity "${deleteTargetActivity.title.en}" deleted.`
      );
    } else if (onRequestDeleteActivity) {
      onRequestDeleteActivity(deleteTargetActivity, deleteReason);
      showFeedback(
        isAr
          ? 'تم إرسال طلب حذف النشاط إلى مدير الموقع، ولن يُحذف إلا بعد الموافقة.'
          : 'Delete request sent to Site Manager. Activity remains live until approved.'
      );
    }
    setDeleteTargetActivity(null);
    setDeleteReason('');
  };

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (modalMode === 'news') {
      if (!newTitle.trim()) return;
      const formattedDate = new Date().toLocaleDateString(isAr ? 'ar-DZ' : 'en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      onPublishNews({
        category: 'general',
        categoryLabel: { ar: 'أخبار عامة', en: 'General News' },
        title: { ar: newTitle.trim(), en: newTitle.trim() },
        summary: {
          ar: newDesc.trim() || newTitle.trim(),
          en: newDesc.trim() || newTitle.trim(),
        },
        body: [
          {
            ar: newDesc.trim() || newTitle.trim(),
            en: newDesc.trim() || newTitle.trim(),
          },
        ],
        quote: {
          ar: '« نصنع الحاضر... ونترك إرث المستقبل »',
          en: '"Shaping the Present... Leaving Future Legacy"',
        },
        date: { ar: formattedDate, en: formattedDate },
        author: { ar: 'إدارة النادي', en: 'Club Administration' },
        image: IMAGES.workshopSeminar,
        gallery: [IMAGES.workshopSeminar, IMAGES.clubBuilding, IMAGES.techAward, IMAGES.outdoorTeam],
      });
      showFeedback(isAr ? 'تم نشر الخبر بنجاح!' : 'News published successfully!');
    } else if (modalMode === 'activity' || modalMode === 'edit-activity') {
      if (isSubmittingActivity) return;
      const resolvedImage = actImage || '';
      const validation = validateActivityFormInput(
        {
          title: newTitle,
          category: newCategory,
          description: newDesc,
          location: actLocation,
          image: resolvedImage,
          minAge: actMinAge,
          maxAge: actMaxAge,
          capacity: actCapacity,
          registrationDeadline: actDeadline,
          startDate: actStartDate,
          endDate: actEndDate,
          scheduleDays: actScheduleDays,
          scheduleDayLabel: actDayLabel,
          scheduleTime: actTime,
          isRecurring: actIsRecurring,
          detailedSchedule: actDetailedSchedule,
        },
        isAr
      );

      if (!validation.valid) {
        setActFieldErrors(validation.fieldErrors);
        setActFormError(
          (isAr ? validation.firstErrorAr : validation.firstErrorEn) ||
            (isAr ? 'يرجى مراجعة الحقول المطلوبة.' : 'Please review required fields.')
        );
        return;
      }

      setActFieldErrors({});
      setActFormError(null);

      const cleanStart = actStartDate.trim();
      const cleanEnd = actEndDate.trim() || cleanStart;
      const dateRange = `${cleanStart.replace(/-/g, '/')} - ${cleanEnd.replace(/-/g, '/')}`;
      const schedule = formatScheduleBilingual({
        days: actScheduleDays,
        time: actTime,
        isRecurring: actIsRecurring,
        customDayLabel: actDayLabel,
      });
      const minAgeNum = actMinAge.trim() ? Number(actMinAge.trim()) : undefined;
      const maxAgeNum = actMaxAge.trim() ? Number(actMaxAge.trim()) : undefined;
      const ageGroup = formatAgeRangeBilingual(minAgeNum, maxAgeNum);
      const cleanCapacity = Math.round(Number(actCapacity));
      const cleanConditions = actConditions.trim();
      const cleanDeadline = actDeadline.trim() ? actDeadline.trim().replace(/-/g, '/') : undefined;
      const cleanProgram = actDetailedProgram.trim();
      const cleanDetailedSchedule = actDetailedSchedule.trim();
      const cleanAdditional = actAdditionalDetails.trim();
      const cleanSections = actProgramSections
        .map((sec, idx) => ({
          id: sec.id || `sec-${idx + 1}`,
          title: sec.title.trim(),
          timing: sec.timing?.trim() || undefined,
          details: sec.details?.trim() || undefined,
        }))
        .filter((sec) => sec.title || sec.details)
        .map((sec) => ({ ...sec, title: sec.title || sec.details || '' }));

      // Always bind newly created activities to the authenticated creator (Admin or Organizer).
      const resolvedSupervisorName = (effectiveFullName || effectiveEmail || '').trim() || 'مشرف النشاط';
      const resolvedSupervisorEmail = effectiveEmail || undefined;
      const resolvedOrganizerId = currentUser?.id || null;

      setIsSubmittingActivity(true);
      try {
        if (modalMode === 'activity') {
          const pubStatus: ActivityPublicationStatus =
            activeRole === 'supervisor' ? actPubStatusChoice : 'published';
          const res = await onAddActivity({
            organizerId: resolvedOrganizerId,
            category: newCategory,
            title: { ar: newTitle.trim(), en: newTitle.trim() },
            description: { ar: newDesc.trim(), en: newDesc.trim() },
            schedule,
            scheduleDays: actScheduleDays.length > 0 ? actScheduleDays : undefined,
            scheduleTime: actTime.trim(),
            isRecurring: actIsRecurring,
            detailedSchedule: cleanDetailedSchedule
              ? { ar: cleanDetailedSchedule, en: cleanDetailedSchedule }
              : undefined,
            startDate: cleanStart,
            endDate: cleanEnd,
            dateRange,
            minAge: minAgeNum,
            maxAge: maxAgeNum,
            ageGroup,
            supervisor: { ar: resolvedSupervisorName, en: resolvedSupervisorName },
            supervisorEmail: resolvedSupervisorEmail,
            capacity: cleanCapacity,
            image: resolvedImage,
            location: { ar: actLocation.trim(), en: actLocation.trim() },
            conditions: cleanConditions ? { ar: cleanConditions, en: cleanConditions } : undefined,
            registrationDeadline: cleanDeadline,
            detailedProgram: cleanProgram ? { ar: cleanProgram, en: cleanProgram } : undefined,
            programSections: cleanSections.length > 0 ? cleanSections : undefined,
            additionalDetails: cleanAdditional
              ? { ar: cleanAdditional, en: cleanAdditional }
              : undefined,
            status: 'active',
            publicationStatus: pubStatus,
          });
          if (res && !res.ok) {
            setActFormError(
              (isAr ? res.errorAr : res.errorEn) ||
                (isAr ? 'تعذر حفظ النشاط في قاعدة البيانات.' : 'Could not save activity.')
            );
            return;
          }
          showFeedback(
            pubStatus === 'draft'
              ? isAr
                ? 'تم حفظ النشاط كمسودة في قسم المسودات.'
                : 'Activity saved to Drafts.'
              : pubStatus === 'pending_approval'
                ? isAr
                  ? 'تم إرسال النشاط الجديد بانتظار موافقة مدير الموقع للنشر.'
                  : 'New activity submitted for Site Manager approval.'
                : isAr
                  ? 'تمت إضافة النشاط ونشره بنجاح!'
                  : 'Activity created and published!'
          );
        } else if (editingActivity) {
          const proposedChanges: ActivityProposedChanges = {
            title: {
              ar: isAr ? newTitle.trim() : newTitle.trim() || editingActivity.title.ar,
              en: isAr ? newTitle.trim() || editingActivity.title.en : newTitle.trim(),
            },
            category: newCategory,
            description: {
              ar: newDesc.trim(),
              en: newDesc.trim(),
            },
            schedule,
            scheduleDays: actScheduleDays.length > 0 ? actScheduleDays : undefined,
            scheduleTime: actTime.trim(),
            isRecurring: actIsRecurring,
            detailedSchedule: cleanDetailedSchedule
              ? { ar: cleanDetailedSchedule, en: cleanDetailedSchedule }
              : undefined,
            startDate: cleanStart,
            endDate: cleanEnd,
            dateRange,
            minAge: minAgeNum,
            maxAge: maxAgeNum,
            ageGroup,
            location: { ar: actLocation.trim(), en: actLocation.trim() },
            capacity: cleanCapacity,
            image: resolvedImage,
            conditions: cleanConditions ? { ar: cleanConditions, en: cleanConditions } : undefined,
            registrationDeadline: cleanDeadline,
            detailedProgram: cleanProgram ? { ar: cleanProgram, en: cleanProgram } : undefined,
            programSections: cleanSections.length > 0 ? cleanSections : undefined,
            additionalDetails: cleanAdditional
              ? { ar: cleanAdditional, en: cleanAdditional }
              : undefined,
          };

          const isDraftOrDeclined =
            editingActivity.publicationStatus === 'draft' ||
            editingActivity.publicationStatus === 'rejected';

          if ((activeRole === 'admin' || isDraftOrDeclined) && onDirectUpdateActivity) {
            const res = await onDirectUpdateActivity(editingActivity.id, proposedChanges);
            if (res && !res.ok) {
              setActFormError(
                (isAr ? res.errorAr : res.errorEn) ||
                  (isAr ? 'تعذر تحديث النشاط في قاعدة البيانات.' : 'Could not update activity.')
              );
              return;
            }
            showFeedback(
              isDraftOrDeclined && activeRole === 'supervisor'
                ? isAr
                  ? 'تم تحديث المسودة بنجاح.'
                  : 'Draft updated successfully.'
                : isAr
                  ? 'تم تحديث بيانات النشاط وحفظها في قاعدة البيانات.'
                  : 'Activity updated and saved successfully.'
            );
          } else if (onRequestEditActivity) {
            onRequestEditActivity(editingActivity.id, proposedChanges, actEditReason);
            showFeedback(
              isAr
                ? 'تم إرسال طلب تعديل النشاط إلى مدير الموقع؛ يبقى النشاط المنشور كما هو حتى تتم الموافقة.'
                : 'Edit request submitted to Site Manager; the published activity stays unchanged until approved.'
            );
          }
        }
      } finally {
        setIsSubmittingActivity(false);
      }
    } else if (modalMode === 'member') {
      if (!newTitle.trim() || !newMemberEmail.trim()) return;
      await onAddMember({
        name: { ar: newTitle.trim(), en: newTitle.trim() },
        email: newMemberEmail.trim(),
        role: newMemberRole,
        committee: { ar: 'اللجنة الثقافية', en: 'Cultural Committee' },
        gender: 'male',
        initialPassword: newMemberPassword.trim() || undefined,
      });
      showFeedback(isAr ? 'تمت إضافة العضو بنجاح!' : 'Member added successfully!');
    }

    setNewTitle('');
    setNewDesc('');
    setNewMemberEmail('');
    setNewMemberPassword('');
    setEditingActivity(null);
    setActEditReason('');
    setActConditions('');
    setActDeadline('');
    setActDetailedProgram('');
    setActDetailedSchedule('');
    setActProgramSections([]);
    setActAdditionalDetails('');
    setActFieldErrors({});
    setActFormError(null);
    setModalMode(null);
  };

  // Supervised activities strictly scoped to the active organizer UUID or email
  const supervisedActivities = useMemo(() => {
    const emailLower = effectiveEmail.trim().toLowerCase();
    const uid = currentUser?.id?.trim();
    if (!emailLower && !uid) return [];
    return activities.filter(
      (a) =>
        (Boolean(uid) && a.organizerId === uid) ||
        (Boolean(a.supervisorEmail) && a.supervisorEmail!.trim().toLowerCase() === emailLower)
    );
  }, [activities, effectiveEmail, currentUser?.id]);

  // Member requests strictly isolated to the signed-in user
  const myMemberRequests = useMemo(
    () => getMemberScopedRequests(requests, currentUser, effectiveEmail),
    [requests, currentUser, effectiveEmail]
  );

  const supervisedActivityIds = useMemo(
    () => new Set(supervisedActivities.map((a) => a.id)),
    [supervisedActivities]
  );

  // Pending edit / delete requests indexed by activityId
  const pendingEditByActivityId = useMemo(() => {
    const map = new Map<string, EnrollmentRequest>();
    requests.forEach((r) => {
      if (r.requestType === 'edit_activity' && r.status === 'pending' && !map.has(r.activityId)) {
        map.set(r.activityId, r);
      }
    });
    return map;
  }, [requests]);

  const pendingDeleteByActivityId = useMemo(() => {
    const map = new Map<string, EnrollmentRequest>();
    requests.forEach((r) => {
      if (r.requestType === 'delete_activity' && r.status === 'pending' && !map.has(r.activityId)) {
        map.set(r.activityId, r);
      }
    });
    return map;
  }, [requests]);

  // Enrollment requests strictly for activities supervised by this organizer
  const supervisorEnrollmentRequests = useMemo(
    () =>
      requests.filter(
        (r) =>
          (!r.requestType || r.requestType === 'enrollment') &&
          supervisedActivityIds.has(r.activityId)
      ),
    [requests, supervisedActivityIds]
  );

  // Activity edit/delete requests submitted by this supervisor (awaiting Site Manager approval)
  const supervisorChangeRequests = useMemo(() => {
    const emailLower = effectiveEmail.toLowerCase();
    return requests.filter(
      (r) =>
        (r.requestType === 'edit_activity' || r.requestType === 'delete_activity') &&
        (!r.email || r.email.toLowerCase() === emailLower)
    );
  }, [requests, effectiveEmail]);

  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const supervisorPendingCount = supervisorEnrollmentRequests.filter(
    (r) => r.status === 'pending'
  ).length;
  const enrolledActivities = activities.filter((a) => enrolledActivityIds.includes(a.id));
  const activeActivitiesCount = activities.filter((a) => a.status === 'active').length;
  const supervisedActiveCount = supervisedActivities.filter((a) => a.status === 'active').length;
  const supervisedTotalParticipants = supervisedActivities.reduce(
    (sum, a) => sum + a.participantsCount,
    0
  );
  const supervisedTotalCapacity = supervisedActivities.reduce((sum, a) => sum + a.capacity, 0);
  const supervisedAvailableSeats = Math.max(0, supervisedTotalCapacity - supervisedTotalParticipants);

  const totalParticipants = activities.reduce((sum, a) => sum + a.participantsCount, 0);
  const totalCapacity = activities.reduce((sum, a) => sum + a.capacity, 0);
  const participationRate =
    totalCapacity > 0 ? Math.round((totalParticipants / totalCapacity) * 100) : 0;

  const visibleRequestsPool =
    activeRole === 'supervisor' ? supervisorEnrollmentRequests : requests;

  const filteredRequests = useMemo(() => {
    const q = requestSearch.trim().toLowerCase();
    return visibleRequestsPool.filter((req) => {
      const statusOk = requestStatusFilter === 'all' || req.status === requestStatusFilter;
      if (!statusOk) return false;
      if (!q) return true;
      const applicant = (isAr ? req.applicantName.ar : req.applicantName.en).toLowerCase();
      const activity = (isAr ? req.activityTitle.ar : req.activityTitle.en).toLowerCase();
      return applicant.includes(q) || activity.includes(q);
    });
  }, [visibleRequestsPool, requestStatusFilter, requestSearch, isAr]);

  const filteredSupervisorParticipants = useMemo(() => {
    const q = participantSearch.trim().toLowerCase();
    return supervisorEnrollmentRequests.filter((req) => {
      if (participantActivityFilter !== 'all' && req.activityId !== participantActivityFilter) {
        return false;
      }
      if (participantStatusFilter !== 'all' && req.status !== participantStatusFilter) {
        return false;
      }
      if (!q) return true;
      const name = (isAr ? req.applicantName.ar : req.applicantName.en).toLowerCase();
      const activity = (isAr ? req.activityTitle.ar : req.activityTitle.en).toLowerCase();
      const email = (req.email || '').toLowerCase();
      const phone = (req.phone || '').toLowerCase();
      return (
        name.includes(q) ||
        activity.includes(q) ||
        email.includes(q) ||
        phone.includes(q)
      );
    });
  }, [
    supervisorEnrollmentRequests,
    participantActivityFilter,
    participantStatusFilter,
    participantSearch,
    isAr,
  ]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) => {
      const name = (isAr ? m.name.ar : m.name.en).toLowerCase();
      const committee = (isAr ? m.committee.ar : m.committee.en).toLowerCase();
      return name.includes(q) || committee.includes(q) || m.email.toLowerCase().includes(q);
    });
  }, [members, memberSearch, isAr]);

  // Notifications filtered for activeRole ('member' or 'supervisor')
  const roleNotifications = useMemo(
    () => getMemberScopedNotifications(notifications, activeRole, effectiveEmail),
    [notifications, activeRole, effectiveEmail]
  );

  const unreadRoleNotificationsCount = useMemo(
    () => roleNotifications.filter((n) => !n.read).length,
    [roleNotifications]
  );

  const readRoleNotificationsCount = useMemo(
    () => roleNotifications.filter((n) => n.read).length,
    [roleNotifications]
  );

  const filteredRoleNotifications = useMemo(() => {
    return roleNotifications.filter((n) => {
      const catOk = notifCategoryFilter === 'all' || n.category === notifCategoryFilter;
      if (!catOk) return false;
      if (notifReadFilter === 'unread') return !n.read;
      if (notifReadFilter === 'read') return n.read;
      return true;
    });
  }, [roleNotifications, notifCategoryFilter, notifReadFilter]);

  const notificationCategoryChips = useMemo(() => {
    if (activeRole === 'member') {
      return [
        { id: 'all' as const, ar: 'كل الإشعارات', en: 'All' },
        { id: 'organizer_approval' as const, ar: 'اعتماد تنظيم نشاط', en: 'Organizer Approval' },
        { id: 'registration_confirmed' as const, ar: 'تأكيد التسجيل', en: 'Registration Confirmed' },
        { id: 'club_announcement' as const, ar: 'إعلانات النادي الجديدة', en: 'Club Announcements' },
        { id: 'activity_invitation' as const, ar: 'دعوات المشاركة', en: 'Activity Invitations' },
        { id: 'admin_message' as const, ar: 'رسائل إدارة النادي', en: 'Admin Messages' },
        { id: 'membership_renewal' as const, ar: 'تنبيهات تجديد العضوية', en: 'Membership Renewal' },
      ];
    }
    return [
      { id: 'all' as const, ar: 'كل الإشعارات', en: 'All' },
      { id: 'proposal_approved' as const, ar: 'قبول نشاط مقترح', en: 'Approved Proposals' },
      { id: 'activity_participants' as const, ar: 'المشاركون في النشاط', en: 'Activity Participants' },
      { id: 'event_registration' as const, ar: 'تأكيد التسجيل في الفعاليات', en: 'Event Registrations' },
      { id: 'club_announcement' as const, ar: 'إعلانات النادي الجديدة', en: 'Club Announcements' },
      { id: 'management_invitation' as const, ar: 'دعوات إدارة الأنشطة', en: 'Management Invitations' },
      { id: 'admin_message' as const, ar: 'رسائل إدارة النادي', en: 'Admin Messages' },
      { id: 'membership_renewal' as const, ar: 'تنبيهات تجديد العضوية', en: 'Membership Renewal' },
    ];
  }, [activeRole]);

  // Participation & Organization Certificates (Member + Supervisor ONLY, verified strictly from confirmed attendance / accredited snapshots)
  const earnedCertificates = useMemo<ParticipationCertificate[]>(
    () =>
      computeEarnedCertificates({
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
      }),
    [
      activeRole,
      activities,
      supervisedActivities,
      enrolledActivities,
      myMemberRequests,
      currentUser,
      effectiveEmail,
      effectiveFullName,
      effectiveJoinedDate,
      authUsers,
      members,
      certificateApprovals,
      certificateSnapshots,
      customCertificates,
      language,
    ]
  );

  const supervisorCheckedInCount = useMemo(
    () => supervisorEnrollmentRequests.filter((r) => r.checkedInToday).length,
    [supervisorEnrollmentRequests]
  );

  const supervisorSentMessages = useMemo(
    () => participantMessages.filter((m) => supervisedActivityIds.has(m.activityId)),
    [participantMessages, supervisedActivityIds]
  );

  const openMessageModal = (
    type: 'message' | 'reminder',
    activityId?: string,
    recipientEmail?: string,
    recipientName?: BilingualText
  ) => {
    const targetActId =
      activityId ||
      (participantActivityFilter !== 'all'
        ? participantActivityFilter
        : supervisedActivities[0]?.id || '');
    const act = activities.find((a) => a.id === targetActId) || supervisedActivities[0];
    setMsgType(type);
    setMsgActivityId(act?.id || targetActId);
    setMsgRecipientEmail(recipientEmail || 'all');
    setMsgRecipientName(recipientName);
    if (act && type === 'reminder') {
      setMsgSubject(
        isAr
          ? `تذكير بموعد نشاط: ${act.title.ar}`
          : `Activity Reminder: ${act.title.en}`
      );
      setMsgBody(
        isAr
          ? `نذكّركم بأن نشاط "${act.title.ar}" سيُقام في ${act.location.ar} (${act.schedule.ar} • ${act.dateRange}). يرجى الحضور قبل الموعد بـ 15 دقيقة.`
          : `Friendly reminder: "${act.title.en}" takes place at ${act.location.en} (${act.schedule.en} • ${act.dateRange}). Please arrive 15 minutes early.`
      );
    } else if (act) {
      setMsgSubject(
        isAr ? `رسالة حول نشاط: ${act.title.ar}` : `Update: ${act.title.en}`
      );
      setMsgBody('');
    } else {
      setMsgSubject('');
      setMsgBody('');
    }
    setMessageModalOpen(true);
  };

  const handleSendMsgSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgSubject.trim() || !msgBody.trim() || !msgActivityId) return;
    const act = activities.find((a) => a.id === msgActivityId);
    if (!act) return;

    if (onSendParticipantMessage) {
      onSendParticipantMessage({
        activityId: act.id,
        activityTitle: act.title,
        recipientEmail: msgRecipientEmail === 'all' ? undefined : msgRecipientEmail,
        recipientName: msgRecipientEmail === 'all' ? undefined : msgRecipientName,
        type: msgType,
        subject: msgSubject,
        body: msgBody,
        senderName: effectiveFullName,
      });
    }
    setMessageModalOpen(false);
    setMsgSubject('');
    setMsgBody('');
    showFeedback(
      msgType === 'reminder'
        ? isAr
          ? 'تم إرسال التذكير للمشاركين وإضافته إلى إشعاراتهم.'
          : 'Pre-event reminder sent and delivered to participants.'
        : isAr
          ? 'تم إرسال الرسالة بنجاح إلى المشاركين.'
          : 'Message sent to participants.'
    );
  };

  const handleExportParticipantsCsv = () => {
    const headers = isAr
      ? [
          'الاسم الكامل',
          'النشاط',
          'البريد الإلكتروني',
          'رقم الهاتف',
          'العمر',
          'المستوى الدراسي',
          'حالة التسجيل',
          'تأكيد الحضور',
          'الحضور يوم النشاط',
          'وقت الحضور',
          'تاريخ التسجيل',
        ]
      : [
          'Full Name',
          'Activity',
          'Email',
          'Phone',
          'Age',
          'Education',
          'Status',
          'Attendance Confirmed',
          'Day Check-In',
          'Check-In Time',
          'Registration Date',
        ];

    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;

    const rows = filteredSupervisorParticipants.map((p) => [
      isAr ? p.applicantName.ar : p.applicantName.en,
      isAr ? p.activityTitle.ar : p.activityTitle.en,
      p.email || '',
      p.phone || '',
      p.age || '',
      p.educationStage || '',
      p.status === 'approved'
        ? isAr
          ? 'مقبول'
          : 'Approved'
        : p.status === 'waitlisted'
          ? isAr
            ? 'قائمة انتظار'
            : 'Waitlisted'
          : p.status === 'pending'
            ? isAr
              ? 'قيد المراجعة'
              : 'Pending'
            : isAr
              ? 'مرفوض'
              : 'Rejected',
      p.attendanceConfirmed ? (isAr ? 'مؤكد' : 'Confirmed') : isAr ? 'غير مؤكد' : 'Pending',
      p.checkedInToday ? (isAr ? 'حضر' : 'Checked In') : isAr ? 'لم يسجل' : 'Not Checked In',
      p.checkedInAt || '',
      p.date,
    ]);

    const csvContent =
      '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `erth-participants-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showFeedback(
      isAr
        ? `تم تصدير قائمة المشاركين (${filteredSupervisorParticipants.length}) بصيغة CSV.`
        : `Exported ${filteredSupervisorParticipants.length} participants to CSV.`
    );
  };

  const isMemberPortal = activeRole === 'member';
  const pendingMembershipAppsCount = membershipApplications.filter(
    (a) => a.status === 'pending'
  ).length;
  const adminPendingApprovalsCount =
    activities.filter((a) => a.publicationStatus === 'pending_approval').length + pendingCount;
  const upcomingAvailableActivities = activities.filter(
    (a) =>
      (!a.publicationStatus || a.publicationStatus === 'published') &&
      !enrolledActivityIds.includes(a.id) &&
      a.status !== 'closed'
  );
  const memberPendingRequestsCount = myMemberRequests.filter((r) => r.status === 'pending').length;

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-10 space-y-5">
      {/* Portal Header Banner (Sandbox persona switcher appears ONLY in isolated Sandbox Mode) */}
      <div
        className={`rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          isMemberPortal ? 'erth-member-surface' : 'erth-glass'
        } ${portalRevealing ? 'erth-account-stagger-1' : ''}`}
      >
        <div className="flex items-center gap-3">
          <motion.button
            type="button"
            whileTap={tactileTap}
            onClick={handleGoBackStep}
            className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
              isMemberPortal
                ? 'border-sky-300/25 bg-[#082b54]/70 hover:border-[#f97316] text-white'
                : 'border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-white/5 hover:border-[#f97316] text-[#08203a] dark:text-sky-100'
            }`}
          >
            {isAr ? (
              <ArrowRight className="w-4 h-4 text-[#fb923c]" />
            ) : (
              <ArrowLeft className="w-4 h-4 text-[#fb923c]" />
            )}
            <span>{isAr ? 'رجوع' : 'Back'}</span>
          </motion.button>
          <ErthLogo size="sm" />
          <div>
            <h1
              className={`font-display font-bold text-base sm:text-lg ${
                isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
              }`}
            >
              {isSandboxMode
                ? isAr
                  ? 'بيئة الاختبار المعزولة — نادي إرث [تجريبي]'
                  : 'Isolated Test Sandbox — Erth Club [TEST]'
                : `${effectiveRoleLabel} — ${isAr ? 'نادي إرث' : 'Erth Club'}`}
            </h1>
            <p
              className={`text-xs ${
                isMemberPortal ? 'text-sky-100/75' : 'text-slate-500 dark:text-sky-100/70'
              }`}
            >
              {isSandboxMode
                ? isAr
                  ? 'تبديل الشخصيات هنا مخصص لاختبار الصلاحيات ومسارات القبول والرفض ببيانات تجريبية معزولة'
                  : 'Persona switching here is strictly for testing RBAC and approval gates with isolated mock data'
                : isAr
                  ? 'تُحدّد الصلاحيات تلقائياً من حسابك المعتمد في نادي إرث'
                  : 'Dashboard permissions are enforced automatically from your verified account role'}
            </p>
          </div>
        </div>

        {isSandboxMode ? (
          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl border ${
                isMemberPortal
                  ? 'bg-[#021124]/80 border-amber-400/35'
                  : 'bg-white/70 dark:bg-[#021327]/55 border-amber-400/35'
              }`}
            >
              {SANDBOX_PERSONAS.filter(
                (p) => p.user.role === 'member' || p.user.role === 'organizer' || p.user.role === 'admin'
              ).map((persona) => {
                const personaUiRole: AccountRole =
                  persona.user.role === 'admin'
                    ? 'admin'
                    : persona.user.role === 'organizer'
                      ? 'supervisor'
                      : 'member';
                const active = sandboxPersonaId
                  ? sandboxPersonaId === persona.id
                  : activeRole === personaUiRole;
                return (
                  <motion.button
                    key={persona.id}
                    type="button"
                    whileTap={tactileTap}
                    onClick={() => {
                      if (onSwitchSandboxPersona) {
                        onSwitchSandboxPersona(persona.id);
                      } else {
                        switchRole(personaUiRole);
                      }
                      setTabHistory([]);
                      setSidebarTabState('overview');
                    }}
                    className={`relative px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'text-white'
                        : isMemberPortal
                          ? 'text-sky-100/80 hover:text-[#fb923c]'
                          : 'text-slate-700 dark:text-sky-100/80 hover:text-[#f97316] dark:hover:text-[#fb923c]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="erth-account-role-pill"
                        transition={ERTH_SPRING}
                        className="absolute inset-0 rounded-lg bg-gradient-to-l from-[#f97316] to-[#ea580c] shadow-sm"
                      />
                    )}
                    <FlaskConical className="relative z-10 w-3 h-3" />
                    <span className="relative z-10">{isAr ? persona.badgeAr : persona.badgeEn}</span>
                  </motion.button>
                );
              })}
            </div>
            {onExitSandbox && (
              <button
                type="button"
                onClick={onExitSandbox}
                className="px-3 py-2 rounded-xl border border-rose-400/35 bg-rose-500/15 text-rose-600 dark:text-rose-200 text-xs font-bold cursor-pointer"
              >
                {isAr ? 'خروج من التجريبي' : 'Exit Sandbox'}
              </button>
            )}
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-emerald-400/30 bg-emerald-500/12 text-xs font-bold text-emerald-700 dark:text-emerald-200 self-start md:self-center">
            <Shield className="w-4 h-4 shrink-0" />
            <span>
              {isAr ? `الدور المعتمد: ${effectiveRoleLabel}` : `Verified Role: ${effectiveRoleLabel}`}
            </span>
          </div>
        )}
      </div>

      <NoticeBanner
        show={Boolean(feedbackBanner)}
        variant="success"
        className={isMemberPortal ? '!bg-[#06274e] !border-emerald-400/45 !text-emerald-200' : ''}
      >
        {feedbackBanner}
      </NoticeBanner>

      {/* Main Dashboard Layout: Sidebar + Workspace */}
      <div
        className={
          isMemberPortal
            ? 'flex flex-col lg:flex-row gap-5 items-start'
            : 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'
        }
      >
        {/* Role Sidebar */}
        {isMemberPortal ? (
          <>
            {/* Mobile Horizontal Scrollable Member Tab Bar */}
            <nav
              aria-label={isAr ? 'تنقل حساب العضو' : 'Member account navigation'}
              className="lg:hidden w-full rounded-2xl erth-member-surface p-2 flex items-center gap-1.5 overflow-x-auto"
            >
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                const active = sidebarTab === item.id;
                const showBadge =
                  item.id === 'notifications' && unreadRoleNotificationsCount > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setSidebarTab(item.id)}
                    className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-gradient-to-l from-[#f97316] to-[#ea580c] text-white shadow-sm'
                        : 'text-sky-100/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{isAr ? item.ar : item.en}</span>
                    {showBadge && (
                      <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-white text-[#ea580c] text-[10px] font-extrabold inline-flex items-center justify-center tabular-nums">
                        {unreadRoleNotificationsCount}
                      </span>
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => (onSignOut ? onSignOut() : onNavigate('home'))}
                className="shrink-0 px-3 py-2 rounded-xl text-xs font-semibold text-red-200 hover:bg-red-500/20 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
              </button>
            </nav>

            {/* Desktop Member Collapsible Sidebar */}
            <aside
              aria-label={isAr ? 'القائمة الجانبية للعضو' : 'Member sidebar'}
              className={`hidden lg:flex flex-col justify-between rounded-2xl erth-member-surface p-3 shrink-0 transition-all duration-300 sticky top-24 ${
                sidebarCollapsed ? 'w-[78px]' : 'w-[265px]'
              } ${portalRevealing ? 'erth-account-stagger-2' : ''}`}
            >
              <div>
                <div
                  className={`flex items-center ${
                    sidebarCollapsed ? 'justify-center' : 'justify-between px-2'
                  } pb-3 mb-2 border-b border-sky-300/20`}
                >
                  {!sidebarCollapsed && (
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold tracking-wide text-[#38bdf8] block">
                        {isAr ? 'حساب العضو' : 'MEMBER PORTAL'}
                      </span>
                      <span className="text-xs font-bold text-white truncate block">
                        {effectiveFullName}
                      </span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setSidebarCollapsed((prev) => !prev)}
                    aria-label={
                      sidebarCollapsed
                        ? isAr
                          ? 'توسيع القائمة الجانبية'
                          : 'Expand sidebar'
                        : isAr
                          ? 'طي القائمة الجانبية'
                          : 'Collapse sidebar'
                    }
                    title={
                      sidebarCollapsed
                        ? isAr
                          ? 'توسيع القائمة'
                          : 'Expand'
                        : isAr
                          ? 'طي القائمة'
                          : 'Collapse'
                    }
                    className="w-8 h-8 rounded-lg border border-sky-300/25 bg-[#082b54]/70 hover:border-[#fb923c] text-sky-100 hover:text-[#fb923c] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    {sidebarCollapsed ? (
                      <PanelLeftOpen className="w-4 h-4" />
                    ) : (
                      <PanelLeftClose className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <nav className="space-y-1.5">
                  {sidebarItems.map((item) => {
                    const Icon = item.icon;
                    const active = sidebarTab === item.id;
                    const showBadge =
                      item.id === 'notifications' && unreadRoleNotificationsCount > 0;
                    const label = isAr ? item.ar : item.en;
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        whileTap={tactileTap}
                        aria-current={active ? 'page' : undefined}
                        title={sidebarCollapsed ? label : undefined}
                        onClick={() => setSidebarTab(item.id)}
                        className={`relative w-full ${
                          sidebarCollapsed ? 'px-0 justify-center' : 'px-3.5 justify-between'
                        } py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'text-white'
                            : 'text-sky-100/80 hover:bg-[#082b54]/60 hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="erth-member-sidebar-pill"
                            transition={ERTH_SPRING}
                            className="absolute inset-0 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] shadow-[0_6px_18px_rgba(249,115,22,0.34)] border border-[#fb923c]/50"
                          />
                        )}
                        <span className="relative z-10 flex items-center gap-3 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              active ? 'text-white' : 'text-[#38bdf8]'
                            }`}
                          />
                          {!sidebarCollapsed && <span className="truncate">{label}</span>}
                        </span>
                        {showBadge && !sidebarCollapsed && (
                          <span
                            className={`relative z-10 min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-extrabold inline-flex items-center justify-center tabular-nums ${
                              active
                                ? 'bg-white text-[#ea580c]'
                                : 'bg-[#f97316] text-white'
                            }`}
                          >
                            {unreadRoleNotificationsCount}
                          </span>
                        )}
                        {showBadge && sidebarCollapsed && (
                          <span className="absolute top-1.5 right-2.5 w-2 h-2 rounded-full bg-[#fb923c]" />
                        )}
                      </motion.button>
                    );
                  })}
                </nav>
              </div>

              <div className="mt-6 pt-3 border-t border-sky-300/20">
                <button
                  type="button"
                  title={sidebarCollapsed ? (isAr ? 'تسجيل الخروج' : 'Sign Out') : undefined}
                  onClick={() => (onSignOut ? onSignOut() : onNavigate('home'))}
                  className={`w-full ${
                    sidebarCollapsed ? 'justify-center px-0' : 'px-3.5'
                  } py-2.5 rounded-xl text-sm font-semibold text-red-200/90 hover:bg-red-500/20 hover:text-white flex items-center gap-3 transition-colors cursor-pointer`}
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>}
                </button>
              </div>
            </aside>
          </>
        ) : (
          <aside
            className={`lg:col-span-3 rounded-2xl erth-glass p-3 flex flex-col justify-between ${
              portalRevealing ? 'erth-account-stagger-2' : ''
            }`}
          >
            <div className="space-y-1">
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                const active = sidebarTab === item.id;
                const badgeValue =
                  item.id === 'notifications'
                    ? unreadRoleNotificationsCount
                    : item.id === 'membership_apps' && activeRole === 'admin'
                      ? pendingMembershipAppsCount
                      : item.id === 'approvals' && activeRole === 'admin'
                        ? adminPendingApprovalsCount
                        : 0;
                const showBadge = badgeValue > 0;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileTap={tactileTap}
                    onClick={() => setSidebarTab(item.id)}
                    className={`relative w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'text-[#f97316] dark:text-[#fb923c]'
                        : 'text-slate-700 dark:text-sky-50/85 hover:bg-sky-950/5 dark:hover:bg-white/10'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="erth-account-sidebar-pill"
                        transition={ERTH_SPRING}
                        className="absolute inset-0 rounded-xl bg-orange-500/15 border border-orange-500/35 dark:border-[#fb923c]/35"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{isAr ? item.ar : item.en}</span>
                    </span>
                    {showBadge && (
                      <span className="relative z-10 min-w-[20px] h-5 px-1.5 rounded-full bg-[#f97316] text-white text-[11px] font-extrabold inline-flex items-center justify-center tabular-nums shadow-sm">
                        {badgeValue}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>

            <div className="mt-6 pt-3 border-t border-sky-900/10 dark:border-sky-300/18">
              <button
                type="button"
                onClick={() => (onSignOut ? onSignOut() : onNavigate('home'))}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-sky-100/80 hover:bg-red-500/10 hover:text-red-500 flex items-center gap-3 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
              </button>
            </div>
          </aside>
        )}

        {/* Main Workspace Panel */}
        <div
          className={`${
            isMemberPortal ? 'flex-1 min-w-0 w-full' : 'lg:col-span-9'
          } space-y-5 ${portalRevealing ? 'erth-account-stagger-3' : ''}`}
        >
          {/* Page Back & Breadcrumb Navigation Strip */}
          {(() => {
            const currentTabMeta =
              sidebarItems.find((item) => item.id === sidebarTab) ||
              (sidebarTab === 'news'
                ? { id: 'news', ar: 'الإعلانات والأخبار', en: 'Announcements', icon: Megaphone }
                : undefined);
            const currentTabLabel = currentTabMeta
              ? isAr
                ? currentTabMeta.ar
                : currentTabMeta.en
              : '';
            return (
              <div
                className={`rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 ${
                  isMemberPortal ? 'erth-member-surface' : 'erth-glass'
                }`}
              >
                <div className="flex items-center gap-2 text-xs">
                  <motion.button
                    type="button"
                    whileTap={tactileTap}
                    onClick={handleGoBackStep}
                    className={`px-3 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isMemberPortal
                        ? 'border-sky-300/25 bg-[#082b54]/70 hover:border-[#f97316] text-white'
                        : 'border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-white/5 hover:border-[#f97316] text-[#08203a] dark:text-sky-100'
                    }`}
                  >
                    {isAr ? (
                      <ArrowRight className="w-3.5 h-3.5 text-[#fb923c]" />
                    ) : (
                      <ArrowLeft className="w-3.5 h-3.5 text-[#fb923c]" />
                    )}
                    <span>
                      {sidebarTab === 'overview'
                        ? isAr
                          ? 'الرجوع للصفحة السابقة'
                          : 'Back to Previous Page'
                        : isAr
                          ? 'رجوع'
                          : 'Back'}
                    </span>
                  </motion.button>

                  {sidebarTab !== 'overview' && (
                    <div
                      className={`flex items-center gap-1.5 ${
                        isMemberPortal ? 'text-sky-100/75' : 'text-slate-500 dark:text-sky-100/70'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSidebarTab('overview')}
                        className="hover:text-[#38bdf8] cursor-pointer"
                      >
                        {isAr ? 'الرئيسية' : 'Home'}
                      </button>
                      <span aria-hidden="true">/</span>
                      <span
                        className={`font-bold ${
                          isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                        }`}
                      >
                        {currentTabLabel}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className={`text-xs font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer ${
                    isMemberPortal ? 'text-[#38bdf8]' : 'text-[#0284c7] dark:text-[#38bdf8]'
                  }`}
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>{isAr ? 'الموقع الرئيسي' : 'Main Site'}</span>
                </button>
              </div>
            );
          })()}

          {/* Profile Greeting Header Banner (Shown for Supervisor / Admin; Member uses dedicated Hero Welcome Card in Overview or compact top strip on sub-tabs) */}
          {(!isMemberPortal || sidebarTab !== 'overview') && (
            <div
              className={`relative rounded-2xl overflow-hidden border h-32 sm:h-36 flex items-center px-6 bg-[#03172e] ${
                isMemberPortal
                  ? 'border-sky-300/25 shadow-[0_14px_34px_rgba(1,11,24,0.45)]'
                  : 'border-sky-900/15 dark:border-sky-300/25'
              }`}
            >
              <SafeImage
                src={
                  activeRole === 'member'
                    ? IMAGES.heroSunset
                    : activeRole === 'supervisor'
                      ? IMAGES.techAward
                      : IMAGES.workshopSeminar
                }
                alt={profileInfo.greeting}
                className="absolute inset-0 w-full h-full object-cover opacity-50"
              />
              <div
                className={`absolute inset-0 ${
                  isAr
                    ? 'bg-gradient-to-l from-[#021124]/95 via-[#06274e]/80 to-transparent'
                    : 'bg-gradient-to-r from-[#021124]/95 via-[#06274e]/80 to-transparent'
                }`}
              />

              <div className="relative z-10 flex items-center justify-between gap-4 w-full">
                <div className="flex items-center gap-4">
                  <AvatarIllustration
                    name={profileInfo.greeting}
                    gender={profileInfo.gender}
                    variant={profileInfo.variant}
                    avatarUrl={profileInfo.avatarUrl}
                    size="lg"
                  />
                  <div>
                    <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white">
                      {profileInfo.greeting}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs sm:text-sm font-semibold text-[#38bdf8]">
                      <span>{profileInfo.roleSubtitle}</span>
                      {isMemberPortal && (
                        <>
                          <span aria-hidden="true" className="text-sky-200/40">·</span>
                          <span className="font-mono text-sky-100/80 tabular-nums">
                            #{effectiveMembershipNumber}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {isMemberPortal && (
                  <button
                    type="button"
                    onClick={() => setMembershipCardOpen(true)}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-sky-300/30 bg-[#041d3c]/85 hover:border-[#fb923c] text-xs font-bold text-white transition-colors cursor-pointer shrink-0"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-[#fb923c]" />
                    <span>{isAr ? 'بطاقة العضوية' : 'Membership Card'}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeRole}-${sidebarTab}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: ERTH_EASE }}
              className="space-y-5"
            >
              {/* VIEW 1: OVERVIEW (Member — Unified Erth Membership Card Identity) */}
              {sidebarTab === 'overview' && activeRole === 'member' && (
                <>
                  {/* Personal Welcome Banner + Compact Mini Digital Membership Card */}
                  <div className="rounded-2xl erth-member-surface p-5 sm:p-6">
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-center">
                      <div className="xl:col-span-7 space-y-4">
                        <div className="flex flex-wrap items-center gap-4">
                          <AvatarIllustration
                            name={effectiveFullName}
                            gender={profileInfo.gender}
                            variant={profileInfo.variant}
                            avatarUrl={effectiveAvatar}
                            size="lg"
                            className="ring-2 ring-[#fb923c]/60 rounded-full"
                          />
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-[#f97316]/20 text-[#fb923c] border border-[#fb923c]/40">
                                <Shield className="w-3 h-3" />
                                <span>{effectiveRoleLabel}</span>
                              </span>
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/35">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>{isAr ? 'عضوية نشطة' : 'Active'}</span>
                              </span>
                              <span className="font-mono text-xs font-bold text-[#38bdf8] tabular-nums">
                                #{effectiveMembershipNumber}
                              </span>
                            </div>

                            <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white leading-tight">
                              {profileInfo.greeting}
                            </h2>
                            <p className="text-xs sm:text-sm text-sky-100/75 leading-relaxed">
                              {isAr
                                ? 'بوابتك الرقمية لمتابعة أنشطتك، طلباتك، شهاداتك الرسمية، وإشعارات نادي إرث.'
                                : 'Your personal digital hub for Erth Club activities, requests, certificates, and notifications.'}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                          <motion.button
                            type="button"
                            whileTap={tactileTap}
                            onClick={() => setMembershipCardOpen(true)}
                            className="px-4 py-2.5 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold shadow-[0_6px_18px_rgba(249,115,22,0.34)] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <CreditCard className="w-4 h-4" />
                            <span>{isAr ? 'عرض بطاقة العضوية الرقمية' : 'Open Digital Card'}</span>
                          </motion.button>

                          <motion.button
                            type="button"
                            whileTap={tactileTap}
                            onClick={() => {
                              setMemberActivityTab('available');
                              setSidebarTab('activities');
                            }}
                            className="px-4 py-2.5 rounded-xl border border-sky-300/25 bg-[#082b54]/70 hover:border-[#38bdf8] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Calendar className="w-4 h-4 text-[#38bdf8]" />
                            <span>{isAr ? 'استكشاف الأنشطة' : 'Explore Activities'}</span>
                          </motion.button>

                          <motion.button
                            type="button"
                            whileTap={tactileTap}
                            onClick={() => openRequestModal('become_organizer')}
                            className="px-3.5 py-2.5 rounded-xl border border-[#fb923c]/35 bg-[#041d3c]/80 hover:border-[#fb923c] text-[#fb923c] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>{isAr ? 'التقديم كمنظم نشاط' : 'Apply as Organizer'}</span>
                          </motion.button>
                        </div>
                      </div>

                      {/* Compact Membership Card Preview */}
                      <div className="xl:col-span-5">
                        <MembershipCardVisual
                          language={language}
                          data={membershipCardData}
                          compact
                          onOpenModal={() => setMembershipCardOpen(true)}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 5 Real-Data Member KPI Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5">
                    {[
                      {
                        id: 'enrolled',
                        label: isAr ? 'الأنشطة المسجل فيها' : 'Enrolled Activities',
                        value: enrolledActivities.length,
                        icon: Calendar,
                        accent: 'text-[#fb923c]',
                        iconBg: 'bg-[#f97316]/15 border-[#fb923c]/30',
                        onClick: () => {
                          setMemberActivityTab('enrolled');
                          setSidebarTab('activities');
                        },
                      },
                      {
                        id: 'upcoming',
                        label: isAr ? 'الأنشطة القادمة' : 'Upcoming Activities',
                        value: upcomingAvailableActivities.length,
                        icon: Sparkles,
                        accent: 'text-[#38bdf8]',
                        iconBg: 'bg-sky-400/15 border-sky-300/30',
                        onClick: () => {
                          setMemberActivityTab('available');
                          setSidebarTab('activities');
                        },
                      },
                      {
                        id: 'certificates',
                        label: isAr ? 'الشهادات المحصل عليها' : 'Earned Certificates',
                        value: earnedCertificates.length,
                        icon: Award,
                        accent: 'text-[#fb923c]',
                        iconBg: 'bg-[#f97316]/15 border-[#fb923c]/30',
                        onClick: () => setSidebarTab('certificates'),
                      },
                      {
                        id: 'pending',
                        label: isAr ? 'الطلبات قيد المراجعة' : 'Pending Requests',
                        value: memberPendingRequestsCount,
                        icon: Clock,
                        accent: 'text-amber-300',
                        iconBg: 'bg-amber-400/15 border-amber-300/30',
                        onClick: () => {
                          setMemberRequestFilter('pending');
                          setSidebarTab('requests');
                        },
                      },
                      {
                        id: 'unread',
                        label: isAr ? 'الإشعارات غير المقروءة' : 'Unread Notifications',
                        value: unreadRoleNotificationsCount,
                        icon: Bell,
                        accent: 'text-[#38bdf8]',
                        iconBg: 'bg-sky-400/15 border-sky-300/30',
                        onClick: () => {
                          setNotifReadFilter('unread');
                          setSidebarTab('notifications');
                        },
                      },
                    ].map((kpi) => {
                      const KpiIcon = kpi.icon;
                      return (
                        <button
                          key={kpi.id}
                          type="button"
                          onClick={kpi.onClick}
                          className="rounded-xl erth-member-surface erth-interactive-card p-4 flex flex-col justify-between gap-3 text-start cursor-pointer hover:border-[#38bdf8]/50"
                        >
                          <div className="flex items-center justify-between gap-2 w-full">
                            <div
                              className={`w-9 h-9 rounded-lg border flex items-center justify-center ${kpi.iconBg} ${kpi.accent}`}
                            >
                              <KpiIcon className="w-4 h-4" />
                            </div>
                            <span className="font-display font-extrabold text-2xl text-white tabular-nums">
                              <OdometerCounter value={kpi.value} />
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-sky-100/80 leading-snug">
                            {kpi.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Member Overview Content Grid: Upcoming Activities + Latest Notifications & Quick Shortcuts */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Upcoming Activities List */}
                    <div className="lg:col-span-7 rounded-2xl erth-member-surface p-5 space-y-4">
                      <div className="flex items-center justify-between gap-3 pb-3 border-b border-sky-300/18">
                        <div>
                          <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-[#fb923c]" />
                            <span>{isAr ? 'الأنشطة القادمة' : 'Upcoming Activities'}</span>
                          </h3>
                          <p className="text-xs text-sky-100/70 mt-0.5">
                            {isAr
                              ? 'أنشطة مفتوحة للتسجيل الفوري أو مواعيد أنشطتك القادمة'
                              : 'Open activities available for enrollment and upcoming schedules'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setMemberActivityTab('all');
                            setSidebarTab('activities');
                          }}
                          className="text-xs font-bold text-[#38bdf8] hover:underline cursor-pointer shrink-0"
                        >
                          {isAr ? 'عرض كل الأنشطة' : 'View All'}
                        </button>
                      </div>

                      {upcomingAvailableActivities.length === 0 ? (
                        <div className="py-10 rounded-xl border border-dashed border-sky-300/25 text-center space-y-2 px-4">
                          <Calendar className="w-8 h-8 text-[#38bdf8] mx-auto opacity-80" />
                          <p className="text-xs text-sky-100/75">
                            {isAr
                              ? 'أنت مسجل في جميع الأنشطة المتاحة حالياً.'
                              : 'You are enrolled in all currently open activities.'}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {upcomingAvailableActivities.slice(0, 3).map((act) => {
                            const seatsLeft = Math.max(0, act.capacity - act.participantsCount);
                            return (
                              <div
                                key={act.id}
                                className="rounded-xl erth-member-card-inner p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <SafeImage
                                    src={act.image}
                                    alt={isAr ? act.title.ar : act.title.en}
                                    className="w-16 h-14 rounded-lg object-contain bg-[#021327] p-0.5 shrink-0 border border-sky-300/20"
                                  />
                                  <div className="min-w-0 space-y-1">
                                    <div className="font-bold text-sm text-white truncate">
                                      {isAr ? act.title.ar : act.title.en}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-sky-100/70 tabular-nums">
                                      <span>{isAr ? act.schedule.ar : act.schedule.en}</span>
                                      <span className="inline-flex items-center gap-1">
                                        <MapPin className="w-3 h-3 text-[#38bdf8]" />
                                        <span className="truncate max-w-[160px]">
                                          {isAr ? act.location.ar : act.location.en}
                                        </span>
                                      </span>
                                    </div>
                                    <div className="text-[11px] font-semibold text-[#38bdf8] tabular-nums">
                                      {isAr
                                        ? `${seatsLeft} مقعد متاح من ${act.capacity}`
                                        : `${seatsLeft} / ${act.capacity} seats left`}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                  <motion.button
                                    type="button"
                                    whileTap={tactileTap}
                                    disabled={act.participantsCount >= act.capacity || act.status === 'closed'}
                                    onClick={() => {
                                      if (onEnrollActivity) {
                                        const res = onEnrollActivity(act, {
                                          fullName: effectiveFullName,
                                          phone: effectivePhone,
                                          email: effectiveEmail,
                                          gender: matchedMember?.gender || 'male',
                                          avatarDataUrl: effectiveAvatar,
                                        });
                                        if (res && !res.ok) {
                                          showFeedback(
                                            isAr
                                              ? res.errorAr || 'تعذر إرسال طلب التسجيل.'
                                              : res.errorEn || 'Unable to submit enrollment.'
                                          );
                                          return;
                                        }
                                        showFeedback(
                                          isAr
                                            ? `تم إرسال طلب تسجيلك في "${act.title.ar}" وهو الآن قيد المراجعة.`
                                            : `Enrolled in "${act.title.en}". Request is pending review.`
                                        );
                                      } else {
                                        setSidebarTab('activities');
                                      }
                                    }}
                                    className="px-3.5 py-2 rounded-lg bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-sm cursor-pointer"
                                  >
                                    {act.participantsCount >= act.capacity
                                      ? isAr
                                        ? 'مكتمل العدد'
                                        : 'Full'
                                      : isAr
                                        ? 'تسجيل الآن'
                                        : 'Enroll'}
                                  </motion.button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Latest Notifications + Quick Shortcuts */}
                    <div className="lg:col-span-5 space-y-5">
                      {/* Latest Notifications */}
                      <div className="rounded-2xl erth-member-surface p-5 space-y-3.5">
                        <div className="flex items-center justify-between pb-3 border-b border-sky-300/18">
                          <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                            <Bell className="w-4 h-4 text-[#38bdf8]" />
                            <span>{isAr ? 'آخر الإشعارات' : 'Latest Notifications'}</span>
                          </h3>
                          <button
                            type="button"
                            onClick={() => setSidebarTab('notifications')}
                            className="text-xs font-bold text-[#38bdf8] hover:underline cursor-pointer"
                          >
                            {isAr ? 'عرض الكل' : 'View All'}
                          </button>
                        </div>

                        {roleNotifications.length === 0 ? (
                          <div className="py-6 rounded-xl border border-dashed border-sky-300/25 text-center text-xs text-sky-100/75 px-3">
                            {isAr ? 'لا توجد إشعارات جديدة حالياً.' : 'No notifications right now.'}
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {roleNotifications.slice(0, 3).map((n) => (
                              <button
                                key={n.id}
                                type="button"
                                onClick={() => {
                                  onMarkNotificationRead?.(n.id);
                                  setSidebarTab('notifications');
                                }}
                                className={`w-full text-start p-3 rounded-xl border transition-colors cursor-pointer ${
                                  n.read
                                    ? 'erth-member-card-inner opacity-85'
                                    : 'bg-[#082b54]/85 border-[#fb923c]/50'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                                  <span
                                    className={`font-bold ${
                                      n.read ? 'text-[#38bdf8]' : 'text-[#fb923c]'
                                    }`}
                                  >
                                    {n.read
                                      ? isAr
                                        ? 'مقروء'
                                        : 'Read'
                                      : isAr
                                        ? 'جديد'
                                        : 'Unread'}
                                  </span>
                                  <span className="text-sky-100/65">{n.date}</span>
                                </div>
                                <div className="text-xs font-bold text-white line-clamp-1 mt-1">
                                  {isAr ? n.title.ar : n.title.en}
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Quick Shortcuts */}
                      <div className="rounded-2xl erth-member-surface p-5 space-y-3">
                        <h3 className="font-display font-bold text-sm text-white">
                          {isAr ? 'اختصارات سريعة' : 'Quick Shortcuts'}
                        </h3>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => setSidebarTab('profile')}
                            className="p-3 rounded-xl erth-member-card-inner text-start flex items-center gap-2.5 text-xs font-bold text-white cursor-pointer"
                          >
                            <User className="w-4 h-4 text-[#fb923c] shrink-0" />
                            <span>{isAr ? 'ملفي والبطاقة' : 'Profile & Card'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSidebarTab('certificates')}
                            className="p-3 rounded-xl erth-member-card-inner text-start flex items-center gap-2.5 text-xs font-bold text-white cursor-pointer"
                          >
                            <Award className="w-4 h-4 text-[#38bdf8] shrink-0" />
                            <span>{isAr ? 'شهاداتي' : 'Certificates'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSidebarTab('news')}
                            className="p-3 rounded-xl erth-member-card-inner text-start flex items-center gap-2.5 text-xs font-bold text-white cursor-pointer"
                          >
                            <Megaphone className="w-4 h-4 text-[#38bdf8] shrink-0" />
                            <span>{isAr ? 'إعلانات النادي' : 'Club News'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSidebarTab('settings')}
                            className="p-3 rounded-xl erth-member-card-inner text-start flex items-center gap-2.5 text-xs font-bold text-white cursor-pointer"
                          >
                            <Settings className="w-4 h-4 text-[#fb923c] shrink-0" />
                            <span>{isAr ? 'الإعدادات' : 'Settings'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}

          {/* VIEW 2: SUPERVISOR OVERVIEW */}
          {sidebarTab === 'overview' && activeRole === 'supervisor' && (
            <Suspense fallback={<PanelLoadingFallback isAr={isAr} />}>
            <SupervisorOverviewPanel
              language={language}
              supervisedActivities={supervisedActivities}
              supervisorEnrollmentRequests={supervisorEnrollmentRequests}
              supervisorChangeRequests={supervisorChangeRequests}
              activityReports={activityReports}
              news={news}
              onOpenAddActivity={() => openAddActivityModal('pending_approval')}
              onNavigateTab={setSidebarTab}
            />
            </Suspense>
          )}

          {/* VIEW 3: ADMIN OVERVIEW */}
          {sidebarTab === 'overview' && activeRole === 'admin' && (
            <Suspense fallback={<PanelLoadingFallback isAr={isAr} />}>
            <AdminOverviewPanel
              language={language}
              members={members}
              activities={activities}
              requests={requests}
              news={news}
              activityReports={activityReports}
              contactSubmissions={contactSubmissions}
              onNavigateTab={setSidebarTab}
              onOpenAddActivity={() => openAddActivityModal()}
              onOpenAddMember={() => setModalMode('member')}
              onOpenPublishNews={() => setModalMode('news')}
            />
            </Suspense>
          )}

          {/* VIEW 3.5: ADMIN MEMBERSHIP APPLICATIONS REVIEW */}
          {sidebarTab === 'membership_apps' && activeRole === 'admin' && (
            <Suspense fallback={<PanelLoadingFallback isAr={isAr} />}>
            <AdminMembershipRequestsPanel
              language={language}
              applications={membershipApplications}
              authUsers={authUsers}
              isSandboxMode={isSandboxMode}
              onApproveApplication={(appId) =>
                onApproveMembershipApplication
                  ? onApproveMembershipApplication(appId)
                  : { ok: false, errorAr: 'الإجراء غير متاح.', errorEn: 'Action unavailable.' }
              }
              onRejectApplication={(appId, reason) =>
                onRejectMembershipApplication
                  ? onRejectMembershipApplication(appId, reason)
                  : { ok: false, errorAr: 'الإجراء غير متاح.', errorEn: 'Action unavailable.' }
              }
              onToggleAuthAccountStatus={onToggleAuthAccountStatus}
              showFeedback={showFeedback}
            />
            </Suspense>
          )}

          {/* VIEW 4: ADMIN APPROVALS CENTER */}
          {(sidebarTab === 'approvals' || (sidebarTab === 'requests' && activeRole === 'admin')) &&
            activeRole === 'admin' && (
              <Suspense fallback={<PanelLoadingFallback isAr={isAr} />}>
              <AdminApprovalsCenterPanel
                language={language}
                activities={activities}
                requests={requests}
                onApproveActivityPublication={onApproveActivityPublication}
                onUpdateRequestStatus={onUpdateRequestStatus}
                onRejectRequest={(req) => {
                  setRejectTargetReq(req);
                  setRejectReasonInput('');
                }}
                renderStatusBadge={(status) => renderStatusBadge(status)}
                showFeedback={showFeedback}
              />
              </Suspense>
            )}

          {/* VIEW 5: ADMIN SITE INTERFACE MANAGEMENT */}
          {sidebarTab === 'content' && activeRole === 'admin' && currentUser?.role === 'admin' && (
            <Suspense fallback={<PanelLoadingFallback isAr={isAr} />}>
            <AdminContentPagesPanel
              language={language}
              siteContent={siteContent}
              siteContentDraft={siteContentDraft}
              siteContentHistory={siteContentHistory}
              contactSubmissions={contactSubmissions}
              onUpdateSiteContent={onUpdateSiteContent}
              onResetSiteContent={onResetSiteContent}
              onSaveSiteDraft={onSaveSiteDraft}
              onPublishSiteContent={onPublishSiteContent}
              onDiscardSiteDraft={onDiscardSiteDraft}
              onRestoreSiteRevision={onRestoreSiteRevision}
              showFeedback={showFeedback}
            />
            </Suspense>
          )}

          {/* VIEW 6: ADMIN CERTIFICATES ACCREDITATION */}
          {sidebarTab === 'certificates' && activeRole === 'admin' && (
            <Suspense fallback={<PanelLoadingFallback isAr={isAr} />}>
            <AdminCertificatesPanel
              language={language}
              members={members}
              activities={activities}
              requests={requests}
              certificateApprovals={certificateApprovals}
              customCertificates={customCertificates}
              onSetCertificateAccreditation={onSetCertificateAccreditation}
              onIssueCustomCertificate={onIssueCustomCertificate}
              onPreviewCertificate={(cert, autoPrint) => {
                setCertAutoPrint(Boolean(autoPrint));
                setActiveCertificate(cert);
              }}
              showFeedback={showFeedback}
            />
            </Suspense>
          )}

          {/* VIEW 7: SUPERVISOR ACTIVITY REPORT FORM & ARCHIVE */}
          {sidebarTab === 'reports' && activeRole === 'supervisor' && (
            <Suspense fallback={<PanelLoadingFallback isAr={isAr} />}>
            <SupervisorReportsPanel
              language={language}
              supervisedActivities={supervisedActivities}
              activityReports={activityReports}
              organizerName={effectiveFullName}
              organizerEmail={effectiveEmail}
              onSubmitActivityReport={onSubmitActivityReport}
              showFeedback={showFeedback}
            />
            </Suspense>
          )}

          {/* SUB-VIEWS FOR SIDEBAR NAVIGATION */}
          {sidebarTab === 'profile' && (
            <div
              className={`rounded-2xl p-6 space-y-6 ${
                isMemberPortal ? 'erth-member-surface' : 'erth-glass'
              }`}
            >
              {/* Unified Profile Header */}
              <div
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b ${
                  isMemberPortal
                    ? 'border-sky-300/20'
                    : 'border-sky-900/10 dark:border-sky-300/18'
                }`}
              >
                <div className="flex items-center gap-4">
                  <AvatarIllustration
                    name={effectiveFullName}
                    gender={profileInfo.gender}
                    variant={profileInfo.variant}
                    avatarUrl={effectiveAvatar}
                    size="lg"
                    className={isMemberPortal ? 'ring-2 ring-[#fb923c]/60 rounded-full' : ''}
                  />
                  <div>
                    <h3
                      className={`font-display font-extrabold text-lg sm:text-xl ${
                        isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                      }`}
                    >
                      {effectiveFullName}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                      <span
                        className={`font-bold ${
                          isMemberPortal ? 'text-[#fb923c]' : 'text-[#f97316] dark:text-[#fb923c]'
                        }`}
                      >
                        {effectiveRoleLabel}
                      </span>
                      <span
                        aria-hidden="true"
                        className={isMemberPortal ? 'text-sky-200/40' : 'text-slate-400'}
                      >
                        ·
                      </span>
                      <span
                        className={`font-semibold ${
                          isMemberPortal
                            ? 'text-emerald-300'
                            : 'text-emerald-600 dark:text-emerald-300'
                        }`}
                      >
                        {isAr ? 'عضوية نشطة' : 'Active Membership'}
                      </span>
                      <span
                        aria-hidden="true"
                        className={isMemberPortal ? 'text-sky-200/40' : 'text-slate-400'}
                      >
                        ·
                      </span>
                      <span
                        className={`font-mono tabular-nums ${
                          isMemberPortal ? 'text-[#38bdf8]' : 'text-slate-500 dark:text-sky-100/70'
                        }`}
                      >
                        #{effectiveMembershipNumber}
                      </span>
                    </div>
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileTap={tactileTap}
                  onClick={() => setSidebarTab('settings')}
                  className={`px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-center transition-colors ${
                    isMemberPortal
                      ? 'border-sky-300/25 bg-[#082b54]/70 hover:border-[#fb923c] text-white'
                      : 'border-sky-900/15 dark:border-sky-300/25 hover:border-[#38bdf8] text-[#08203a] dark:text-white'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span>{isAr ? 'تعديل البيانات' : 'Edit Profile'}</span>
                </motion.button>
              </div>

              {/* Unified Split Grid: Personal Info + Membership Card Side-by-Side */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                {/* Personal Data Table/List */}
                <div
                  className={`xl:col-span-7 divide-y rounded-xl border px-4 ${
                    isMemberPortal
                      ? 'erth-member-card-inner divide-sky-300/15 border-sky-300/20'
                      : 'divide-sky-900/10 dark:divide-sky-300/15 border-sky-900/10 dark:border-sky-300/15'
                  }`}
                >
                  <div className="py-3.5 flex items-center justify-between gap-3 text-sm">
                    <span
                      className={`text-xs flex items-center gap-2 ${
                        isMemberPortal ? 'text-sky-100/75' : 'text-slate-500 dark:text-sky-100/70'
                      }`}
                    >
                      <User className="w-4 h-4 text-[#fb923c]" />
                      <span>{isAr ? 'الاسم الكامل' : 'Full Name'}</span>
                    </span>
                    <span
                      className={`font-bold text-end ${
                        isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                      }`}
                    >
                      {effectiveFullName}
                    </span>
                  </div>

                  <div className="py-3.5 flex items-center justify-between gap-3 text-sm">
                    <span
                      className={`text-xs flex items-center gap-2 ${
                        isMemberPortal ? 'text-sky-100/75' : 'text-slate-500 dark:text-sky-100/70'
                      }`}
                    >
                      <CreditCard className="w-4 h-4 text-[#fb923c]" />
                      <span>{isAr ? 'رقم العضوية' : 'Membership Number'}</span>
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        isMemberPortal ? 'text-[#38bdf8]' : 'text-[#0284c7] dark:text-[#38bdf8]'
                      }`}
                    >
                      #{effectiveMembershipNumber}
                    </span>
                  </div>

                  <div className="py-3.5 flex items-center justify-between gap-3 text-sm">
                    <span
                      className={`text-xs flex items-center gap-2 ${
                        isMemberPortal ? 'text-sky-100/75' : 'text-slate-500 dark:text-sky-100/70'
                      }`}
                    >
                      <Shield className="w-4 h-4 text-[#fb923c]" />
                      <span>{isAr ? 'صفة الحساب' : 'Account Role'}</span>
                    </span>
                    <span
                      className={`font-bold ${
                        isMemberPortal ? 'text-[#fb923c]' : 'text-[#f97316] dark:text-[#fb923c]'
                      }`}
                    >
                      {effectiveRoleLabel}
                    </span>
                  </div>

                  <div className="py-3.5 flex items-center justify-between gap-3 text-sm">
                    <span
                      className={`text-xs flex items-center gap-2 ${
                        isMemberPortal ? 'text-sky-100/75' : 'text-slate-500 dark:text-sky-100/70'
                      }`}
                    >
                      <Calendar className="w-4 h-4 text-[#38bdf8]" />
                      <span>{isAr ? 'تاريخ الانضمام' : 'Joined Date'}</span>
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                      }`}
                    >
                      {effectiveJoinedDate}
                    </span>
                  </div>

                  <div className="py-3.5 flex items-center justify-between gap-3 text-sm">
                    <span
                      className={`text-xs flex items-center gap-2 ${
                        isMemberPortal ? 'text-sky-100/75' : 'text-slate-500 dark:text-sky-100/70'
                      }`}
                    >
                      <Phone className="w-4 h-4 text-[#38bdf8]" />
                      <span>{isAr ? 'رقم الهاتف' : 'Phone Number'}</span>
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                      }`}
                      dir="ltr"
                    >
                      {effectivePhone || (
                        <span
                          className={`font-sans text-xs font-normal ${
                            isMemberPortal ? 'text-sky-100/60' : 'text-slate-500 dark:text-sky-100/60'
                          }`}
                        >
                          {isAr ? 'غير مضاف — أضفه من الإعدادات' : 'Not set — add in Settings'}
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="py-3.5 flex items-center justify-between gap-3 text-sm">
                    <span
                      className={`text-xs flex items-center gap-2 shrink-0 ${
                        isMemberPortal ? 'text-sky-100/75' : 'text-slate-500 dark:text-sky-100/70'
                      }`}
                    >
                      <Mail className="w-4 h-4 text-[#38bdf8]" />
                      <span>{isAr ? 'البريد الإلكتروني' : 'Email Address'}</span>
                    </span>
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`font-mono text-xs sm:text-sm font-bold truncate ${
                          isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                        }`}
                      >
                        {effectiveEmail}
                      </span>
                      <CopyButton
                        value={effectiveEmail}
                        labelCopy={isAr ? 'نسخ' : 'Copy'}
                        labelCopied={isAr ? 'تم النسخ' : 'Copied'}
                        className={
                          isMemberPortal
                            ? '!bg-[#082b54]/90 !border-sky-400/30 !text-sky-100 hover:!text-[#fb923c]'
                            : ''
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Integrated Digital Membership Card */}
                <div className="xl:col-span-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4
                      className={`font-display font-bold text-sm ${
                        isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                      }`}
                    >
                      {isAr ? 'بطاقة العضوية الرقمية' : 'Digital Membership Card'}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setMembershipCardOpen(true)}
                      className="text-xs font-bold text-[#38bdf8] hover:underline cursor-pointer"
                    >
                      {isAr ? 'تحميل / طباعة' : 'Download / Print'}
                    </button>
                  </div>

                  <MembershipCardVisual
                    language={language}
                    data={membershipCardData}
                    compact
                    onOpenModal={() => setMembershipCardOpen(true)}
                  />

                  <motion.button
                    type="button"
                    whileTap={tactileTap}
                    onClick={() => setMembershipCardOpen(true)}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold shadow-[0_6px_18px_rgba(249,115,22,0.34)] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>{isAr ? 'عرض وتحميل بطاقة العضوية' : 'View & Download Card'}</span>
                  </motion.button>
                </div>
              </div>
            </div>
          )}

          {sidebarTab === 'requests' && activeRole !== 'admin' && (
            <div
              className={`rounded-2xl p-6 space-y-5 ${
                isMemberPortal ? 'erth-member-surface' : 'erth-glass'
              }`}
            >
              {activeRole === 'member' ? (
                (() => {
                  const totalReqs = myMemberRequests.length;
                  const pendingReqs = myMemberRequests.filter((r) => r.status === 'pending').length;
                  const approvedReqs = myMemberRequests.filter((r) => r.status === 'approved').length;
                  const rejectedReqs = myMemberRequests.filter((r) => r.status === 'rejected').length;
                  const latestOrganizerApp = myMemberRequests.find(
                    (r) => r.requestType === 'become_organizer'
                  );

                  const memberVisibleRequests = myMemberRequests.filter((r) => {
                    const reqType = r.requestType || 'enrollment';
                    const statusOk =
                      memberRequestFilter === 'all' ? true : r.status === memberRequestFilter;
                    const typeOk =
                      memberRequestTypeFilter === 'all' ? true : reqType === memberRequestTypeFilter;
                    if (!statusOk || !typeOk) return false;
                    const q = memberRequestSearch.trim().toLowerCase();
                    if (!q) return true;
                    const titleText = (isAr ? r.activityTitle.ar : r.activityTitle.en).toLowerCase();
                    const notesText = r.notes
                      ? (isAr ? r.notes.ar : r.notes.en).toLowerCase()
                      : '';
                    return titleText.includes(q) || notesText.includes(q);
                  });

                  return (
                    <>
                      {/* Page Header + Dual CTA Actions */}
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-sky-300/20">
                        <div className="space-y-1">
                          <h3 className="font-display font-bold text-lg text-white">
                            {isAr ? 'طلباتي وحالة المراجعة' : 'My Requests & Review Status'}
                          </h3>
                          <p className="text-xs text-sky-100/75">
                            {isAr
                              ? 'تتبع طلبات التسجيل، طلبات الاعتماد كمنظم نشاط، ومقترحات الأنشطة مع سبب القرار إن وجد.'
                              : 'Track activity enrollments, organizer accreditation applications, and activity proposals.'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <motion.button
                            type="button"
                            whileTap={tactileTap}
                            onClick={() => openRequestModal('become_organizer')}
                            className="px-4 py-2.5 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white shadow-[0_6px_20px_rgba(249,115,22,0.38)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <UserCheck className="w-4 h-4" />
                            <span>
                              {isAr ? 'تقديم طلب لأصبح منظم نشاط' : 'Apply to Become Organizer'}
                            </span>
                          </motion.button>

                          <motion.button
                            type="button"
                            whileTap={tactileTap}
                            onClick={() => openRequestModal('organize')}
                            className="px-4 py-2.5 rounded-xl border border-sky-300/30 bg-[#082b54]/70 hover:border-[#38bdf8] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Plus className="w-4 h-4 text-[#38bdf8]" />
                            <span>{isAr ? 'اقتراح تنظيم نشاط' : 'Propose an Activity'}</span>
                          </motion.button>
                        </div>
                      </div>

                      {/* Become an Activity Organizer Accreditation Card */}
                      <div className="rounded-xl erth-member-card-inner border-[#fb923c]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-xl bg-[#f97316]/20 border border-[#fb923c]/40 text-[#fb923c] flex items-center justify-center shrink-0">
                            <Sparkles className="w-5 h-5" />
                          </div>
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-display font-bold text-sm text-white">
                                {isAr
                                  ? 'مسار الاعتماد كمنظم نشاط في نادي إرث'
                                  : 'Erth Club Activity Organizer Accreditation'}
                              </h4>
                              {latestOrganizerApp && renderStatusBadge(latestOrganizerApp.status, true)}
                            </div>
                            <p className="text-xs text-sky-100/75 leading-relaxed">
                              {latestOrganizerApp?.status === 'approved'
                                ? isAr
                                  ? 'تم قبول طلبك بنجاح! يمكنك التبديل إلى حساب منظم النشاط لإضافة وإدارة الأنشطة والمشاركين.'
                                  : 'Your organizer application is approved! You can switch to the Organizer portal to manage activities.'
                                : latestOrganizerApp?.status === 'pending'
                                  ? isAr
                                    ? `طلبك بتاريخ ${latestOrganizerApp.date} قيد المراجعة حالياً من قبل إدارة النادي وسيصلك إشعار فور البت فيه.`
                                    : `Your application submitted on ${latestOrganizerApp.date} is currently under review.`
                                  : isAr
                                    ? 'هل لديك خبرة قيادية أو شغف بإدارة المبادرات الشبابية؟ قدّم طلبك ليتم اعتمادك كمنظم نشاط رسمي في النادي.'
                                    : 'Ready to lead youth workshops and club initiatives? Apply for official Activity Organizer accreditation.'}
                            </p>
                          </div>
                        </div>

                        <motion.button
                          type="button"
                          whileTap={tactileTap}
                          onClick={() => openRequestModal('become_organizer')}
                          className="px-3.5 py-2 rounded-xl border border-[#fb923c]/45 bg-[#041d3c]/80 hover:bg-[#f97316] text-[#fb923c] hover:text-white text-xs font-bold shrink-0 transition-colors cursor-pointer"
                        >
                          {latestOrganizerApp
                            ? isAr
                              ? 'تقديم طلب جديد'
                              : 'New Application'
                            : isAr
                              ? 'قدّم الآن'
                              : 'Apply Now'}
                        </motion.button>
                      </div>

                      {/* 4-Metric Status Summary Strip */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[
                          {
                            id: 'all' as const,
                            label: isAr ? 'إجمالي الطلبات' : 'Total',
                            val: totalReqs,
                            accent: 'text-[#38bdf8]',
                          },
                          {
                            id: 'pending' as const,
                            label: isAr ? 'قيد المراجعة' : 'Pending',
                            val: pendingReqs,
                            accent: 'text-amber-300',
                          },
                          {
                            id: 'approved' as const,
                            label: isAr ? 'طلبات مقبولة' : 'Approved',
                            val: approvedReqs,
                            accent: 'text-emerald-300',
                          },
                          {
                            id: 'rejected' as const,
                            label: isAr ? 'طلبات مرفوضة' : 'Declined',
                            val: rejectedReqs,
                            accent: 'text-red-300',
                          },
                        ].map((stat) => (
                          <button
                            key={stat.id}
                            type="button"
                            onClick={() => setMemberRequestFilter(stat.id)}
                            className={`rounded-xl border p-3 text-start transition-colors cursor-pointer ${
                              memberRequestFilter === stat.id
                                ? 'border-[#fb923c] bg-[#f97316]/15'
                                : 'erth-member-card-inner hover:border-[#38bdf8]'
                            }`}
                          >
                            <div className={`font-display font-extrabold text-xl tabular-nums ${stat.accent}`}>
                              {stat.val}
                            </div>
                            <div className="text-[11px] font-semibold text-sky-100/75 mt-0.5">
                              {stat.label}
                            </div>
                          </button>
                        ))}
                      </div>

                      {/* Filter & Search Bar */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(
                            [
                              { id: 'all' as const, ar: 'كل الأنواع', en: 'All Types' },
                              { id: 'become_organizer' as const, ar: 'طلب منظم نشاط', en: 'Organizer App' },
                              { id: 'organize' as const, ar: 'تنظيم نشاط', en: 'Activity Proposal' },
                              { id: 'enrollment' as const, ar: 'تسجيل في نشاط', en: 'Enrollment' },
                            ] as const
                          ).map((typeChip) => {
                            const active = memberRequestTypeFilter === typeChip.id;
                            return (
                              <button
                                key={typeChip.id}
                                type="button"
                                onClick={() => setMemberRequestTypeFilter(typeChip.id)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-gradient-to-l from-[#f97316] to-[#ea580c] text-white shadow-sm'
                                    : 'border border-sky-300/25 bg-[#082b54]/55 text-sky-100/80 hover:border-[#38bdf8]'
                                }`}
                              >
                                {isAr ? typeChip.ar : typeChip.en}
                              </button>
                            );
                          })}
                        </div>

                        <div className="relative w-full sm:w-56">
                          <Search
                            className={`w-3.5 h-3.5 text-sky-200/60 absolute top-2.5 ${
                              isAr ? 'left-3' : 'right-3'
                            }`}
                          />
                          <input
                            type="text"
                            value={memberRequestSearch}
                            onChange={(e) => setMemberRequestSearch(e.target.value)}
                            placeholder={isAr ? 'ابحث في طلباتك...' : 'Search your requests...'}
                            className={`w-full h-9 rounded-lg border border-sky-300/25 bg-[#021124]/75 text-xs text-white placeholder:text-sky-100/45 focus:outline-none focus:border-[#38bdf8] ${
                              isAr ? 'pr-3 pl-8' : 'pl-3 pr-8'
                            }`}
                          />
                        </div>
                      </div>

                      {memberVisibleRequests.length === 0 ? (
                        <div className="py-10 rounded-xl border border-dashed border-sky-300/25 text-center space-y-3 px-4">
                          <Clock className="w-8 h-8 text-[#fb923c] mx-auto opacity-85" />
                          <p className="text-sm text-sky-100/80">
                            {memberRequestFilter === 'pending'
                              ? isAr
                                ? 'لا توجد أنشطة أو طلبات قيد المراجعة حالياً.'
                                : 'No activities or proposals are currently pending review.'
                              : isAr
                                ? 'لا توجد طلبات مطابقة للتصفية الحالية.'
                                : 'No requests match your current filter.'}
                          </p>
                          <div className="flex flex-wrap items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => openRequestModal('become_organizer')}
                              className="px-4 py-2 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] text-white text-xs font-bold cursor-pointer"
                            >
                              {isAr ? 'تقديم طلب لأصبح منظم نشاط' : 'Apply to Become Organizer'}
                            </button>
                            <button
                              type="button"
                              onClick={() => openRequestModal('organize')}
                              className="px-4 py-2 rounded-xl border border-sky-300/35 text-[#38bdf8] text-xs font-bold cursor-pointer hover:bg-sky-500/15"
                            >
                              {isAr ? 'اقتراح تنظيم نشاط' : 'Propose an Activity'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3.5">
                          {memberVisibleRequests.map((req) => {
                            const reqType = req.requestType || 'enrollment';
                            const catLabel = ACTIVITY_CATEGORIES.find(
                              (c) => c.id === req.proposedCategory
                            );
                            const typeMeta =
                              reqType === 'become_organizer'
                                ? {
                                    ar: 'طلب اعتماد كمنظم نشاط',
                                    en: 'Organizer Accreditation Request',
                                    accent: 'text-[#fb923c]',
                                  }
                                : reqType === 'organize'
                                  ? {
                                      ar: 'طلب تنظيم نشاط مقترح',
                                      en: 'Activity Proposal',
                                      accent: 'text-[#38bdf8]',
                                    }
                                  : {
                                      ar: 'طلب تسجيل في نشاط',
                                      en: 'Activity Enrollment',
                                      accent: 'text-emerald-300',
                                    };

                            return (
                              <div
                                key={req.id}
                                className="rounded-xl erth-member-card-inner p-4 sm:p-5 space-y-3.5"
                              >
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                  <div className="space-y-1.5 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2 text-xs text-sky-100/70 tabular-nums">
                                      <span className={`font-bold ${typeMeta.accent}`}>
                                        {isAr ? typeMeta.ar : typeMeta.en}
                                      </span>
                                      {catLabel && (
                                        <>
                                          <span aria-hidden="true">·</span>
                                          <span>{isAr ? catLabel.name.ar : catLabel.name.en}</span>
                                        </>
                                      )}
                                      <span aria-hidden="true">·</span>
                                      <span>{req.date}</span>
                                    </div>

                                    <div className="font-display font-bold text-base text-white">
                                      {isAr ? req.activityTitle.ar : req.activityTitle.en}
                                    </div>

                                    {(req.proposedSchedule ||
                                      req.proposedLocation ||
                                      req.proposedCapacity ||
                                      req.proposedTargetAudience ||
                                      req.organizerAvailability) && (
                                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-sky-100/75 pt-0.5">
                                        {req.organizerAvailability && (
                                          <span className="inline-flex items-center gap-1">
                                            <Clock className="w-3.5 h-3.5 text-[#fb923c]" />
                                            {req.organizerAvailability}
                                          </span>
                                        )}
                                        {req.proposedSchedule && (
                                          <span className="inline-flex items-center gap-1">
                                            <Calendar className="w-3.5 h-3.5 text-[#38bdf8]" />
                                            {req.proposedSchedule}
                                          </span>
                                        )}
                                        {req.proposedLocation && (
                                          <span className="inline-flex items-center gap-1">
                                            <MapPin className="w-3.5 h-3.5 text-[#38bdf8]" />
                                            {req.proposedLocation}
                                          </span>
                                        )}
                                        {req.proposedCapacity && (
                                          <span className="inline-flex items-center gap-1 tabular-nums">
                                            <Users className="w-3.5 h-3.5 text-[#fb923c]" />
                                            {req.proposedCapacity} {isAr ? 'مشارك' : 'seats'}
                                          </span>
                                        )}
                                        {req.proposedTargetAudience && (
                                          <span>
                                            {isAr ? 'الفئة:' : 'Audience:'} {req.proposedTargetAudience}
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    {(req.organizerExperience || req.organizerSkills) && (
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs text-sky-100/80">
                                        {req.organizerExperience && (
                                          <div className="rounded-lg bg-[#021124]/60 border border-sky-300/18 px-3 py-2">
                                            <span className="font-bold text-white block mb-0.5">
                                              {isAr ? 'الخبرة التطوعية والقيادية' : 'Experience'}
                                            </span>
                                            <span>{req.organizerExperience}</span>
                                          </div>
                                        )}
                                        {req.organizerSkills && (
                                          <div className="rounded-lg bg-[#021124]/60 border border-sky-300/18 px-3 py-2">
                                            <span className="font-bold text-white block mb-0.5">
                                              {isAr ? 'المهارات التنظيمية' : 'Organizational Skills'}
                                            </span>
                                            <span>{req.organizerSkills}</span>
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    {req.notes && (
                                      <p className="text-xs text-sky-100/75 leading-relaxed">
                                        {isAr ? req.notes.ar : req.notes.en}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                                    {renderStatusBadge(req.status, true)}
                                    {req.status === 'pending' && onWithdrawRequest && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onWithdrawRequest(req.id);
                                          showFeedback(
                                            isAr
                                              ? 'تم سحب الطلب من قائمة المراجعة.'
                                              : 'Pending request withdrawn.'
                                          );
                                        }}
                                        className="text-[11px] font-semibold text-sky-200/75 hover:text-red-300 inline-flex items-center gap-1 cursor-pointer transition-colors"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        <span>{isAr ? 'سحب الطلب' : 'Withdraw'}</span>
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {/* 3-Step Visual Review Progress Strip */}
                                <div className="pt-2 border-t border-sky-300/15 flex items-center justify-between text-[11px] gap-2">
                                  <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {isAr ? 'تم إرسال الطلب' : 'Submitted'}
                                  </span>
                                  <span className="flex-1 h-px bg-sky-300/20" />
                                  <span
                                    className={`inline-flex items-center gap-1 font-semibold ${
                                      req.status === 'pending'
                                        ? 'text-amber-300'
                                        : 'text-emerald-300'
                                    }`}
                                  >
                                    <Clock className="w-3.5 h-3.5" />
                                    {isAr ? 'مراجعة الإدارة' : 'Under Review'}
                                  </span>
                                  <span className="flex-1 h-px bg-sky-300/20" />
                                  <span
                                    className={`inline-flex items-center gap-1 font-bold ${
                                      req.status === 'approved'
                                        ? 'text-emerald-300'
                                        : req.status === 'rejected'
                                          ? 'text-red-300'
                                          : req.status === 'waitlisted'
                                            ? 'text-[#38bdf8]'
                                            : 'text-sky-100/50'
                                    }`}
                                  >
                                    {req.status === 'approved' ? (
                                      <Check className="w-3.5 h-3.5" />
                                    ) : req.status === 'rejected' ? (
                                      <XCircle className="w-3.5 h-3.5" />
                                    ) : (
                                      <Clock className="w-3.5 h-3.5" />
                                    )}
                                    {req.status === 'approved'
                                      ? isAr
                                        ? 'معتمد ومقبول'
                                        : 'Approved'
                                      : req.status === 'rejected'
                                        ? isAr
                                          ? 'غير مقبول'
                                          : 'Declined'
                                        : req.status === 'waitlisted'
                                          ? isAr
                                            ? 'قائمة انتظار'
                                            : 'Waitlisted'
                                          : isAr
                                            ? 'القرار النهائي'
                                            : 'Decision'}
                                  </span>
                                </div>

                                {req.status === 'rejected' && (
                                  <div className="rounded-lg bg-red-500/15 border border-red-400/35 px-3.5 py-2.5 text-xs text-red-200 flex items-start gap-2">
                                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-300" />
                                    <div>
                                      <span className="font-bold">
                                        {isAr ? 'سبب الرفض:' : 'Rejection Reason:'}{' '}
                                      </span>
                                      <span>
                                        {req.rejectionReason
                                          ? isAr
                                            ? req.rejectionReason.ar
                                            : req.rejectionReason.en
                                          : isAr
                                            ? 'لم يستوفِ الطلب شروط المشاركة المحددة أو اكتمل العدد المتاح.'
                                            : 'Request did not meet participation requirements or capacity is full.'}
                                      </span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  );
                })()
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
                        {activeRole === 'supervisor'
                          ? isAr
                            ? 'طلبات المشاركين للتسجيل في الأنشطة'
                            : 'Participant Enrollment Requests'
                          : isAr
                            ? 'إدارة طلبات التسجيل وتعديلات الأنشطة'
                            : 'Registration & Activity Change Requests'}
                      </h3>
                      <span className="text-xs text-slate-500 dark:text-sky-100/70 tabular-nums">
                        {filteredRequests.length} / {visibleRequestsPool.length}{' '}
                        {isAr ? 'طلبات' : 'requests'}
                      </span>
                    </div>

                    {visibleRequestsPool.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative w-44 sm:w-52">
                          <Search
                            className={`w-3.5 h-3.5 text-slate-400 dark:text-sky-200/60 absolute top-2.5 ${
                              isAr ? 'left-3' : 'right-3'
                            }`}
                          />
                          <input
                            type="text"
                            value={requestSearch}
                            onChange={(e) => setRequestSearch(e.target.value)}
                            placeholder={isAr ? 'بحث بالاسم أو النشاط...' : 'Search name or activity...'}
                            className={`w-full h-8 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8] ${
                              isAr ? 'pr-3 pl-8' : 'pl-3 pr-8'
                            }`}
                          />
                        </div>

                        <select
                          value={requestStatusFilter}
                          onChange={(e) => setRequestStatusFilter(e.target.value as 'all' | RequestStatus)}
                          aria-label={isAr ? 'تصفية الحالة' : 'Filter status'}
                          className="h-8 px-2.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-xs font-medium text-slate-800 dark:text-sky-50 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                        >
                          <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
                          <option value="pending">{isAr ? 'قيد المراجعة' : 'Pending'}</option>
                          <option value="approved">{isAr ? 'مقبول' : 'Approved'}</option>
                          <option value="waitlisted">{isAr ? 'قائمة انتظار' : 'Waitlisted'}</option>
                          <option value="rejected">{isAr ? 'مرفوض' : 'Declined'}</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {visibleRequestsPool.length === 0 ? (
                    <div className="py-10 rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 text-center text-sm text-slate-500 dark:text-sky-100/75 px-4">
                      {activeRole === 'supervisor'
                        ? isAr
                          ? 'لا توجد طلبات تسجيل من المشاركين في أنشطتك حالياً.'
                          : 'No participant registration requests for your supervised activities yet.'
                        : isAr
                          ? 'لا توجد طلبات حالياً. ستظهر طلبات التسجيل وتعديلات الأنشطة هنا.'
                          : 'No requests yet. Submitted activity registrations and updates will appear here.'}
                    </div>
                  ) : filteredRequests.length === 0 ? (
                    <div className="py-8 rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 text-center text-sm text-slate-500 dark:text-sky-100/75">
                      {isAr ? 'لا توجد طلبات مطابقة للتصفية الحالية.' : 'No requests match your current filter.'}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredRequests.map((req) => {
                        const reqType = req.requestType || 'enrollment';
                        const badgeLabel =
                          reqType === 'become_organizer'
                            ? isAr
                              ? 'طلب اعتماد منظم نشاط'
                              : 'Organizer Application'
                            : reqType === 'organize'
                              ? isAr
                                ? 'طلب تنظيم نشاط'
                                : 'Organize Proposal'
                              : reqType === 'edit_activity'
                                ? isAr
                                  ? 'طلب تعديل نشاط'
                                  : 'Activity Edit Request'
                                : reqType === 'delete_activity'
                                  ? isAr
                                    ? 'طلب حذف نشاط'
                                    : 'Activity Delete Request'
                                  : isAr
                                    ? 'طلب تسجيل مشارك'
                                    : 'Participant Enrollment';

                        const badgeClass =
                          reqType === 'delete_activity'
                            ? 'bg-red-500/15 text-red-600 dark:text-red-300 border border-red-500/30'
                            : reqType === 'edit_activity'
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                              : reqType === 'become_organizer'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                                : reqType === 'organize'
                                  ? 'bg-[#f97316]/15 text-[#f97316] dark:text-[#fb923c] border border-[#f97316]/30'
                                  : 'bg-sky-500/15 text-[#0284c7] dark:text-[#38bdf8] border border-sky-400/30';

                        return (
                          <div
                            key={req.id}
                            className="rounded-xl erth-glass-subtle erth-interactive-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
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
                                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${badgeClass}`}>
                                    {badgeLabel}
                                  </span>
                                </div>

                                <div className="text-xs font-semibold text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
                                  {isAr ? req.activityTitle.ar : req.activityTitle.en} · {req.date}
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-sky-100/75">
                                  {req.phone && (
                                    <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                                      <Phone className="w-3 h-3 text-[#38bdf8]" />
                                      {req.phone}
                                    </span>
                                  )}
                                  {req.email && (
                                    <span className="inline-flex items-center gap-1 font-mono">
                                      <Mail className="w-3 h-3 text-[#38bdf8]" />
                                      {req.email}
                                    </span>
                                  )}
                                  {req.age && (
                                    <span>
                                      {isAr ? `العمر: ${req.age}` : `Age: ${req.age}`}
                                    </span>
                                  )}
                                  {req.educationStage && (
                                    <span className="inline-flex items-center gap-1">
                                      <GraduationCap className="w-3 h-3 text-[#fb923c]" />
                                      {req.educationStage}
                                    </span>
                                  )}
                                  {req.organizerAvailability && (
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="w-3 h-3 text-[#f97316]" />
                                      {req.organizerAvailability}
                                    </span>
                                  )}
                                </div>

                                {(req.organizerExperience || req.organizerSkills) && (
                                  <div className="text-[11px] text-slate-600 dark:text-sky-100/80 bg-white/45 dark:bg-[#021327]/45 border border-sky-900/10 dark:border-sky-300/15 rounded-lg px-2.5 py-1.5 mt-1 space-y-0.5">
                                    {req.organizerExperience && (
                                      <div>
                                        <span className="font-bold">{isAr ? 'الخبرة:' : 'Experience:'}</span>{' '}
                                        {req.organizerExperience}
                                      </div>
                                    )}
                                    {req.organizerSkills && (
                                      <div>
                                        <span className="font-bold">{isAr ? 'المهارات:' : 'Skills:'}</span>{' '}
                                        {req.organizerSkills}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {req.proposedChanges && (
                                  <div className="text-[11px] text-amber-700 dark:text-amber-200/90 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-1.5 mt-1 space-y-0.5">
                                    <div>
                                      {isAr ? 'التعديلات المقترحة:' : 'Proposed changes:'}{' '}
                                      {isAr ? req.proposedChanges.location.ar : req.proposedChanges.location.en} ·{' '}
                                      {isAr ? req.proposedChanges.schedule.ar : req.proposedChanges.schedule.en} ·{' '}
                                      {req.proposedChanges.dateRange} ({req.proposedChanges.capacity}{' '}
                                      {isAr ? 'مقعد' : 'seats'})
                                    </div>
                                  </div>
                                )}

                                {req.notes && (
                                  <p className="text-xs text-slate-600 dark:text-sky-100/75 line-clamp-2">
                                    {isAr ? req.notes.ar : req.notes.en}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center">
                              {renderStatusBadge(req.status)}
                              <motion.button
                                type="button"
                                whileTap={tactileTap}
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
                                    reqType === 'become_organizer'
                                      ? isAr
                                        ? 'تم اعتماد العضو كمنظم نشاط وإشعاره بالترقية.'
                                        : 'Member approved as an Activity Organizer.'
                                      : reqType === 'edit_activity'
                                        ? isAr
                                          ? 'تمت الموافقة على التعديل وتحديث النشاط.'
                                          : 'Activity edit approved and applied.'
                                        : reqType === 'delete_activity'
                                          ? isAr
                                            ? 'تمت الموافقة على الحذف وإزالة النشاط.'
                                            : 'Activity deletion approved.'
                                          : isAr
                                            ? 'تم قبول طلب المشارك بنجاح.'
                                            : 'Participant request approved.'
                                  );
                                }}
                                title={isAr ? 'قبول' : 'Approve'}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>{isAr ? 'قبول' : 'Accept'}</span>
                              </motion.button>
                              {reqType === 'enrollment' && req.status !== 'waitlisted' && (
                                <motion.button
                                  type="button"
                                  whileTap={tactileTap}
                                  onClick={() => {
                                    onUpdateRequestStatus(req.id, 'waitlisted');
                                    showFeedback(
                                      isAr
                                        ? 'تم إدراج الطلب في قائمة الانتظار وإشعار المشارك.'
                                        : 'Participant added to waitlist.'
                                    );
                                  }}
                                  title={isAr ? 'قائمة انتظار' : 'Waitlist'}
                                  className="px-3 py-1.5 rounded-lg border border-sky-400/45 bg-sky-500/15 hover:bg-[#0284c7] hover:text-white text-[#0284c7] dark:text-[#38bdf8] text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                >
                                  <Clock className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'قائمة انتظار' : 'Waitlist'}</span>
                                </motion.button>
                              )}
                              <motion.button
                                type="button"
                                whileTap={tactileTap}
                                onClick={() => {
                                  setRejectTargetReq(req);
                                  setRejectReasonInput('');
                                }}
                                title={isAr ? 'رفض' : 'Decline'}
                                className="px-3 py-1.5 rounded-lg bg-slate-600 hover:bg-red-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>{isAr ? 'رفض' : 'Decline'}</span>
                              </motion.button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Supervisor's own Edit / Delete requests awaiting Site Manager approval */}
                  {activeRole === 'supervisor' && supervisorChangeRequests.length > 0 && (
                    <div className="pt-5 mt-5 border-t border-sky-900/10 dark:border-sky-300/18 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-display font-bold text-sm text-[#08203a] dark:text-white">
                          {isAr
                            ? 'طلبات تعديل وحذف الأنشطة (بانتظار موافقة مدير الموقع)'
                            : 'Activity Edit & Delete Requests (Awaiting Site Manager)'}
                        </h4>
                      </div>
                      <div className="space-y-2.5">
                        {supervisorChangeRequests.map((req) => (
                          <div
                            key={req.id}
                            className="rounded-xl erth-glass-subtle p-3.5 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                    req.requestType === 'delete_activity'
                                      ? 'bg-red-500/15 text-red-600 dark:text-red-300 border border-red-500/30'
                                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                                  }`}
                                >
                                  {req.requestType === 'delete_activity'
                                    ? isAr
                                      ? 'طلب حذف نشاط'
                                      : 'Delete Request'
                                    : isAr
                                      ? 'طلب تعديل نشاط'
                                      : 'Edit Request'}
                                </span>
                                <span className="text-xs font-bold text-[#08203a] dark:text-white">
                                  {isAr ? req.activityTitle.ar : req.activityTitle.en}
                                </span>
                              </div>
                              {req.notes && (
                                <p className="text-[11px] text-slate-500 dark:text-sky-100/70">
                                  {isAr ? req.notes.ar : req.notes.en}
                                </p>
                              )}
                            </div>
                            {renderStatusBadge(req.status)}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {sidebarTab === 'activities' && (
            <div className="space-y-5">
              {activeRole === 'member' ? (
                <div className="rounded-2xl erth-member-surface p-5 sm:p-6 space-y-6">
                  {(() => {
                    const availableList = activities.filter(
                      (a) =>
                        (!a.publicationStatus || a.publicationStatus === 'published') &&
                        !enrolledActivityIds.includes(a.id) &&
                        a.status !== 'closed'
                    );
                    const activityRequests = myMemberRequests.filter(
                      (r) => !r.requestType || r.requestType === 'enrollment' || r.requestType === 'organize'
                    );

                    const renderExpandedDetails = (act: ClubActivity) => {
                      if (expandedMemberActivityId !== act.id) return null;
                      return (
                        <div className="mt-3 pt-3 border-t border-sky-300/20 space-y-2 text-xs text-sky-100/85">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div className="rounded-lg bg-[#021124]/65 border border-sky-300/18 px-3 py-2">
                              <span className="text-[11px] font-bold text-[#38bdf8] block">
                                {isAr ? 'المشرف المسؤول' : 'Supervisor'}
                              </span>
                              <span className="text-white">
                                {isAr ? act.supervisor.ar : act.supervisor.en}
                              </span>
                            </div>
                            <div className="rounded-lg bg-[#021124]/65 border border-sky-300/18 px-3 py-2">
                              <span className="text-[11px] font-bold text-[#fb923c] block">
                                {isAr ? 'الفترة الزمنية' : 'Date Range'}
                              </span>
                              <span className="text-white tabular-nums">
                                {act.dateRange}
                                {act.registrationDeadline
                                  ? isAr
                                    ? ` · آخر موعد: ${act.registrationDeadline}`
                                    : ` · Deadline: ${act.registrationDeadline}`
                                  : ''}
                              </span>
                            </div>
                          </div>
                          {act.ageGroup && (
                            <div className="rounded-lg bg-[#021124]/65 border border-sky-300/18 px-3 py-2">
                              <span className="text-[11px] font-bold text-[#38bdf8] block">
                                {isAr ? 'الفئة العمرية' : 'Age Group'}
                              </span>
                              <span className="text-white tabular-nums">
                                {isAr ? act.ageGroup.ar : act.ageGroup.en}
                              </span>
                            </div>
                          )}
                          {act.conditions && (
                            <div className="rounded-lg bg-[#021124]/65 border border-sky-300/18 px-3 py-2">
                              <span className="text-[11px] font-bold text-[#38bdf8] block mb-0.5">
                                {isAr ? 'شروط المشاركة' : 'Participation Conditions'}
                              </span>
                              <p className="whitespace-pre-line">{isAr ? act.conditions.ar : act.conditions.en}</p>
                            </div>
                          )}
                          {(act.detailedProgram || (act.programSections && act.programSections.length > 0)) && (
                            <div className="rounded-lg bg-[#021124]/65 border border-sky-300/18 px-3 py-2 space-y-1.5">
                              <span className="text-[11px] font-bold text-[#fb923c] block">
                                {isAr ? 'البرنامج التفصيلي' : 'Detailed Program'}
                              </span>
                              {act.detailedProgram && (
                                <p className="leading-relaxed whitespace-pre-line">
                                  {isAr ? act.detailedProgram.ar : act.detailedProgram.en}
                                </p>
                              )}
                              {act.programSections && act.programSections.length > 0 && (
                                <div className="space-y-1 pt-1">
                                  {act.programSections.map((sec, idx) => (
                                    <div key={sec.id || idx} className="text-[11px] flex flex-wrap justify-between gap-2 border-t border-sky-300/15 pt-1">
                                      <span className="font-bold text-white">{idx + 1}. {sec.title}</span>
                                      {sec.timing && <span className="text-[#fb923c] font-mono">{sec.timing}</span>}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                          {act.additionalDetails && (
                            <div className="rounded-lg bg-[#021124]/65 border border-sky-300/18 px-3 py-2">
                              <span className="text-[11px] font-bold text-[#38bdf8] block mb-0.5">
                                {isAr ? 'تفاصيل وإرشادات إضافية' : 'Additional Details'}
                              </span>
                              <p className="leading-relaxed whitespace-pre-line">
                                {isAr ? act.additionalDetails.ar : act.additionalDetails.en}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    };

                    return (
                      <>
                        {/* Member Activities Header & 3-Section Filter Switcher */}
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-sky-300/20">
                          <div>
                            <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                              <Calendar className="w-5 h-5 text-[#fb923c]" />
                              <span>{isAr ? 'أنشطتي وفعاليات النادي' : 'My Activities & Club Events'}</span>
                            </h3>
                            <p className="text-xs text-sky-100/75 mt-0.5">
                              {isAr
                                ? 'استعرض الأنشطة القادمة، الأنشطة التي شاركت فيها، وحالة التسجيلات المرتبطة بالأنشطة.'
                                : 'Browse upcoming activities, your participated activities, and activity registration statuses.'}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#021124]/80 border border-sky-300/20 self-start lg:self-center">
                            {(
                              [
                                { id: 'all' as const, ar: 'عرض الكل', en: 'All Sections' },
                                {
                                  id: 'available' as const,
                                  ar: `القادمة (${availableList.length})`,
                                  en: `Upcoming (${availableList.length})`,
                                },
                                {
                                  id: 'enrolled' as const,
                                  ar: `المشارك فيها (${enrolledActivities.length})`,
                                  en: `Enrolled (${enrolledActivities.length})`,
                                },
                                {
                                  id: 'registrations' as const,
                                  ar: `التسجيلات (${activityRequests.length})`,
                                  en: `Registrations (${activityRequests.length})`,
                                },
                              ] as const
                            ).map((tab) => {
                              const active = memberActivityTab === tab.id;
                              return (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() => setMemberActivityTab(tab.id)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                                    active
                                      ? 'bg-gradient-to-l from-[#f97316] to-[#ea580c] text-white shadow-sm'
                                      : 'text-sky-100/80 hover:text-white hover:bg-white/5'
                                  }`}
                                >
                                  {isAr ? tab.ar : tab.en}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* SECTION 1: الأنشطة القادمة (Upcoming / Available Activities) */}
                        {(memberActivityTab === 'all' || memberActivityTab === 'available') && (
                          <section className="space-y-3.5">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="font-display font-bold text-base text-white flex items-center gap-2">
                                <Sparkles className="w-4 h-4 text-[#fb923c]" />
                                <span>{isAr ? 'الأنشطة القادمة' : 'Upcoming Activities'}</span>
                              </h4>
                              <span className="text-xs font-bold text-[#38bdf8] tabular-nums">
                                {isAr
                                  ? `${availableList.length} متاحة للتسجيل`
                                  : `${availableList.length} open`}
                              </span>
                            </div>

                            {availableList.length === 0 ? (
                              <div className="py-8 rounded-xl border border-dashed border-sky-300/25 text-center text-sm text-sky-100/75 px-4">
                                {isAr
                                  ? 'لقد سجلت في جميع الأنشطة القادمة المتاحة حالياً.'
                                  : 'You are enrolled in all currently upcoming activities.'}
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {availableList.map((act) => {
                                  const catInfo = ACTIVITY_CATEGORIES.find(
                                    (c) => c.id === act.category
                                  );
                                  const seatsRemaining = Math.max(
                                    0,
                                    act.capacity - act.participantsCount
                                  );
                                  const isExpanded = expandedMemberActivityId === act.id;
                                  return (
                                    <div
                                      key={act.id}
                                      className="rounded-xl erth-member-card-inner p-4 flex flex-col justify-between gap-3"
                                    >
                                      <div className="flex items-start gap-3.5">
                                        <SafeImage
                                          src={act.image}
                                          alt={isAr ? act.title.ar : act.title.en}
                                          className="w-20 h-16 rounded-lg object-contain bg-[#021327] p-0.5 shrink-0 border border-sky-300/20"
                                        />
                                        <div className="flex-1 min-w-0">
                                          {catInfo && (
                                            <div className="text-[11px] font-bold text-[#38bdf8] mb-0.5">
                                              {isAr ? catInfo.name.ar : catInfo.name.en}
                                            </div>
                                          )}
                                          <div className="font-bold text-sm text-white line-clamp-1">
                                            {isAr ? act.title.ar : act.title.en}
                                          </div>
                                          <p className="text-xs text-sky-100/75 line-clamp-2 mt-0.5">
                                            {isAr ? act.description.ar : act.description.en}
                                          </p>
                                        </div>
                                      </div>

                                      <div className="space-y-2.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-sky-100/75 tabular-nums">
                                          <span>{isAr ? act.schedule.ar : act.schedule.en}</span>
                                          <span className="font-semibold text-[#38bdf8]">
                                            {isAr
                                              ? `متاح ${seatsRemaining} من ${act.capacity}`
                                              : `${seatsRemaining} / ${act.capacity} left`}
                                          </span>
                                        </div>
                                        <div className="text-[11px] text-sky-100/70 flex items-center gap-1.5">
                                          <MapPin className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                                          <span className="truncate">
                                            {isAr ? act.location.ar : act.location.en}
                                          </span>
                                        </div>
                                        <TideProgressBar
                                          value={act.participantsCount}
                                          max={Math.max(act.capacity, 1)}
                                          heightClass="h-1.5"
                                        />

                                        <div className="flex items-center gap-2 pt-1">
                                          <motion.button
                                            type="button"
                                            whileTap={tactileTap}
                                            disabled={act.participantsCount >= act.capacity || act.status === 'closed'}
                                            onClick={() => {
                                              if (onEnrollActivity) {
                                                const res = onEnrollActivity(act, {
                                                  fullName: effectiveFullName,
                                                  phone: effectivePhone,
                                                  email: effectiveEmail,
                                                  gender: matchedMember?.gender || 'male',
                                                  avatarDataUrl: effectiveAvatar,
                                                });
                                                if (res && !res.ok) {
                                                  showFeedback(
                                                    isAr
                                                      ? res.errorAr || 'تعذر إرسال طلب التسجيل.'
                                                      : res.errorEn || 'Unable to submit enrollment.'
                                                  );
                                                  return;
                                                }
                                                showFeedback(
                                                  isAr
                                                    ? `تم إرسال طلب تسجيلك في "${act.title.ar}" وهو الآن قيد المراجعة.`
                                                    : `Enrolled in "${act.title.en}". Request is pending review.`
                                                );
                                              } else {
                                                onNavigate('activities');
                                              }
                                            }}
                                            className="flex-1 py-2 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-[0_6px_18px_rgba(249,115,22,0.32)] cursor-pointer"
                                          >
                                            {act.participantsCount >= act.capacity
                                              ? isAr
                                                ? 'مكتمل العدد'
                                                : 'Capacity Full'
                                              : isAr
                                                ? 'التسجيل في النشاط'
                                                : 'Enroll in Activity'}
                                          </motion.button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setExpandedMemberActivityId((prev) =>
                                                prev === act.id ? null : act.id
                                              )
                                            }
                                            className="px-3 py-2 rounded-xl border border-sky-300/25 bg-[#021124]/65 hover:border-[#38bdf8] text-xs font-bold text-[#38bdf8] inline-flex items-center gap-1 cursor-pointer shrink-0"
                                          >
                                            <span>{isAr ? 'التفاصيل' : 'Details'}</span>
                                            {isExpanded ? (
                                              <ChevronUp className="w-3.5 h-3.5" />
                                            ) : (
                                              <ChevronDown className="w-3.5 h-3.5" />
                                            )}
                                          </button>
                                        </div>

                                        {renderExpandedDetails(act)}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </section>
                        )}

                        {/* SECTION 2: الأنشطة المشارك فيها (Participated / Enrolled Activities) */}
                        {(memberActivityTab === 'all' || memberActivityTab === 'enrolled') && (
                          <section
                            className={`space-y-3.5 ${
                              memberActivityTab === 'all' ? 'pt-5 border-t border-sky-300/20' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="font-display font-bold text-base text-white flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-[#38bdf8]" />
                                <span>
                                  {isAr ? 'الأنشطة المشارك فيها' : 'Participated Activities'}
                                </span>
                              </h4>
                              <span className="text-xs font-bold text-[#fb923c] tabular-nums">
                                {isAr
                                  ? `${enrolledActivities.length} أنشطة`
                                  : `${enrolledActivities.length} enrolled`}
                              </span>
                            </div>

                            {enrolledActivities.length === 0 ? (
                              <div className="py-8 rounded-xl border border-dashed border-sky-300/25 text-center space-y-3 px-4">
                                <Calendar className="w-8 h-8 text-[#38bdf8] mx-auto opacity-80" />
                                <p className="text-sm text-sky-100/75">
                                  {isAr
                                    ? 'لم تسجل في أي نشاط بعد. تصفح قسم الأنشطة القادمة للاشتراك.'
                                    : 'You have not participated in any activities yet.'}
                                </p>
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {enrolledActivities.map((act) => {
                                  const matchingReq = myMemberRequests.find(
                                    (r) =>
                                      (!r.requestType || r.requestType === 'enrollment') &&
                                      r.activityId === act.id
                                  );
                                  const isExpanded = expandedMemberActivityId === act.id;
                                  return (
                                    <div
                                      key={act.id}
                                      className="rounded-xl erth-member-card-inner p-4 space-y-2.5"
                                    >
                                      <div className="flex items-start gap-3.5">
                                        <SafeImage
                                          src={act.image}
                                          alt={isAr ? act.title.ar : act.title.en}
                                          className="w-20 h-16 rounded-lg object-contain bg-[#021327] p-0.5 shrink-0 border border-sky-300/20"
                                        />
                                        <div className="flex-1 min-w-0 space-y-1.5">
                                          <div className="flex items-center justify-between gap-2">
                                            <div className="font-bold text-sm text-white truncate">
                                              {isAr ? act.title.ar : act.title.en}
                                            </div>
                                            {matchingReq ? (
                                              renderStatusBadge(matchingReq.status, true)
                                            ) : (
                                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/35">
                                                {isAr ? 'مشارك' : 'Enrolled'}
                                              </span>
                                            )}
                                          </div>
                                          <div className="text-xs text-sky-100/70 tabular-nums">
                                            {isAr ? act.schedule.ar : act.schedule.en} · {act.dateRange}
                                          </div>
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] text-sky-100/70 flex items-center gap-1 min-w-0">
                                              <MapPin className="w-3 h-3 text-[#38bdf8] shrink-0" />
                                              <span className="truncate">
                                                {isAr ? act.location.ar : act.location.en}
                                              </span>
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setExpandedMemberActivityId((prev) =>
                                                  prev === act.id ? null : act.id
                                                )
                                              }
                                              className="text-[11px] font-bold text-[#38bdf8] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
                                            >
                                              <span>{isAr ? 'التفاصيل' : 'Details'}</span>
                                              {isExpanded ? (
                                                <ChevronUp className="w-3 h-3" />
                                              ) : (
                                                <ChevronDown className="w-3 h-3" />
                                              )}
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                      {renderExpandedDetails(act)}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </section>
                        )}

                        {/* SECTION 3: التسجيلات والطلبات المرتبطة بالأنشطة (Activity Registrations & Requests) */}
                        {(memberActivityTab === 'all' || memberActivityTab === 'registrations') && (
                          <section
                            className={`space-y-3.5 ${
                              memberActivityTab === 'all' ? 'pt-5 border-t border-sky-300/20' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="font-display font-bold text-base text-white flex items-center gap-2">
                                <ClipboardList className="w-4 h-4 text-[#fb923c]" />
                                <span>
                                  {isAr
                                    ? 'التسجيلات والطلبات المرتبطة بالأنشطة'
                                    : 'Activity Registrations & Requests'}
                                </span>
                              </h4>
                              <button
                                type="button"
                                onClick={() => setSidebarTab('requests')}
                                className="text-xs font-bold text-[#38bdf8] hover:underline cursor-pointer"
                              >
                                {isAr ? 'إدارة كل الطلبات' : 'Manage All'}
                              </button>
                            </div>

                            {activityRequests.length === 0 ? (
                              <div className="py-7 rounded-xl border border-dashed border-sky-300/25 text-center text-xs text-sky-100/75 px-4">
                                {isAr
                                  ? 'لا توجد طلبات تسجيل أو تنظيم مرتبطة بالأنشطة حالياً.'
                                  : 'No activity registrations or proposals recorded yet.'}
                              </div>
                            ) : (
                              <div className="space-y-2.5">
                                {activityRequests.map((req) => (
                                  <div
                                    key={req.id}
                                    className="rounded-xl erth-member-card-inner p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                  >
                                    <div className="space-y-1 min-w-0">
                                      <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
                                        <span className="font-bold text-[#fb923c]">
                                          {req.requestType === 'organize'
                                            ? isAr
                                              ? 'مقترح نشاط'
                                              : 'Activity Proposal'
                                            : isAr
                                              ? 'تسجيل مشاركة'
                                              : 'Activity Registration'}
                                        </span>
                                        <span aria-hidden="true" className="text-sky-200/40">·</span>
                                        <span className="text-sky-100/65">{req.date}</span>
                                      </div>
                                      <div className="font-bold text-sm text-white truncate">
                                        {isAr ? req.activityTitle.ar : req.activityTitle.en}
                                      </div>
                                      {req.status === 'rejected' && req.rejectionReason && (
                                        <div className="text-[11px] text-red-200">
                                          {isAr ? 'السبب:' : 'Reason:'}{' '}
                                          {isAr ? req.rejectionReason.ar : req.rejectionReason.en}
                                        </div>
                                      )}
                                    </div>

                                    <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
                                      {renderStatusBadge(req.status, true)}
                                      <button
                                        type="button"
                                        onClick={() => setSidebarTab('requests')}
                                        className="px-3 py-1.5 rounded-lg border border-sky-300/25 bg-[#021124]/65 hover:border-[#38bdf8] text-xs font-bold text-[#38bdf8] cursor-pointer"
                                      >
                                        {isAr ? 'التفاصيل' : 'View'}
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </section>
                        )}
                      </>
                    );
                  })()}
                </div>
              ) : activeRole === 'supervisor' ? (
                <Suspense fallback={<PanelLoadingFallback isAr={isAr} />}>
                <SupervisorActivitiesPanel
                  language={language}
                  supervisedActivities={supervisedActivities}
                  pendingEditByActivityId={pendingEditByActivityId}
                  pendingDeleteByActivityId={pendingDeleteByActivityId}
                  onOpenAddActivity={(defaultStatus) => openAddActivityModal(defaultStatus)}
                  onOpenEditActivity={openEditActivityModal}
                  onRequestDeleteActivity={(act) => {
                    setDeleteTargetActivity(act);
                    setDeleteReason('');
                  }}
                  onDirectDeleteDraft={(act) => {
                    setDeleteTargetActivity(act);
                    setDeleteReason('');
                  }}
                  onSubmitDraftForApproval={async (activityId) => {
                    const res = await onSubmitActivityForApproval?.(activityId);
                    if (res && !res.ok) {
                      showFeedback(
                        (isAr ? res.errorAr : res.errorEn) ||
                          (isAr ? 'تعذر إرسال النشاط للموافقة.' : 'Could not submit draft.')
                      );
                      return res;
                    }
                    showFeedback(
                      isAr
                        ? 'تم إرسال النشاط بانتظار موافقة مدير الموقع للنشر.'
                        : 'Draft submitted to Site Manager for approval.'
                    );
                    return res;
                  }}
                />
                </Suspense>
              ) : (
                <Suspense fallback={<PanelLoadingFallback isAr={isAr} />}>
                <AdminActivitiesPanel
                  language={language}
                  activities={activities}
                  members={members}
                  eligibleOrganizers={eligibleOrganizers}
                  activityReports={activityReports}
                  onOpenAddActivity={() => openAddActivityModal()}
                  onOpenEditActivity={openEditActivityModal}
                  onDeleteActivity={(act) => {
                    setDeleteTargetActivity(act);
                    setDeleteReason('');
                  }}
                  onAssignSupervisor={onAssignActivitySupervisor}
                  onTogglePublication={onToggleActivityPublication}
                  showFeedback={showFeedback}
                />
                </Suspense>
              )}
            </div>
          )}

          {sidebarTab === 'certificates' && activeRole !== 'admin' && (
            <div
              className={`rounded-2xl p-6 space-y-5 ${
                isMemberPortal ? 'erth-member-surface' : 'erth-glass'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3
                    className={`font-display font-bold text-lg flex items-center gap-2 ${
                      isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                    }`}
                  >
                    <Award className="w-5 h-5 text-[#fb923c]" />
                    <span>
                      {activeRole === 'member'
                        ? isAr
                          ? 'شهاداتي'
                          : 'My Certificates'
                        : isAr
                          ? 'شهادات المشاركة والتكريم'
                          : 'Participation Certificates'}
                    </span>
                  </h3>
                  <p
                    className={`text-xs mt-0.5 ${
                      isMemberPortal ? 'text-sky-100/75' : 'text-slate-500 dark:text-sky-100/70'
                    }`}
                  >
                    {activeRole === 'supervisor'
                      ? isAr
                        ? 'شهادات الإشراف والتنظيم للأنشطة المشرف عليها وشهادات مشاركتك المعتمدة.'
                        : 'Activity organization & supervision certificates along with your participation awards.'
                      : isAr
                        ? 'استعرض، اطبع، أو حمّل شهادات مشاركتك الرسمية في أنشطة نادي إرث.'
                        : 'View, print, or download your official Erth Club participation certificates.'}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                  <span
                    className={
                      isMemberPortal ? 'text-emerald-300' : 'text-emerald-600 dark:text-emerald-300'
                    }
                  >
                    {isAr
                      ? `المعتمدة: ${earnedCertificates.filter((c) => c.verified).length}`
                      : `Verified: ${earnedCertificates.filter((c) => c.verified).length}`}
                  </span>
                </div>
              </div>

              {earnedCertificates.length === 0 ? (
                <div
                  className={`py-12 rounded-xl border border-dashed text-center space-y-3 px-4 ${
                    isMemberPortal
                      ? 'border-sky-300/25'
                      : 'border-sky-900/20 dark:border-sky-300/25'
                  }`}
                >
                  <Award className="w-10 h-10 text-[#fb923c] mx-auto opacity-85" />
                  <p
                    className={`text-sm ${
                      isMemberPortal ? 'text-sky-100/80' : 'text-slate-500 dark:text-sky-100/75'
                    }`}
                  >
                    {isAr
                      ? 'لا توجد شهادات مشاركة صادرة بعد. سجّل في أحد أنشطة النادي وتابع تأكيد حضورك لإصدار شهادتك.'
                      : 'No certificates issued yet. Enroll in a club activity and get your attendance confirmed to earn your certificate.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSidebarTab('activities')}
                    className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] text-white text-xs font-bold cursor-pointer"
                  >
                    {isAr ? 'استعراض الأنشطة' : 'Browse Activities'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {earnedCertificates.map((cert) => (
                    <div
                      key={cert.id}
                      className={`rounded-xl p-4 flex flex-col justify-between gap-3 ${
                        isMemberPortal ? 'erth-member-card-inner' : 'erth-glass-subtle'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div
                            className={`text-[11px] font-bold ${
                              isMemberPortal ? 'text-[#38bdf8]' : 'text-[#0284c7] dark:text-[#38bdf8]'
                            }`}
                          >
                            {cert.kind === 'organization'
                              ? isAr
                                ? 'شهادة إشراف وتنظيم'
                                : 'Organization Certificate'
                              : isAr
                                ? 'شهادة مشاركة'
                                : 'Participation Certificate'}
                          </div>
                          <div
                            className={`font-bold text-sm line-clamp-1 ${
                              isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                            }`}
                          >
                            {isAr ? cert.activityTitle.ar : cert.activityTitle.en}
                          </div>
                          <div
                            className={`text-[11px] font-mono tabular-nums ${
                              isMemberPortal ? 'text-sky-100/70' : 'text-slate-500 dark:text-sky-100/65'
                            }`}
                          >
                            {cert.certificateNumber} · {cert.issuedDate}
                          </div>
                        </div>

                        <span
                          className={`text-[11px] font-bold shrink-0 inline-flex items-center gap-1 ${
                            cert.verified
                              ? isMemberPortal
                                ? 'text-emerald-300'
                                : 'text-emerald-600 dark:text-emerald-300'
                              : isMemberPortal
                                ? 'text-amber-300'
                                : 'text-amber-600 dark:text-amber-300'
                          }`}
                        >
                          {cert.verified ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {cert.verified
                              ? isAr
                                ? 'معتمدة'
                                : 'Verified'
                              : isAr
                                ? 'بانتظار التأكيد'
                                : 'Pending'}
                          </span>
                        </span>
                      </div>

                      <div
                        className={`space-y-2.5 pt-2 border-t ${
                          isMemberPortal
                            ? 'border-sky-300/18'
                            : 'border-sky-900/10 dark:border-sky-300/15'
                        }`}
                      >
                        <div
                          className={`text-[11px] truncate ${
                            isMemberPortal ? 'text-sky-100/70' : 'text-slate-500 dark:text-sky-100/70'
                          }`}
                        >
                          {isAr ? cert.location.ar : cert.location.en}
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <motion.button
                            type="button"
                            whileTap={tactileTap}
                            onClick={() => {
                              setCertAutoPrint(false);
                              setActiveCertificate(cert);
                            }}
                            className={`py-1.5 px-2 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                              isMemberPortal
                                ? 'border-sky-300/25 bg-[#021124]/65 hover:border-[#38bdf8] text-white'
                                : 'border-sky-900/15 dark:border-sky-300/25 bg-white/70 dark:bg-white/5 hover:border-[#38bdf8] text-[#08203a] dark:text-white'
                            }`}
                          >
                            <Eye className="w-3.5 h-3.5 text-[#38bdf8]" />
                            <span>{isAr ? 'معاينة' : 'Preview'}</span>
                          </motion.button>

                          <motion.button
                            type="button"
                            whileTap={tactileTap}
                            onClick={() => {
                              const ok = downloadCertificatePng(cert, isAr);
                              showFeedback(
                                ok
                                  ? isAr
                                    ? 'تم تحميل الشهادة بصيغة PNG بنجاح.'
                                    : 'Certificate PNG downloaded.'
                                  : isAr
                                    ? 'تعذر تحميل الشهادة حالياً.'
                                    : 'Unable to download certificate.'
                              );
                            }}
                            className="py-1.5 px-2 rounded-lg bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer shadow-sm"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{isAr ? 'تحميل' : 'Download'}</span>
                          </motion.button>

                          <motion.button
                            type="button"
                            whileTap={tactileTap}
                            onClick={() => {
                              setCertAutoPrint(true);
                              setActiveCertificate(cert);
                            }}
                            className={`py-1.5 px-2 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                              isMemberPortal
                                ? 'border-sky-300/30 bg-[#041d3c]/80 hover:border-[#38bdf8] text-[#38bdf8]'
                                : 'border-[#38bdf8]/40 bg-sky-500/10 hover:bg-[#0284c7] hover:text-white text-[#0284c7] dark:text-[#38bdf8]'
                            }`}
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>{isAr ? 'طباعة' : 'Print'}</span>
                          </motion.button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {sidebarTab === 'notifications' && activeRole !== 'admin' && (
            <div
              className={`rounded-2xl p-6 space-y-5 ${
                isMemberPortal ? 'erth-member-surface' : 'erth-glass'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3
                    className={`font-display font-bold text-lg flex items-center gap-2 ${
                      isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                    }`}
                  >
                    <Bell className="w-5 h-5 text-[#fb923c]" />
                    <span>{isAr ? 'الإشعارات والتنبيهات' : 'Notifications & Alerts'}</span>
                  </h3>
                  <p
                    className={`text-xs mt-0.5 tabular-nums ${
                      isMemberPortal ? 'text-sky-100/75' : 'text-slate-500 dark:text-sky-100/70'
                    }`}
                  >
                    {isAr
                      ? `${unreadRoleNotificationsCount} غير مقروءة · ${readRoleNotificationsCount} مقروءة · الإجمالي ${roleNotifications.length}`
                      : `${unreadRoleNotificationsCount} unread · ${readRoleNotificationsCount} read · ${roleNotifications.length} total`}
                  </p>
                </div>

                {unreadRoleNotificationsCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onMarkAllNotificationsRead?.()}
                    className={`px-3.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                      isMemberPortal
                        ? 'border-sky-300/30 bg-[#082b54]/70 hover:border-[#fb923c] text-[#38bdf8]'
                        : 'border-sky-900/15 dark:border-sky-300/25 bg-white/70 dark:bg-white/10 hover:border-[#f97316] text-[#0284c7] dark:text-[#38bdf8]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تحديد الكل كمقروء' : 'Mark All Read'}</span>
                  </button>
                )}
              </div>

              {/* Read Status Filter Bar (حالة القراءة) */}
              <div
                className={`flex flex-wrap items-center justify-between gap-3 pb-3 border-b ${
                  isMemberPortal ? 'border-sky-300/20' : 'border-sky-900/10 dark:border-sky-300/15'
                }`}
              >
                <div
                  className={`inline-flex items-center p-1 rounded-xl border ${
                    isMemberPortal
                      ? 'bg-[#021124]/80 border-sky-300/25'
                      : 'bg-sky-950/5 dark:bg-white/5 border-sky-900/10 dark:border-sky-300/15'
                  }`}
                >
                  {(
                    [
                      {
                        id: 'all' as const,
                        ar: `الكل (${roleNotifications.length})`,
                        en: `All (${roleNotifications.length})`,
                      },
                      {
                        id: 'unread' as const,
                        ar: `غير مقروءة (${unreadRoleNotificationsCount})`,
                        en: `Unread (${unreadRoleNotificationsCount})`,
                      },
                      {
                        id: 'read' as const,
                        ar: `مقروءة (${readRoleNotificationsCount})`,
                        en: `Read (${readRoleNotificationsCount})`,
                      },
                    ] as const
                  ).map((item) => {
                    const active = notifReadFilter === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setNotifReadFilter(item.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                          active
                            ? 'bg-gradient-to-l from-[#f97316] to-[#ea580c] text-white shadow-sm'
                            : isMemberPortal
                              ? 'text-sky-100/80 hover:text-white'
                              : 'text-slate-600 dark:text-sky-100/80 hover:text-[#0284c7] dark:hover:text-[#38bdf8]'
                        }`}
                      >
                        {isAr ? item.ar : item.en}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Category Filter Controls (نوع الإشعار) */}
              <div className="flex flex-wrap items-center gap-2">
                {notificationCategoryChips.map((chip) => {
                  const active = notifCategoryFilter === chip.id;
                  const count =
                    chip.id === 'all'
                      ? roleNotifications.length
                      : roleNotifications.filter((n) => n.category === chip.id).length;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setNotifCategoryFilter(chip.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#f97316] text-white shadow-sm'
                          : isMemberPortal
                            ? 'border border-sky-300/25 bg-[#082b54]/55 text-sky-100/85 hover:border-[#fb923c]'
                            : 'border border-sky-900/15 dark:border-sky-300/25 text-slate-600 dark:text-sky-100/80 hover:border-[#f97316]'
                      }`}
                    >
                      <span>{isAr ? chip.ar : chip.en}</span>
                      <span className="text-[11px] opacity-80 tabular-nums">({count})</span>
                    </button>
                  );
                })}
              </div>

              {filteredRoleNotifications.length === 0 ? (
                <div
                  className={`py-12 rounded-xl border border-dashed text-center space-y-2 px-4 ${
                    isMemberPortal
                      ? 'border-sky-300/25'
                      : 'border-sky-900/20 dark:border-sky-300/25'
                  }`}
                >
                  <Bell className="w-8 h-8 text-[#38bdf8] mx-auto opacity-75" />
                  <p
                    className={`text-sm ${
                      isMemberPortal ? 'text-sky-100/80' : 'text-slate-500 dark:text-sky-100/75'
                    }`}
                  >
                    {isAr
                      ? 'لا توجد إشعارات مطابقة للتصنيف وحالة القراءة المحددة.'
                      : 'No notifications match the selected type and read status.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredRoleNotifications.map((notif) => {
                    const catMeta = notificationCategoryChips.find(
                      (c) => c.id === notif.category
                    );
                    const isUrgent =
                      notif.category === 'membership_renewal' ||
                      notif.category === 'organizer_approval' ||
                      notif.category === 'proposal_approved';
                    return (
                      <div
                        key={notif.id}
                        onClick={() => {
                          if (!notif.read) onMarkNotificationRead?.(notif.id);
                        }}
                        className={`rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all cursor-pointer border ${
                          isMemberPortal
                            ? notif.read
                              ? 'erth-member-card-inner opacity-85'
                              : 'bg-[#082b54]/85 border-[#fb923c]/55 shadow-sm'
                            : notif.read
                              ? 'erth-glass-subtle opacity-85 border-sky-900/10 dark:border-sky-300/15'
                              : 'bg-orange-500/[0.08] dark:bg-sky-500/[0.12] border-[#f97316]/45 shadow-sm'
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                            <span
                              className={`font-bold ${
                                isUrgent
                                  ? isMemberPortal
                                    ? 'text-[#fb923c]'
                                    : 'text-[#f97316] dark:text-[#fb923c]'
                                  : isMemberPortal
                                    ? 'text-[#38bdf8]'
                                    : 'text-[#0284c7] dark:text-[#38bdf8]'
                              }`}
                            >
                              {catMeta ? (isAr ? catMeta.ar : catMeta.en) : notif.category}
                            </span>
                            <span
                              aria-hidden="true"
                              className={isMemberPortal ? 'text-sky-200/40' : 'text-slate-400'}
                            >
                              ·
                            </span>
                            <span
                              className={`font-semibold ${
                                notif.read
                                  ? isMemberPortal
                                    ? 'text-sky-100/65'
                                    : 'text-slate-500 dark:text-sky-100/60'
                                  : isMemberPortal
                                    ? 'text-emerald-300'
                                    : 'text-emerald-600 dark:text-emerald-300'
                              }`}
                            >
                              {notif.read
                                ? isAr
                                  ? 'مقروء'
                                  : 'Read'
                                : isAr
                                  ? 'غير مقروء'
                                  : 'Unread'}
                            </span>
                            <span
                              aria-hidden="true"
                              className={isMemberPortal ? 'text-sky-200/40' : 'text-slate-400'}
                            >
                              ·
                            </span>
                            <span
                              className={
                                isMemberPortal ? 'text-sky-100/65' : 'text-slate-500 dark:text-sky-100/60'
                              }
                            >
                              {notif.date}
                            </span>
                          </div>
                          <div
                            className={`font-bold text-sm ${
                              isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                            }`}
                          >
                            {isAr ? notif.title.ar : notif.title.en}
                          </div>
                          <p
                            className={`text-xs leading-relaxed ${
                              isMemberPortal ? 'text-sky-100/80' : 'text-slate-600 dark:text-sky-100/80'
                            }`}
                          >
                            {isAr ? notif.message.ar : notif.message.en}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          {notif.actionTab && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onMarkNotificationRead?.(notif.id);
                                setSidebarTab(notif.actionTab!);
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                isMemberPortal
                                  ? 'bg-[#f97316] hover:bg-[#fb923c] text-white'
                                  : 'bg-[#0284c7]/15 hover:bg-[#0284c7] text-[#0284c7] dark:text-[#38bdf8] hover:text-white'
                              }`}
                            >
                              {isAr ? 'فتح القسم' : 'Open'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onToggleNotificationRead) {
                                onToggleNotificationRead(notif.id);
                              } else {
                                onMarkNotificationRead?.(notif.id);
                              }
                            }}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                              isMemberPortal
                                ? 'border-sky-300/25 bg-[#021124]/65 text-sky-100/85 hover:border-[#fb923c]'
                                : 'border-sky-900/15 dark:border-sky-300/25 text-slate-600 dark:text-sky-100/80 hover:border-[#f97316]'
                            }`}
                          >
                            {notif.read
                              ? isAr
                                ? 'تمييز كغير مقروء'
                                : 'Mark Unread'
                              : isAr
                                ? 'تحديد كمقروء'
                                : 'Mark Read'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {sidebarTab === 'participants' && activeRole === 'supervisor' && (
            <Suspense fallback={<PanelLoadingFallback isAr={isAr} />}>
            <SupervisorParticipantsPanel
              language={language}
              supervisedActivities={supervisedActivities}
              supervisorEnrollmentRequests={supervisorEnrollmentRequests}
              filteredSupervisorParticipants={filteredSupervisorParticipants}
              participantActivityFilter={participantActivityFilter}
              setParticipantActivityFilter={setParticipantActivityFilter}
              participantStatusFilter={participantStatusFilter}
              setParticipantStatusFilter={setParticipantStatusFilter}
              participantSearch={participantSearch}
              setParticipantSearch={setParticipantSearch}
              dayCheckInMode={dayCheckInMode}
              setDayCheckInMode={setDayCheckInMode}
              supervisorCheckedInCount={supervisorCheckedInCount}
              supervisorSentMessages={supervisorSentMessages}
              onExportCsv={handleExportParticipantsCsv}
              onUpdateRequestStatus={onUpdateRequestStatus}
              onRejectParticipant={(p) => {
                setRejectTargetReq(p);
                setRejectReasonInput('');
              }}
              onToggleAttendanceConfirmed={onToggleAttendanceConfirmed}
              onToggleDayCheckIn={onToggleDayCheckIn}
              onOpenMessageModal={openMessageModal}
              renderStatusBadge={renderStatusBadge}
              showFeedback={showFeedback}
            />
            </Suspense>
          )}

          {sidebarTab === 'members' && activeRole === 'admin' && (
            <Suspense fallback={<PanelLoadingFallback isAr={isAr} />}>
            <AdminMembersPanel
              language={language}
              members={members}
              onOpenAddMember={() => setModalMode('member')}
              onUpdateMember={onUpdateMember}
              onDeleteMember={onDeleteMember}
              showFeedback={showFeedback}
            />
            </Suspense>
          )}

          {sidebarTab === 'permissions' && activeRole === 'admin' && (
            <Suspense fallback={<PanelLoadingFallback isAr={isAr} />}>
            <AdminPermissionsPanel
              language={language}
              rolePermissions={rolePermissions}
              members={members}
              onUpdateRolePermissions={onUpdateRolePermissions}
              onUpdateMember={onUpdateMember}
              showFeedback={showFeedback}
            />
            </Suspense>
          )}

          {sidebarTab === 'news' && activeRole === 'admin' && (
            <Suspense fallback={<PanelLoadingFallback isAr={isAr} />}>
            <AdminAnnouncementsNotificationsPanel
              language={language}
              news={news}
              notifications={notifications}
              members={members}
              onOpenPublishNews={() => setModalMode('news')}
              onUpdateNews={onUpdateNews}
              onDeleteNews={onDeleteNews}
              onSendAdminNotification={onSendAdminNotification}
              showFeedback={showFeedback}
            />
            </Suspense>
          )}

          {sidebarTab === 'news' && activeRole !== 'admin' && (
            <div
              className={`rounded-2xl p-6 ${
                isMemberPortal ? 'erth-member-surface' : 'erth-glass'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3
                  className={`font-display font-bold text-lg ${
                    isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                  }`}
                >
                  {isAr ? 'الإعلانات والأخبار' : 'News & Announcements'}
                </h3>
                {activeRole !== 'member' && (
                  <button
                    type="button"
                    onClick={() => setModalMode('news')}
                    className="px-4 py-2 rounded-lg bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white shadow-[0_6px_20px_rgba(249,115,22,0.35)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isAr ? 'نشر خبر جديد' : 'Publish News'}</span>
                  </button>
                )}
              </div>
              {news.length === 0 ? (
                <div
                  className={`py-10 rounded-xl border border-dashed text-center text-sm ${
                    isMemberPortal
                      ? 'border-sky-300/25 text-sky-100/75'
                      : 'border-sky-900/20 dark:border-sky-300/25 text-slate-500 dark:text-sky-100/75'
                  }`}
                >
                  {isAr
                    ? 'لا توجد أخبار أو إعلانات منشورة حالياً.'
                    : 'No news or announcements published yet.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {news.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-xl p-4 flex items-center justify-between gap-4 ${
                        isMemberPortal ? 'erth-member-card-inner' : 'erth-glass-subtle'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={item.image}
                          alt={isAr ? item.title.ar : item.title.en}
                          className="w-16 h-12 rounded-lg object-cover shrink-0"
                        />
                        <div>
                          <div
                            className={`font-bold text-sm ${
                              isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                            }`}
                          >
                            {isAr ? item.title.ar : item.title.en}
                          </div>
                          <div
                            className={`text-xs tabular-nums ${
                              isMemberPortal ? 'text-sky-100/70' : 'text-slate-500 dark:text-sky-100/65'
                            }`}
                          >
                            {isAr ? item.categoryLabel.ar : item.categoryLabel.en} ·{' '}
                            {isAr ? item.date.ar : item.date.en}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('news')}
                        className="text-xs font-bold text-[#38bdf8] hover:underline cursor-pointer shrink-0"
                      >
                        {isAr ? 'عرض' : 'Open'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {sidebarTab === 'settings' && (
            <div className="space-y-6">
              {/* SECTION 1: PERSONAL INFORMATION (Photo, Full Name, Phone) */}
              <div
                className={`rounded-2xl p-6 space-y-5 ${
                  isMemberPortal ? 'erth-member-surface' : 'erth-glass'
                }`}
              >
                <div
                  className={`border-b pb-4 ${
                    isMemberPortal
                      ? 'border-sky-300/20'
                      : 'border-sky-900/10 dark:border-sky-300/18'
                  }`}
                >
                  <h3
                    className={`font-display font-bold text-lg flex items-center gap-2 ${
                      isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                    }`}
                  >
                    <User className="w-5 h-5 text-[#fb923c]" />
                    <span>
                      {isMemberPortal
                        ? isAr
                          ? 'المعلومات الشخصية'
                          : 'Personal Information'
                        : isAr
                          ? 'بيانات الملف الشخصي'
                          : 'Profile Information'}
                    </span>
                  </h3>
                  <p
                    className={`text-xs sm:text-sm mt-1 ${
                      isMemberPortal ? 'text-sky-100/75' : 'text-slate-600 dark:text-sky-100/75'
                    }`}
                  >
                    {isAr
                      ? 'تعديل صورتك الشخصية، اسمك الكامل، ورقم هاتفك الظاهر في ملفك وبطاقة العضوية.'
                      : 'Update your personal photo, display name, and phone number.'}
                  </p>
                </div>

                <NoticeBanner
                  show={Boolean(settingsError)}
                  variant="error"
                  className={isMemberPortal ? '!bg-red-500/20 !border-red-400/40 !text-red-200' : ''}
                >
                  {settingsError}
                </NoticeBanner>

                <form onSubmit={handleSaveProfileInfo} className="space-y-5">
                  {/* Avatar Editor */}
                  <div
                    className={`rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-5 ${
                      isMemberPortal ? 'erth-member-card-inner' : 'erth-glass-subtle'
                    }`}
                  >
                    <div className="relative">
                      <AvatarIllustration
                        name={settingsFullName || effectiveFullName}
                        gender={profileInfo.gender}
                        variant={profileInfo.variant}
                        avatarUrl={settingsAvatar ?? undefined}
                        size="lg"
                        className="w-24 h-24"
                      />
                      <button
                        type="button"
                        onClick={() => settingsFileInputRef.current?.click()}
                        aria-label={isAr ? 'تغيير الصورة الشخصية' : 'Change personal photo'}
                        className="absolute -bottom-1 -left-1 w-8 h-8 rounded-full bg-[#f97316] hover:bg-[#fb923c] text-white border-2 border-[#03172e] flex items-center justify-center shadow-md cursor-pointer transition-colors"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex-1 text-center sm:text-start space-y-2">
                      <div
                        className={`font-display font-bold text-sm ${
                          isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                        }`}
                      >
                        {isAr ? 'الصورة الشخصية للحساب' : 'Profile Photo'}
                      </div>
                      <p
                        className={`text-xs ${
                          isMemberPortal ? 'text-sky-100/70' : 'text-slate-500 dark:text-sky-100/70'
                        }`}
                      >
                        {isAr
                          ? 'تظهر هذه الصورة في لوحة الحساب الرئيسية وبطاقة العضوية (PNG أو JPG حتى 2MB).'
                          : 'Displayed on your dashboard banner and membership card (PNG or JPG up to 2MB).'}
                      </p>
                      <div className="space-y-2 pt-1">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <input
                            type="url"
                            dir="ltr"
                            value={settingsAvatar && !/^data:/i.test(settingsAvatar) ? settingsAvatar : ''}
                            onChange={(e) => setSettingsAvatar(e.target.value || null)}
                            placeholder="https://example.com/avatar.jpg"
                            aria-label={isAr ? 'رابط الصورة الشخصية' : 'Profile photo URL'}
                            className={`flex-1 min-w-[200px] h-9 px-3 rounded-xl border text-xs focus:outline-none ${
                              isMemberPortal
                                ? 'border-sky-300/25 bg-[#021124]/75 text-white placeholder:text-sky-100/40 focus:border-[#38bdf8]'
                                : 'border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-slate-900 dark:text-white focus:border-[#0284c7] dark:focus:border-[#38bdf8]'
                            }`}
                          />

                          {settingsAvatar && (
                            <button
                              type="button"
                              onClick={() => setSettingsAvatar(null)}
                              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                                isMemberPortal
                                  ? 'border-red-400/35 bg-red-500/20 hover:bg-red-500/30 text-red-200'
                                  : 'border-red-500/25 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-300'
                              }`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{isAr ? 'إزالة الصورة' : 'Remove Photo'}</span>
                            </button>
                          )}
                        </div>
                        <input
                          ref={settingsFileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/jpg"
                          onChange={(e) => handleSettingsAvatarSelect(e.target.files?.[0])}
                          className="hidden"
                        />
                        <p className="text-[11px] text-slate-500 dark:text-sky-100/60">
                          {isAr
                            ? 'يدعم رابط صورة مباشر (https://). لا يتم حفظ صور base64 داخل قاعدة البيانات.'
                            : 'Supports direct https:// image URLs. Base64 images are not stored in the database.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Personal Details Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        className={`flex items-center gap-1.5 text-xs font-bold mb-1.5 ${
                          isMemberPortal ? 'text-sky-50' : 'text-slate-700 dark:text-sky-50'
                        }`}
                      >
                        <User className="w-3.5 h-3.5 text-[#fb923c]" />
                        <span>{isAr ? 'الاسم الكامل' : 'Full Name'}</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={settingsFullName}
                        onChange={(e) => setSettingsFullName(e.target.value)}
                        placeholder={isAr ? 'أدخل اسمك الكامل' : 'Enter your full name'}
                        className={`w-full h-11 px-3.5 rounded-xl border text-sm focus:outline-none ${
                          isMemberPortal
                            ? 'border-sky-300/25 bg-[#021124]/75 text-white focus:border-[#38bdf8]'
                            : 'border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-slate-900 dark:text-white focus:border-[#0284c7] dark:focus:border-[#38bdf8]'
                        }`}
                      />
                    </div>

                    <div>
                      <label
                        className={`flex items-center gap-1.5 text-xs font-bold mb-1.5 ${
                          isMemberPortal ? 'text-sky-50' : 'text-slate-700 dark:text-sky-50'
                        }`}
                      >
                        <Phone className="w-3.5 h-3.5 text-[#38bdf8]" />
                        <span>{isAr ? 'رقم الهاتف' : 'Phone Number'}</span>
                      </label>
                      <input
                        type="tel"
                        dir="ltr"
                        value={settingsPhone}
                        onChange={(e) => setSettingsPhone(e.target.value)}
                        placeholder="+213 555 000 000"
                        className={`w-full h-11 px-3.5 rounded-xl border text-sm focus:outline-none ${
                          isMemberPortal
                            ? 'border-sky-300/25 bg-[#021124]/75 text-white focus:border-[#38bdf8]'
                            : 'border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-slate-900 dark:text-white focus:border-[#0284c7] dark:focus:border-[#38bdf8]'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end pt-1">
                    <motion.button
                      type="submit"
                      whileTap={tactileTap}
                      className="px-6 py-2.5 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white shadow-[0_6px_20px_rgba(249,115,22,0.38)] text-xs sm:text-sm font-bold cursor-pointer"
                    >
                      {isAr ? 'حفظ المعلومات الشخصية' : 'Save Personal Info'}
                    </motion.button>
                  </div>
                </form>
              </div>

              {/* SECTION 2 (Member Dedicated Card): MEMBERSHIP INFORMATION */}
              {isMemberPortal && (
                <div className="rounded-2xl erth-member-surface p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-sky-300/20">
                    <div>
                      <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-[#38bdf8]" />
                        <span>{isAr ? 'معلومات العضوية' : 'Membership Information'}</span>
                      </h3>
                      <p className="text-xs sm:text-sm text-sky-100/75 mt-1">
                        {isAr
                          ? 'بيانات عضويتك الرسمية في نادي إرث الرقمية وحالتها الحالية.'
                          : 'Your official Erth Club membership details and active standing.'}
                      </p>
                    </div>
                    <motion.button
                      type="button"
                      whileTap={tactileTap}
                      onClick={() => setMembershipCardOpen(true)}
                      className="px-4 py-2 rounded-xl border border-[#fb923c]/45 bg-[#041d3c]/80 hover:bg-[#f97316] text-[#fb923c] hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-center"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>{isAr ? 'فتح البطاقة الرقمية' : 'Open Digital Card'}</span>
                    </motion.button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div className="rounded-xl erth-member-card-inner p-3.5 space-y-1">
                      <span className="text-[11px] text-sky-100/70 block">
                        {isAr ? 'رقم العضوية' : 'Membership ID'}
                      </span>
                      <span className="font-mono font-bold text-base text-[#38bdf8] tabular-nums">
                        #{effectiveMembershipNumber}
                      </span>
                    </div>

                    <div className="rounded-xl erth-member-card-inner p-3.5 space-y-1">
                      <span className="text-[11px] text-sky-100/70 block">
                        {isAr ? 'صفة الحساب' : 'Account Role'}
                      </span>
                      <span className="font-bold text-sm text-[#fb923c] block">
                        {effectiveRoleLabel}
                      </span>
                    </div>

                    <div className="rounded-xl erth-member-card-inner p-3.5 space-y-1">
                      <span className="text-[11px] text-sky-100/70 block">
                        {isAr ? 'حالة العضوية' : 'Status'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-sm font-bold text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'نشطة ومفعّلة' : 'Active'}</span>
                      </span>
                    </div>

                    <div className="rounded-xl erth-member-card-inner p-3.5 space-y-1">
                      <span className="text-[11px] text-sky-100/70 block">
                        {isAr ? 'تاريخ الانضمام' : 'Joined Date'}
                      </span>
                      <span className="font-mono font-bold text-sm text-white tabular-nums block">
                        {effectiveJoinedDate}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 3 (or 2 for Supervisor/Admin): ACCOUNT & SECURITY SETTINGS */}
              <div
                className={`rounded-2xl p-6 space-y-6 ${
                  isMemberPortal ? 'erth-member-surface' : 'erth-glass'
                }`}
              >
                <div
                  className={`border-b pb-4 ${
                    isMemberPortal
                      ? 'border-sky-300/20'
                      : 'border-sky-900/10 dark:border-sky-300/18'
                  }`}
                >
                  <h3
                    className={`font-display font-bold text-lg flex items-center gap-2 ${
                      isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                    }`}
                  >
                    <KeyRound className="w-5 h-5 text-[#38bdf8]" />
                    <span>
                      {isMemberPortal
                        ? isAr
                          ? 'إعدادات الحساب والأمان'
                          : 'Account & Security Settings'
                        : isAr
                          ? `بيانات تسجيل الدخول والأمان (${effectiveRoleLabel})`
                          : `Login Credentials & Security (${effectiveRoleLabel})`}
                    </span>
                  </h3>
                  <p
                    className={`text-xs sm:text-sm mt-1 ${
                      isMemberPortal ? 'text-sky-100/75' : 'text-slate-600 dark:text-sky-100/75'
                    }`}
                  >
                    {isAr
                      ? 'إدارة البريد الإلكتروني الخاص بتسجيل الدخول وتغيير كلمة سر حسابك بشكل منفصل عن بيانات الملف الشخصي.'
                      : 'Manage your sign-in email address and update your account password separately from profile info.'}
                  </p>
                </div>

                {/* Sign-In Email Sub-Form */}
                <div className="space-y-3">
                  <NoticeBanner
                    show={Boolean(loginEmailError)}
                    variant="error"
                    className={isMemberPortal ? '!bg-red-500/20 !border-red-400/40 !text-red-200' : ''}
                  >
                    {loginEmailError}
                  </NoticeBanner>
                  <NoticeBanner
                    show={Boolean(loginEmailSuccess)}
                    variant="success"
                    className={
                      isMemberPortal
                        ? '!bg-emerald-500/20 !border-emerald-400/40 !text-emerald-200'
                        : ''
                    }
                  >
                    {loginEmailSuccess}
                  </NoticeBanner>

                  <form
                    onSubmit={handleSaveLoginEmail}
                    className="flex flex-col sm:flex-row sm:items-end gap-3"
                  >
                    <div className="flex-1">
                      <label
                        className={`flex items-center gap-1.5 text-xs font-bold mb-1.5 ${
                          isMemberPortal ? 'text-sky-50' : 'text-slate-700 dark:text-sky-50'
                        }`}
                      >
                        <Mail className="w-3.5 h-3.5 text-[#38bdf8]" />
                        <span>
                          {isAr ? 'البريد الإلكتروني لتسجيل الدخول' : 'Sign-In Email Address'}
                        </span>
                      </label>
                      <input
                        type="email"
                        required
                        dir="ltr"
                        value={settingsEmail}
                        onChange={(e) => setSettingsEmail(e.target.value)}
                        placeholder="name@example.com"
                        className={`w-full h-11 px-3.5 rounded-xl border text-sm focus:outline-none ${
                          isMemberPortal
                            ? 'border-sky-300/25 bg-[#021124]/75 text-white focus:border-[#38bdf8]'
                            : 'border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-slate-900 dark:text-white focus:border-[#0284c7] dark:focus:border-[#38bdf8]'
                        }`}
                      />
                    </div>
                    <motion.button
                      type="submit"
                      whileTap={tactileTap}
                      className={`h-11 px-5 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer shrink-0 ${
                        isMemberPortal
                          ? 'border-sky-300/35 bg-[#082b54]/75 hover:bg-[#38bdf8] text-[#38bdf8] hover:text-[#021124]'
                          : 'border-[#38bdf8]/45 bg-sky-500/10 hover:bg-[#0284c7] hover:text-white text-[#0284c7] dark:text-[#38bdf8]'
                      }`}
                    >
                      {isAr ? 'تحديث بريد الدخول' : 'Update Sign-In Email'}
                    </motion.button>
                  </form>
                </div>

                {/* Change Password Sub-Form — Applied to ALL 3 Accounts */}
                <div
                  className={`pt-5 border-t space-y-4 ${
                    isMemberPortal
                      ? 'border-sky-300/20'
                      : 'border-sky-900/10 dark:border-sky-300/18'
                  }`}
                >
                  <div>
                    <h4
                      className={`font-display font-bold text-base flex items-center gap-2 ${
                        isMemberPortal ? 'text-white' : 'text-[#08203a] dark:text-white'
                      }`}
                    >
                      <Lock className="w-4 h-4 text-[#fb923c]" />
                      <span>{isAr ? 'تغيير كلمة السر' : 'Change Password'}</span>
                    </h4>
                    <p
                      className={`text-xs mt-0.5 ${
                        isMemberPortal ? 'text-sky-100/70' : 'text-slate-500 dark:text-sky-100/70'
                      }`}
                    >
                      {isAr
                        ? 'حدّث كلمة سر حسابك الحالية لحماية بياناتك والدخول الآمن.'
                        : 'Update your account password to keep your portal access secure.'}
                    </p>
                  </div>

                  <NoticeBanner
                    show={Boolean(passwordError)}
                    variant="error"
                    className={isMemberPortal ? '!bg-red-500/20 !border-red-400/40 !text-red-200' : ''}
                  >
                    {passwordError}
                  </NoticeBanner>
                  <NoticeBanner
                    show={Boolean(passwordSuccess)}
                    variant="success"
                    className={
                      isMemberPortal
                        ? '!bg-emerald-500/20 !border-emerald-400/40 !text-emerald-200'
                        : ''
                    }
                  >
                    {passwordSuccess}
                  </NoticeBanner>

                  <form onSubmit={handleChangePasswordSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label
                        className={`flex items-center gap-1.5 text-xs font-bold mb-1.5 ${
                          isMemberPortal ? 'text-sky-50' : 'text-slate-700 dark:text-sky-50'
                        }`}
                      >
                        <Lock className="w-3.5 h-3.5 text-[#38bdf8]" />
                        <span>
                          {hasExistingPassword
                            ? isAr
                              ? 'كلمة السر الحالية *'
                              : 'Current Password *'
                            : isAr
                              ? 'كلمة السر الحالية (اختياري)'
                              : 'Current Password (Optional)'}
                        </span>
                      </label>
                      <div className="relative">
                        <input
                          type={showCurrentPwd ? 'text' : 'password'}
                          required={hasExistingPassword}
                          value={currentPasswordInput}
                          onChange={(e) => setCurrentPasswordInput(e.target.value)}
                          placeholder="••••••••"
                          className={`w-full h-11 rounded-xl border text-sm focus:outline-none ${
                            isMemberPortal
                              ? 'border-sky-300/25 bg-[#021124]/75 text-white focus:border-[#38bdf8]'
                              : 'border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-slate-900 dark:text-white focus:border-[#0284c7] dark:focus:border-[#38bdf8]'
                          } ${isAr ? 'pr-3.5 pl-10' : 'pl-3.5 pr-10'}`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPwd((p) => !p)}
                          aria-label={isAr ? 'إظهار/إخفاء' : 'Toggle visibility'}
                          className={`absolute top-3 cursor-pointer ${
                            isMemberPortal
                              ? 'text-sky-200/70 hover:text-[#fb923c]'
                              : 'text-slate-400 hover:text-[#f97316]'
                          } ${isAr ? 'left-3' : 'right-3'}`}
                        >
                          {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        className={`flex items-center gap-1.5 text-xs font-bold mb-1.5 ${
                          isMemberPortal ? 'text-sky-50' : 'text-slate-700 dark:text-sky-50'
                        }`}
                      >
                        <KeyRound className="w-3.5 h-3.5 text-[#fb923c]" />
                        <span>{isAr ? 'كلمة السر الجديدة *' : 'New Password *'}</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPwd ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={newPasswordInput}
                          onChange={(e) => setNewPasswordInput(e.target.value)}
                          placeholder={isAr ? '6 أحرف على الأقل' : 'At least 6 chars'}
                          className={`w-full h-11 rounded-xl border text-sm focus:outline-none ${
                            isMemberPortal
                              ? 'border-sky-300/25 bg-[#021124]/75 text-white focus:border-[#38bdf8]'
                              : 'border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-slate-900 dark:text-white focus:border-[#0284c7] dark:focus:border-[#38bdf8]'
                          } ${isAr ? 'pr-3.5 pl-10' : 'pl-3.5 pr-10'}`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPwd((p) => !p)}
                          aria-label={isAr ? 'إظهار/إخفاء' : 'Toggle visibility'}
                          className={`absolute top-3 cursor-pointer ${
                            isMemberPortal
                              ? 'text-sky-200/70 hover:text-[#fb923c]'
                              : 'text-slate-400 hover:text-[#f97316]'
                          } ${isAr ? 'left-3' : 'right-3'}`}
                        >
                          {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        className={`flex items-center gap-1.5 text-xs font-bold mb-1.5 ${
                          isMemberPortal ? 'text-sky-50' : 'text-slate-700 dark:text-sky-50'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{isAr ? 'تأكيد كلمة السر *' : 'Confirm Password *'}</span>
                      </label>
                      <input
                        type={showNewPwd ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={confirmPasswordInput}
                        onChange={(e) => setConfirmPasswordInput(e.target.value)}
                        placeholder="••••••••"
                        className={`w-full h-11 px-3.5 rounded-xl border text-sm focus:outline-none ${
                          isMemberPortal
                            ? 'border-sky-300/25 bg-[#021124]/75 text-white focus:border-[#38bdf8]'
                            : 'border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-slate-900 dark:text-white focus:border-[#0284c7] dark:focus:border-[#38bdf8]'
                        }`}
                      />
                    </div>

                    <div className="sm:col-span-3 flex justify-end pt-1">
                      <motion.button
                        type="submit"
                        whileTap={tactileTap}
                        className={`px-5 py-2.5 rounded-xl text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm ${
                          isMemberPortal
                            ? 'bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316]'
                            : 'bg-[#0284c7] hover:bg-[#0369a1]'
                        }`}
                      >
                        <KeyRound className="w-4 h-4" />
                        <span>{isAr ? 'تحديث كلمة السر' : 'Update Password'}</span>
                      </motion.button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Quick Action GlassModal (Publish News / Add Activity / Edit Activity / Add Member) */}
      <GlassModal
        isOpen={Boolean(modalMode)}
        onClose={() => {
          if (isSubmittingActivity) return;
          setModalMode(null);
          setEditingActivity(null);
          setActFieldErrors({});
          setActFormError(null);
        }}
        maxWidthClass={
          modalMode === 'activity' || modalMode === 'edit-activity' ? 'max-w-3xl' : 'max-w-md'
        }
        ariaLabel={
          modalMode === 'news'
            ? isAr
              ? 'نشر خبر / إعلان جديد'
              : 'Publish News / Announcement'
            : modalMode === 'activity'
              ? isAr
                ? 'إضافة نشاط جديد'
                : 'Add New Activity'
              : modalMode === 'edit-activity'
                ? isAr
                  ? 'تعديل بيانات النشاط'
                  : 'Edit Activity'
                : isAr
                  ? 'إضافة عضو جديد'
                  : 'Add New Member'
        }
      >
        <div className="flex items-center justify-between border-b border-sky-900/10 dark:border-sky-300/18 pb-3 mb-4">
          <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white">
            {modalMode === 'news'
              ? isAr
                ? 'نشر خبر / إعلان جديد'
                : 'Publish News / Announcement'
              : modalMode === 'activity'
                ? isAr
                  ? 'إضافة نشاط جديد'
                  : 'Add New Activity'
                : modalMode === 'edit-activity'
                  ? activeRole === 'supervisor' &&
                    editingActivity &&
                    editingActivity.publicationStatus !== 'draft' &&
                    editingActivity.publicationStatus !== 'rejected'
                    ? isAr
                      ? 'تعديل النشاط (يتطلب موافقة مدير الموقع)'
                      : 'Edit Activity (Requires Approval)'
                    : isAr
                      ? 'تعديل بيانات النشاط'
                      : 'Edit Activity'
                  : isAr
                    ? 'إضافة عضو جديد'
                    : 'Add New Member'}
          </h3>
          <button
            type="button"
            disabled={isSubmittingActivity}
            onClick={() => {
              setModalMode(null);
              setEditingActivity(null);
              setActFieldErrors({});
              setActFormError(null);
            }}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="p-1 rounded-lg hover:bg-sky-950/5 dark:hover:bg-white/10 cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleQuickSubmit} noValidate className="space-y-4">
          {actFormError && (modalMode === 'activity' || modalMode === 'edit-activity') && (
            <div
              role="alert"
              className="rounded-xl bg-red-500/12 border border-red-500/35 p-3 text-xs font-semibold text-red-700 dark:text-red-200 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
              <span>{actFormError}</span>
            </div>
          )}

          {modalMode === 'activity' && activeRole === 'supervisor' && (
            <div className="rounded-xl erth-glass-subtle p-3 space-y-2">
              <div className="text-xs font-bold text-[#08203a] dark:text-white">
                {isAr ? 'حالة تقديم النشاط' : 'Submission Mode'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setActPubStatusChoice('pending_approval')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    actPubStatusChoice === 'pending_approval'
                      ? 'bg-gradient-to-l from-[#f97316] to-[#ea580c] text-white shadow-sm'
                      : 'border border-sky-900/15 dark:border-sky-300/25 text-slate-700 dark:text-sky-100'
                  }`}
                >
                  {isAr ? 'إرسال لموافقة المدير' : 'Submit for Approval'}
                </button>
                <button
                  type="button"
                  onClick={() => setActPubStatusChoice('draft')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    actPubStatusChoice === 'draft'
                      ? 'bg-[#0284c7] text-white shadow-sm'
                      : 'border border-sky-900/15 dark:border-sky-300/25 text-slate-700 dark:text-sky-100'
                  }`}
                >
                  {isAr ? 'حفظ كمسودة' : 'Save as Draft'}
                </button>
              </div>
            </div>
          )}

          {modalMode === 'edit-activity' &&
            activeRole === 'supervisor' &&
            editingActivity &&
            editingActivity.publicationStatus !== 'draft' &&
            editingActivity.publicationStatus !== 'rejected' && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                <span>
                  {isAr
                    ? 'ملاحظة: سيبقى النشاط المنشور حالياً بدون تغيير، ويُحفظ هذا التعديل كطلب بانتظار موافقة مدير الموقع.'
                    : 'Note: The published activity stays unchanged until the Site Manager approves this edit request.'}
                </span>
              </div>
            )}

          {modalMode === 'activity' || modalMode === 'edit-activity' ? (
            <div className="space-y-4">
              {/* Section A: Basic Information */}
              <div className="rounded-2xl erth-glass-subtle p-4 space-y-3 border border-sky-900/10 dark:border-sky-300/18">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#08203a] dark:text-white pb-2 border-b border-sky-900/10 dark:border-sky-300/15">
                  <FileText className="w-4 h-4 text-[#f97316]" />
                  <span>{isAr ? 'أ. المعلومات الأساسية' : 'A. Basic Information'}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                      {isAr ? 'اسم النشاط *' : 'Activity Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={newTitle}
                      onChange={(e) => {
                        setNewTitle(e.target.value);
                        if (actFieldErrors.title) {
                          setActFieldErrors((prev) => ({ ...prev, title: undefined }));
                        }
                      }}
                      placeholder={
                        isAr ? 'مثال: ورشة المهارات القيادية للشباب' : 'e.g. Youth Leadership Workshop'
                      }
                      className={`w-full h-10 px-3.5 rounded-xl border bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none ${
                        actFieldErrors.title
                          ? 'border-red-500 focus:border-red-500'
                          : 'border-sky-900/15 dark:border-sky-300/25 focus:border-[#0284c7] dark:focus:border-[#38bdf8]'
                      }`}
                    />
                    {actFieldErrors.title && (
                      <p className="text-[11px] text-red-500 mt-1 font-medium">{actFieldErrors.title}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                      {isAr ? 'مجال النشاط *' : 'Category *'}
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as ActivityCategoryId)}
                      className="w-full h-10 px-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                    >
                      {ACTIVITY_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {isAr ? c.name.ar : c.name.en}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                    {isAr ? 'وصف النشاط *' : 'Activity Description *'}
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={newDesc}
                    onChange={(e) => {
                      setNewDesc(e.target.value);
                      if (actFieldErrors.description) {
                        setActFieldErrors((prev) => ({ ...prev, description: undefined }));
                      }
                    }}
                    placeholder={
                      isAr
                        ? 'اكتب وصفاً واضحاً وشاملاً يوضح أهداف النشاط ومخرجاته للمشاركين...'
                        : 'Write a clear description of the activity objectives and outcomes...'
                    }
                    className={`w-full p-3 rounded-xl border bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none ${
                      actFieldErrors.description
                        ? 'border-red-500 focus:border-red-500'
                        : 'border-sky-900/15 dark:border-sky-300/25 focus:border-[#0284c7] dark:focus:border-[#38bdf8]'
                    }`}
                  />
                  {actFieldErrors.description && (
                    <p className="text-[11px] text-red-500 mt-1 font-medium">
                      {actFieldErrors.description}
                    </p>
                  )}
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                    <MapPin className="w-3.5 h-3.5 text-[#38bdf8]" />
                    <span>{isAr ? 'مكان النشاط *' : 'Activity Location *'}</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={actLocation}
                    onChange={(e) => {
                      setActLocation(e.target.value);
                      if (actFieldErrors.location) {
                        setActFieldErrors((prev) => ({ ...prev, location: undefined }));
                      }
                    }}
                    placeholder={isAr ? 'دار الشباب مراكب قدور - سوق أهراس' : 'Erth Club Main Hall'}
                    className={`w-full h-10 px-3.5 rounded-xl border bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none ${
                      actFieldErrors.location
                        ? 'border-red-500 focus:border-red-500'
                        : 'border-sky-900/15 dark:border-sky-300/25 focus:border-[#0284c7] dark:focus:border-[#38bdf8]'
                    }`}
                  />
                  {actFieldErrors.location && (
                    <p className="text-[11px] text-red-500 mt-1 font-medium">{actFieldErrors.location}</p>
                  )}
                </div>

                {/* Activity Image Upload Only (full uncropped preview) */}
                <div className="rounded-xl bg-white/45 dark:bg-[#021327]/45 border border-sky-900/10 dark:border-sky-300/15 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50">
                      <ImageIcon className="w-3.5 h-3.5 text-[#fb923c]" />
                      <span>{isAr ? 'صورة النشاط' : 'Activity Image'}</span>
                    </label>
                    <span className="text-[11px] text-slate-500 dark:text-sky-100/65">
                      {isAr ? 'PNG, JPG, WebP — حد أقصى 2MB' : 'PNG, JPG, WebP — Max 2MB'}
                    </span>
                  </div>

                  <input
                    ref={activityImageInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    onChange={(e) => handleActivityImageSelect(e.target.files?.[0])}
                    className="hidden"
                  />

                  {actImage ? (
                    <div className="space-y-3">
                      <div className="w-full h-52 rounded-xl bg-[#021327] border border-sky-900/15 dark:border-sky-300/25 p-2 flex items-center justify-center overflow-hidden">
                        <img
                          src={actImage}
                          alt={newTitle || (isAr ? 'معاينة صورة النشاط' : 'Activity preview')}
                          className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => activityImageInputRef.current?.click()}
                          className="px-3.5 py-2 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-white/10 hover:border-[#f97316] text-xs font-bold text-[#08203a] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5 text-[#f97316]" />
                          <span>{isAr ? 'استبدال الصورة' : 'Replace Image'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveActivityImage}
                          className="px-3.5 py-2 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-xs font-bold text-red-600 dark:text-red-300 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isAr ? 'إزالة الصورة' : 'Remove Image'}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => activityImageInputRef.current?.click()}
                      className="w-full rounded-xl border-2 border-dashed border-sky-900/20 dark:border-sky-300/30 hover:border-[#f97316] bg-white/40 dark:bg-[#021327]/50 py-7 px-4 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
                    >
                      <div className="w-11 h-11 rounded-full bg-orange-500/12 border border-[#f97316]/30 flex items-center justify-center">
                        <Upload className="w-5 h-5 text-[#f97316]" />
                      </div>
                      <span className="text-xs font-bold text-[#08203a] dark:text-white">
                        {isAr ? 'رفع صورة النشاط من جهازك' : 'Upload Activity Image from Device'}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-sky-100/70">
                        {isAr
                          ? 'تُعرض الصورة كاملة بأبعادها الأصلية دون قص'
                          : 'Image is displayed in full with its original proportions'}
                      </span>
                    </button>
                  )}

                  {actImageError && (
                    <p className="text-xs text-red-500 font-medium">{actImageError}</p>
                  )}
                </div>
              </div>

              {/* Section B: Target Audience */}
              <div className="rounded-2xl erth-glass-subtle p-4 space-y-3 border border-sky-900/10 dark:border-sky-300/18">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-sky-900/10 dark:border-sky-300/15">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#08203a] dark:text-white">
                    <Users className="w-4 h-4 text-[#f97316]" />
                    <span>{isAr ? 'ب. الفئة المستهدفة' : 'B. Target Audience'}</span>
                  </div>
                  {(() => {
                    const preview = formatAgeRangeBilingual(
                      actMinAge.trim() ? Number(actMinAge) : undefined,
                      actMaxAge.trim() ? Number(actMaxAge) : undefined
                    );
                    return preview ? (
                      <span className="text-[11px] font-bold text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
                        {isAr ? `المعاينة: ${preview.ar}` : `Preview: ${preview.en}`}
                      </span>
                    ) : null;
                  })()}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                      {isAr ? 'الحد الأدنى للعمر (سنة)' : 'Minimum Age (years)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={actMinAge}
                      onChange={(e) => {
                        setActMinAge(e.target.value);
                        if (actFieldErrors.minAge) {
                          setActFieldErrors((prev) => ({ ...prev, minAge: undefined }));
                        }
                      }}
                      placeholder={isAr ? 'مثال: 12' : 'e.g. 12'}
                      className={`w-full h-10 px-3.5 rounded-xl border bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none tabular-nums ${
                        actFieldErrors.minAge
                          ? 'border-red-500'
                          : 'border-sky-900/15 dark:border-sky-300/25 focus:border-[#0284c7]'
                      }`}
                    />
                    {actFieldErrors.minAge && (
                      <p className="text-[11px] text-red-500 mt-1 font-medium">{actFieldErrors.minAge}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                      {isAr ? 'الحد الأقصى للعمر (سنة)' : 'Maximum Age (years)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={actMaxAge}
                      onChange={(e) => {
                        setActMaxAge(e.target.value);
                        if (actFieldErrors.maxAge) {
                          setActFieldErrors((prev) => ({ ...prev, maxAge: undefined }));
                        }
                      }}
                      placeholder={isAr ? 'مثال: 18' : 'e.g. 18'}
                      className={`w-full h-10 px-3.5 rounded-xl border bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none tabular-nums ${
                        actFieldErrors.maxAge
                          ? 'border-red-500'
                          : 'border-sky-900/15 dark:border-sky-300/25 focus:border-[#0284c7]'
                      }`}
                    />
                    {actFieldErrors.maxAge && (
                      <p className="text-[11px] text-red-500 mt-1 font-medium">{actFieldErrors.maxAge}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Section C: Capacity & Registration */}
              <div className="rounded-2xl erth-glass-subtle p-4 space-y-3 border border-sky-900/10 dark:border-sky-300/18">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#08203a] dark:text-white pb-2 border-b border-sky-900/10 dark:border-sky-300/15">
                  <ClipboardList className="w-4 h-4 text-[#38bdf8]" />
                  <span>{isAr ? 'ج. السعة والتسجيل' : 'C. Capacity & Registration'}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                      {isAr ? 'الحد الأقصى للمقاعد المتاحة *' : 'Maximum Seats *'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={2000}
                      required
                      value={actCapacity}
                      onChange={(e) => {
                        setActCapacity(e.target.value);
                        if (actFieldErrors.capacity) {
                          setActFieldErrors((prev) => ({ ...prev, capacity: undefined }));
                        }
                      }}
                      className={`w-full h-10 px-3.5 rounded-xl border bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none tabular-nums ${
                        actFieldErrors.capacity
                          ? 'border-red-500'
                          : 'border-sky-900/15 dark:border-sky-300/25 focus:border-[#0284c7]'
                      }`}
                    />
                    {actFieldErrors.capacity && (
                      <p className="text-[11px] text-red-500 mt-1 font-medium">{actFieldErrors.capacity}</p>
                    )}
                  </div>

                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                      <Calendar className="w-3.5 h-3.5 text-[#f97316]" />
                      <span>{isAr ? 'آخر أجل للتسجيل' : 'Registration Deadline'}</span>
                    </label>
                    <input
                      type="date"
                      value={actDeadline}
                      max={actEndDate || undefined}
                      onChange={(e) => {
                        setActDeadline(e.target.value);
                        if (actFieldErrors.registrationDeadline) {
                          setActFieldErrors((prev) => ({ ...prev, registrationDeadline: undefined }));
                        }
                      }}
                      className={`w-full h-10 px-3.5 rounded-xl border bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none ${
                        actFieldErrors.registrationDeadline
                          ? 'border-red-500'
                          : 'border-sky-900/15 dark:border-sky-300/25 focus:border-[#0284c7]'
                      }`}
                    />
                    {actFieldErrors.registrationDeadline && (
                      <p className="text-[11px] text-red-500 mt-1 font-medium">
                        {actFieldErrors.registrationDeadline}
                      </p>
                    )}
                  </div>
                </div>

                {modalMode === 'edit-activity' && editingActivity && (
                  <div className="rounded-xl bg-white/50 dark:bg-[#021327]/50 border border-sky-900/10 dark:border-sky-300/15 p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-[#08203a] dark:text-white tabular-nums">
                      <span>
                        {isAr
                          ? 'عدد المسجلين الحالي (للقراءة فقط من قاعدة البيانات)'
                          : 'Current Registered Count (Read-only from DB)'}
                      </span>
                      <span className="text-[#f97316] dark:text-[#fb923c]">
                        {editingActivity.participantsCount} / {Math.max(1, Number(actCapacity) || editingActivity.capacity)}
                      </span>
                    </div>
                    <TideProgressBar
                      value={editingActivity.participantsCount}
                      max={Math.max(1, Number(actCapacity) || editingActivity.capacity)}
                      heightClass="h-1.5"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                    {isAr ? 'شروط المشاركة (اختياري)' : 'Participation Conditions (optional)'}
                  </label>
                  <textarea
                    rows={2}
                    value={actConditions}
                    onChange={(e) => setActConditions(e.target.value)}
                    placeholder={
                      isAr
                        ? 'مثال: الالتزام بالحضور في جميع الجلسات، إحضار الحاسوب الشخصي...'
                        : 'e.g. Full attendance required, bring laptop...'
                    }
                    className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7]"
                  />
                </div>
              </div>

              {/* Section D: Schedule */}
              <div className="rounded-2xl erth-glass-subtle p-4 space-y-3 border border-sky-900/10 dark:border-sky-300/18">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-sky-900/10 dark:border-sky-300/15">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#08203a] dark:text-white">
                    <Clock className="w-4 h-4 text-[#fb923c]" />
                    <span>{isAr ? 'د. الجدول الزمني والمواعيد' : 'D. Schedule'}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
                    {(() => {
                      const preview = formatScheduleBilingual({
                        days: actScheduleDays,
                        time: actTime,
                        isRecurring: actIsRecurring,
                        customDayLabel: actDayLabel,
                      });
                      return isAr ? preview.ar : preview.en;
                    })()}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                      {isAr ? 'تاريخ البداية *' : 'Start Date *'}
                    </label>
                    <input
                      type="date"
                      required
                      value={actStartDate}
                      onChange={(e) => {
                        setActStartDate(e.target.value);
                        if (actFieldErrors.startDate) {
                          setActFieldErrors((prev) => ({ ...prev, startDate: undefined }));
                        }
                      }}
                      className={`w-full h-10 px-3 rounded-xl border bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none ${
                        actFieldErrors.startDate
                          ? 'border-red-500'
                          : 'border-sky-900/15 dark:border-sky-300/25 focus:border-[#0284c7]'
                      }`}
                    />
                    {actFieldErrors.startDate && (
                      <p className="text-[11px] text-red-500 mt-1 font-medium">{actFieldErrors.startDate}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                      {isAr ? 'تاريخ النهاية *' : 'End Date *'}
                    </label>
                    <input
                      type="date"
                      required
                      value={actEndDate}
                      min={actStartDate || undefined}
                      onChange={(e) => {
                        setActEndDate(e.target.value);
                        if (actFieldErrors.endDate) {
                          setActFieldErrors((prev) => ({ ...prev, endDate: undefined }));
                        }
                      }}
                      className={`w-full h-10 px-3 rounded-xl border bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none ${
                        actFieldErrors.endDate
                          ? 'border-red-500'
                          : 'border-sky-900/15 dark:border-sky-300/25 focus:border-[#0284c7]'
                      }`}
                    />
                    {actFieldErrors.endDate && (
                      <p className="text-[11px] text-red-500 mt-1 font-medium">{actFieldErrors.endDate}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                      {isAr ? 'وقت النشاط *' : 'Activity Time *'}
                    </label>
                    <input
                      type="time"
                      required
                      value={actTime}
                      onChange={(e) => {
                        setActTime(e.target.value);
                        if (actFieldErrors.scheduleTime) {
                          setActFieldErrors((prev) => ({ ...prev, scheduleTime: undefined }));
                        }
                      }}
                      className={`w-full h-10 px-3 rounded-xl border bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none ${
                        actFieldErrors.scheduleTime
                          ? 'border-red-500'
                          : 'border-sky-900/15 dark:border-sky-300/25 focus:border-[#0284c7]'
                      }`}
                    />
                    {actFieldErrors.scheduleTime && (
                      <p className="text-[11px] text-red-500 mt-1 font-medium">
                        {actFieldErrors.scheduleTime}
                      </p>
                    )}
                  </div>
                </div>

                {/* Days of week chips */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-sky-50">
                      {isAr ? 'أيام انعقاد النشاط *' : 'Activity Days *'}
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-sky-100 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={actIsRecurring}
                        onChange={(e) => setActIsRecurring(e.target.checked)}
                        className="accent-[#f97316] w-3.5 h-3.5"
                      />
                      <Repeat className="w-3.5 h-3.5 text-[#f97316]" />
                      <span>{isAr ? 'جدول أسبوعي متكرر' : 'Recurring weekly'}</span>
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAY_OPTIONS.map((day) => {
                      const active = actScheduleDays.includes(day.id);
                      return (
                        <button
                          key={day.id}
                          type="button"
                          onClick={() => toggleScheduleDay(day.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#f97316] text-white border-[#f97316]'
                              : 'bg-white/60 dark:bg-[#021327]/50 border-sky-900/15 dark:border-sky-300/25 text-slate-700 dark:text-sky-100 hover:border-[#38bdf8]'
                          }`}
                        >
                          {isAr ? day.ar : day.en}
                        </button>
                      );
                    })}
                  </div>
                  {actFieldErrors.scheduleDays && (
                    <p className="text-[11px] text-red-500 font-medium">{actFieldErrors.scheduleDays}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                      {isAr ? 'وصف إضافي للمواعيد (اختياري)' : 'Custom Day Label (optional)'}
                    </label>
                    <input
                      type="text"
                      value={actDayLabel}
                      onChange={(e) => setActDayLabel(e.target.value)}
                      placeholder={
                        isAr ? 'مثال: السبت الأول من كل شهر' : 'e.g. First Saturday monthly'
                      }
                      className="w-full h-9 px-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                      {isAr ? 'الجدول التفصيلي للجلسات (اختياري)' : 'Detailed Multi-session Schedule'}
                    </label>
                    <textarea
                      rows={2}
                      value={actDetailedSchedule}
                      onChange={(e) => setActDetailedSchedule(e.target.value)}
                      placeholder={
                        isAr
                          ? 'مثال: الحصة 1: السبت 10:00 — الحصة 2: الأربعاء 14:00'
                          : 'e.g. Session 1: Sat 10:00 — Session 2: Wed 14:00'
                      }
                      className="w-full p-2.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7]"
                    />
                  </div>
                </div>
              </div>

              {/* Section E: Activity Program */}
              <div className="rounded-2xl erth-glass-subtle p-4 space-y-3 border border-sky-900/10 dark:border-sky-300/18">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-sky-900/10 dark:border-sky-300/15">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#08203a] dark:text-white">
                    <ListChecks className="w-4 h-4 text-[#f97316]" />
                    <span>{isAr ? 'هـ. برنامج النشاط والتفاصيل الإضافية' : 'E. Activity Program'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={addProgramSection}
                    className="px-2.5 py-1 rounded-lg border border-[#38bdf8]/45 bg-sky-500/10 text-[11px] font-bold text-[#0284c7] dark:text-[#38bdf8] inline-flex items-center gap-1 cursor-pointer hover:bg-[#0284c7] hover:text-white transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إضافة محور / مرحلة' : 'Add Program Section'}</span>
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                    {isAr ? 'ملخص البرنامج التفصيلي' : 'Detailed Program Overview'}
                  </label>
                  <textarea
                    rows={2}
                    value={actDetailedProgram}
                    onChange={(e) => setActDetailedProgram(e.target.value)}
                    placeholder={
                      isAr
                        ? 'اذكر محاور البرنامج العامة وتوزيع الحصص والمراحل الزمنية...'
                        : 'Outline overall sessions, milestones, and workshops...'
                    }
                    className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7]"
                  />
                </div>

                {actProgramSections.length > 0 && (
                  <div className="space-y-2">
                    {actProgramSections.map((sec, idx) => (
                      <div
                        key={sec.id}
                        className="rounded-xl bg-white/50 dark:bg-[#021327]/50 border border-sky-900/10 dark:border-sky-300/15 p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#f97316]">
                            {isAr ? `المحور / الجلسة ${idx + 1}` : `Section ${idx + 1}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeProgramSection(sec.id)}
                            aria-label={isAr ? 'حذف المحور' : 'Remove section'}
                            className="p-1 rounded-md text-red-500 hover:bg-red-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={sec.title}
                            onChange={(e) => updateProgramSection(sec.id, { title: e.target.value })}
                            placeholder={isAr ? 'عنوان المحور / الجلسة' : 'Section title'}
                            className="sm:col-span-2 h-9 px-3 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#041d38] text-xs text-slate-900 dark:text-white"
                          />
                          <input
                            type="text"
                            value={sec.timing || ''}
                            onChange={(e) => updateProgramSection(sec.id, { timing: e.target.value })}
                            placeholder={isAr ? 'التوقيت (مثال: 10:00–11:30)' : 'Timing'}
                            className="h-9 px-3 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#041d38] text-xs text-slate-900 dark:text-white"
                          />
                        </div>
                        <input
                          type="text"
                          value={sec.details || ''}
                          onChange={(e) => updateProgramSection(sec.id, { details: e.target.value })}
                          placeholder={isAr ? 'وصف مختصر للمحور (اختياري)' : 'Brief details (optional)'}
                          className="w-full h-9 px-3 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#041d38] text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                    {isAr ? 'تفاصيل وإرشادات إضافية (اختياري)' : 'Additional Details & Instructions'}
                  </label>
                  <textarea
                    rows={2}
                    value={actAdditionalDetails}
                    onChange={(e) => setActAdditionalDetails(e.target.value)}
                    placeholder={
                      isAr
                        ? 'ملاحظات للمشاركين، مستلزمات مطلوبة، أو معلومات تواصل إضافية...'
                        : 'Participant notes, required materials, or extra guidance...'
                    }
                    className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7]"
                  />
                </div>
              </div>

              {/* Section F: Supervision */}
              <div className="rounded-2xl erth-glass-subtle p-4 space-y-2.5 border border-sky-900/10 dark:border-sky-300/18">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#08203a] dark:text-white pb-2 border-b border-sky-900/10 dark:border-sky-300/15">
                  <UserCheck className="w-4 h-4 text-[#38bdf8]" />
                  <span>{isAr ? 'و. الإشراف والتنظيم' : 'F. Supervision'}</span>
                </div>

                <div className="rounded-xl bg-white/45 dark:bg-[#021327]/45 border border-sky-900/10 dark:border-sky-300/15 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-bold text-[#08203a] dark:text-white block">
                      {modalMode === 'edit-activity' && editingActivity
                        ? isAr
                          ? editingActivity.supervisor.ar
                          : editingActivity.supervisor.en
                        : effectiveFullName}
                    </span>
                    {(modalMode === 'edit-activity' && editingActivity
                      ? editingActivity.supervisorEmail
                      : effectiveEmail) && (
                      <span className="text-slate-500 dark:text-sky-100/70" dir="ltr">
                        {modalMode === 'edit-activity' && editingActivity
                          ? editingActivity.supervisorEmail
                          : effectiveEmail}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0284c7] dark:text-[#38bdf8]">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {modalMode === 'edit-activity'
                        ? isAr
                          ? 'يُحتفظ بالمشرف الأصلي عند التعديل'
                          : 'Original supervisor preserved on edit'
                        : isAr
                          ? 'يُعيَّن تلقائياً بحساب المنشئ'
                          : 'Auto-assigned to your account'}
                    </span>
                  </span>
                </div>
              </div>

              {modalMode === 'edit-activity' &&
                activeRole === 'supervisor' &&
                editingActivity &&
                editingActivity.publicationStatus !== 'draft' &&
                editingActivity.publicationStatus !== 'rejected' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                      {isAr ? 'سبب طلب التعديل (لمدير الموقع)' : 'Reason for Edit Request (for Site Manager)'}
                    </label>
                    <input
                      type="text"
                      value={actEditReason}
                      onChange={(e) => setActEditReason(e.target.value)}
                      placeholder={isAr ? 'توضيح سبب التعديل المطلوب...' : 'Brief reason for this edit...'}
                      className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                    />
                  </div>
                )}
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                  {modalMode === 'member'
                    ? isAr
                      ? 'اسم العضو'
                      : 'Member Name'
                    : isAr
                      ? 'العنوان'
                      : 'Title'}
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                />
              </div>

              {modalMode === 'member' ? (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                      {isAr ? 'البريد الإلكتروني' : 'Email'}
                    </label>
                    <input
                      type="email"
                      required
                      value={newMemberEmail}
                      onChange={(e) => setNewMemberEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                      {isAr ? 'الصلاحية' : 'Role'}
                    </label>
                    <select
                      value={newMemberRole}
                      onChange={(e) => setNewMemberRole(e.target.value as AccountRole)}
                      className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                    >
                      <option value="member">{isAr ? 'عضو' : 'Member'}</option>
                      <option value="supervisor">{isAr ? 'منظم نشاط' : 'Activity Organizer'}</option>
                      <option value="admin">{isAr ? 'مدير الموقع' : 'Admin'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                      {isAr ? 'كلمة السر الأولية (اختياري — 6 أحرف فأكثر)' : 'Initial Password (Optional, min 6 chars)'}
                    </label>
                    <input
                      type="password"
                      minLength={6}
                      dir="ltr"
                      value={newMemberPassword}
                      onChange={(e) => setNewMemberPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                    {isAr ? 'التفاصيل' : 'Description'}
                  </label>
                  <textarea
                    rows={3}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                  />
                </div>
              )}
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <motion.button
              type="button"
              disabled={isSubmittingActivity}
              whileTap={tactileTap}
              onClick={() => {
                setModalMode(null);
                setEditingActivity(null);
                setActFieldErrors({});
                setActFormError(null);
              }}
              className="px-4 py-2 rounded-xl border border-sky-900/15 dark:border-sky-300/25 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </motion.button>
            <motion.button
              type="submit"
              disabled={isSubmittingActivity}
              whileTap={tactileTap}
              className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold shadow-[0_6px_20px_rgba(249,115,22,0.4)] cursor-pointer disabled:opacity-60"
            >
              {isSubmittingActivity
                ? isAr
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : modalMode === 'edit-activity' &&
                    activeRole === 'supervisor' &&
                    editingActivity &&
                    editingActivity.publicationStatus !== 'draft' &&
                    editingActivity.publicationStatus !== 'rejected'
                  ? isAr
                    ? 'إرسال طلب التعديل للمراجعة'
                    : 'Submit Edit for Approval'
                  : modalMode === 'activity' &&
                      activeRole === 'supervisor' &&
                      actPubStatusChoice === 'draft'
                    ? isAr
                      ? 'حفظ كمسودة'
                      : 'Save Draft'
                    : modalMode === 'activity' && activeRole === 'supervisor'
                      ? isAr
                        ? 'إرسال للموافقة'
                        : 'Submit for Approval'
                      : isAr
                        ? 'حفظ النشاط'
                        : 'Save'}
            </motion.button>
          </div>
        </form>
      </GlassModal>

      {/* Delete Activity Confirmation / Approval Request Modal */}
      {(() => {
        const needsDeleteApproval =
          activeRole === 'supervisor' &&
          deleteTargetActivity?.publicationStatus !== 'draft' &&
          deleteTargetActivity?.publicationStatus !== 'rejected';
        return (
          <GlassModal
            isOpen={Boolean(deleteTargetActivity)}
            onClose={() => setDeleteTargetActivity(null)}
            maxWidthClass="max-w-md"
            ariaLabel={isAr ? 'حذف النشاط' : 'Delete Activity'}
          >
            <div className="flex items-center justify-between border-b border-sky-900/10 dark:border-sky-300/18 pb-3 mb-4">
              <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-red-500" />
                <span>
                  {needsDeleteApproval
                    ? isAr
                      ? 'طلب حذف النشاط'
                      : 'Request Activity Deletion'
                    : isAr
                      ? 'تأكيد حذف النشاط'
                      : 'Confirm Delete Activity'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setDeleteTargetActivity(null)}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="p-1 rounded-lg hover:bg-sky-950/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmDeleteActivity} className="space-y-4">
              {deleteTargetActivity && (
                <div className="rounded-xl erth-glass-subtle p-3.5 text-xs space-y-1.5">
                  <div className="font-bold text-sm text-[#08203a] dark:text-white">
                    {isAr ? deleteTargetActivity.title.ar : deleteTargetActivity.title.en}
                  </div>
                  <div className="text-slate-500 dark:text-sky-100/70">
                    {deleteTargetActivity.dateRange} ·{' '}
                    {isAr ? deleteTargetActivity.location.ar : deleteTargetActivity.location.en}
                  </div>
                </div>
              )}

              {needsDeleteApproval ? (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                  <span>
                    {isAr
                      ? 'لن يتم حذف هذا النشاط فعلياً إلا بعد موافقة مدير الموقع على طلب الحذف.'
                      : 'This activity will not be deleted until the Site Manager approves your deletion request.'}
                  </span>
                </div>
              ) : (
                <p className="text-xs text-red-600 dark:text-red-300">
                  {isAr
                    ? 'سيؤدي هذا الإجراء إلى حذف النشاط مباشرة ولا يمكن التراجع عنه.'
                    : 'This will immediately remove the activity and cannot be undone.'}
                </p>
              )}

              {needsDeleteApproval && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                    {isAr ? 'سبب طلب الحذف *' : 'Reason for Deletion *'}
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    placeholder={isAr ? 'اذكر سبب رغبتك في حذف النشاط...' : 'Explain why this activity should be removed...'}
                    className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <motion.button
                  type="button"
                  whileTap={tactileTap}
                  onClick={() => setDeleteTargetActivity(null)}
                  className="px-4 py-2 rounded-xl border border-sky-900/15 dark:border-sky-300/25 text-xs font-semibold cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </motion.button>
                <motion.button
                  type="submit"
                  whileTap={tactileTap}
                  className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-[0_6px_18px_rgba(220,38,38,0.35)] cursor-pointer"
                >
                  {needsDeleteApproval
                    ? isAr
                      ? 'إرسال طلب الحذف للموافقة'
                      : 'Submit Delete Request'
                    : isAr
                      ? 'تأكيد الحذف'
                      : 'Confirm Delete'}
                </motion.button>
              </div>
            </form>
          </GlassModal>
        );
      })()}

      {/* Request to Become an Activity Organizer / Propose an Activity GlassModal */}
      <GlassModal
        isOpen={organizeModalOpen}
        onClose={() => setOrganizeModalOpen(false)}
        maxWidthClass="max-w-2xl"
        ariaLabel={
          orgRequestKind === 'become_organizer'
            ? isAr
              ? 'تقديم طلب الاعتماد كمنظم نشاط'
              : 'Apply to Become an Activity Organizer'
            : isAr
              ? 'اقتراح وتنظيم نشاط جديد'
              : 'Propose a New Activity'
        }
      >
        <div className="flex items-center justify-between border-b border-sky-900/10 dark:border-sky-300/18 pb-3.5 mb-4 gap-3">
          <div className="flex items-center gap-2.5">
            <motion.button
              type="button"
              whileTap={tactileTap}
              onClick={() => setOrganizeModalOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/70 dark:bg-white/5 hover:border-[#f97316] text-xs font-bold text-[#08203a] dark:text-sky-100 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {isAr ? (
                <ArrowRight className="w-3.5 h-3.5 text-[#f97316]" />
              ) : (
                <ArrowLeft className="w-3.5 h-3.5 text-[#f97316]" />
              )}
              <span>{isAr ? 'رجوع' : 'Back'}</span>
            </motion.button>
            <div>
              <h3 className="font-display font-bold text-base sm:text-lg text-[#08203a] dark:text-white">
                {orgRequestKind === 'become_organizer'
                  ? isAr
                    ? 'طلب الانضمام كمنظم نشاط'
                    : 'Apply to Become an Activity Organizer'
                  : isAr
                    ? 'تقديم مقترح تنظيم نشاط'
                    : 'Propose a New Activity'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOrganizeModalOpen(false)}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="p-1.5 rounded-lg hover:bg-sky-950/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dual-Mode Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl border border-sky-900/15 dark:border-sky-300/20 bg-white/50 dark:bg-[#021327]/55 mb-5">
          <button
            type="button"
            onClick={() => setOrgRequestKind('become_organizer')}
            className={`px-3 py-2.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              orgRequestKind === 'become_organizer'
                ? 'bg-gradient-to-l from-[#f97316] to-[#ea580c] text-white shadow-sm'
                : 'text-slate-700 dark:text-sky-100/80 hover:text-[#f97316]'
            }`}
          >
            <UserCheck className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'أريد أن أصبح منظم نشاط' : 'Become an Organizer'}</span>
          </button>

          <button
            type="button"
            onClick={() => setOrgRequestKind('organize')}
            className={`px-3 py-2.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              orgRequestKind === 'organize'
                ? 'bg-[#0284c7] text-white shadow-sm'
                : 'text-slate-700 dark:text-sky-100/80 hover:text-[#0284c7] dark:hover:text-[#38bdf8]'
            }`}
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'اقتراح تنظيم نشاط' : 'Propose an Activity'}</span>
          </button>
        </div>

        <form onSubmit={handleOrganizeSubmit} className="space-y-4">
          {orgRequestKind === 'become_organizer' ? (
            <>
              <div className="rounded-xl bg-sky-500/10 border border-sky-400/25 px-3.5 py-2.5 text-xs text-[#08203a] dark:text-sky-100/90 flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-[#f97316] shrink-0 mt-0.5" />
                <span>
                  {isAr
                    ? 'بعد مراجعة طلبك واعتماده من إدارة النادي، ستتم ترقية حسابك رسمياً إلى منظم نشاط مع كامل صلاحيات إنشاء الأنشطة وإدارة المشاركين.'
                    : 'Once reviewed and approved by club management, your account will be upgraded to Activity Organizer with full activity & participant management access.'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                    {isAr ? 'المجال أو اللجنة المفضلة للإشراف *' : 'Preferred Activity Field *'}
                  </label>
                  <select
                    value={orgCategory}
                    onChange={(e) => setOrgCategory(e.target.value as ActivityCategoryId)}
                    className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                  >
                    {ACTIVITY_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isAr ? c.name.ar : c.name.en}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                    {isAr ? 'الأوقات المتاحة للإشراف *' : 'Weekly Availability *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={orgAvailability}
                    onChange={(e) => setOrgAvailability(e.target.value)}
                    placeholder={
                      isAr
                        ? 'مثال: عطلة نهاية الأسبوع أو الثلاثاء مساءً'
                        : 'e.g. Weekends / Tuesday evenings'
                    }
                    className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                  {isAr ? 'الخبرة التطوعية أو القيادية السابقة *' : 'Previous Volunteering or Leadership Experience *'}
                </label>
                <textarea
                  rows={2}
                  required
                  value={orgExperience}
                  onChange={(e) => setOrgExperience(e.target.value)}
                  placeholder={
                    isAr
                      ? 'اذكر أبرز المبادرات، الورشات، أو الفرق التي شاركت في تنظيمها أو قيادتها...'
                      : 'Describe workshops, events, or youth teams you have helped lead or organize...'
                  }
                  className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                    {isAr ? 'المهارات التنظيمية والتواصل' : 'Organizational & Communication Skills'}
                  </label>
                  <input
                    type="text"
                    value={orgSkills}
                    onChange={(e) => setOrgSkills(e.target.value)}
                    placeholder={
                      isAr
                        ? 'التخطيط، إدارة المجموعات، العرض والتنسيق'
                        : 'Planning, team coordination, public speaking'
                    }
                    className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                    {isAr ? 'عنوان أو فكرة أول نشاط تطمح لإدارته' : 'First Activity Idea (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={orgTitle}
                    onChange={(e) => setOrgTitle(e.target.value)}
                    placeholder={
                      isAr ? 'مثال: مختبر المهارات الرقمية للشباب' : 'e.g. Youth Digital Skills Lab'
                    }
                    className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                  {isAr ? 'الدافع والرؤية لتصبح منظم نشاط *' : 'Motivation & Vision as an Organizer *'}
                </label>
                <textarea
                  rows={3}
                  required
                  value={orgMotivation}
                  onChange={(e) => setOrgMotivation(e.target.value)}
                  placeholder={
                    isAr
                      ? 'ما القيمة والأثر الذي تسعى لإضافته إلى أنشطة نادي إرث وأعضائه؟'
                      : 'What impact do you aim to bring to Erth Club members and programs?'
                  }
                  className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                  {isAr ? 'عنوان النشاط المقترح *' : 'Proposed Activity Title *'}
                </label>
                <input
                  type="text"
                  required
                  value={orgTitle}
                  onChange={(e) => setOrgTitle(e.target.value)}
                  placeholder={isAr ? 'مثال: ورشة التصوير الفوتوغرافي للشباب' : 'e.g. Youth Photography Workshop'}
                  className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                    {isAr ? 'مجال النشاط' : 'Category'}
                  </label>
                  <select
                    value={orgCategory}
                    onChange={(e) => setOrgCategory(e.target.value as ActivityCategoryId)}
                    className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                  >
                    {ACTIVITY_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isAr ? c.name.ar : c.name.en}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                    {isAr ? 'الموعد المقترح' : 'Proposed Schedule'}
                  </label>
                  <input
                    type="text"
                    value={orgSchedule}
                    onChange={(e) => setOrgSchedule(e.target.value)}
                    placeholder={isAr ? 'السبت 10:00 صباحاً' : 'Saturday 10:00 AM'}
                    className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                    {isAr ? 'المكان المقترح' : 'Proposed Venue'}
                  </label>
                  <input
                    type="text"
                    value={orgLocation}
                    onChange={(e) => setOrgLocation(e.target.value)}
                    placeholder={isAr ? 'دار الشباب مراكب قدور - سوق أهراس' : 'Erth Club Main Hall'}
                    className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                    {isAr ? 'العدد المتوقع' : 'Est. Seats'}
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={orgCapacity}
                    onChange={(e) => setOrgCapacity(Number(e.target.value) || 30)}
                    className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                  {isAr ? 'الفئة المستهدفة' : 'Target Audience'}
                </label>
                <input
                  type="text"
                  value={orgTargetAudience}
                  onChange={(e) => setOrgTargetAudience(e.target.value)}
                  placeholder={isAr ? 'مثال: الشباب من 16 إلى 28 سنة' : 'e.g. Youth aged 16–28'}
                  className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                  {isAr ? 'تفاصيل النشاط وأهدافه *' : 'Activity Description & Goals *'}
                </label>
                <textarea
                  rows={3}
                  required
                  value={orgDescription}
                  onChange={(e) => setOrgDescription(e.target.value)}
                  placeholder={isAr ? 'اشرح فكرة النشاط والمخرجات المتوقعة...' : 'Describe the activity idea, plan, and expected outcomes...'}
                  className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-sky-900/10 dark:border-sky-300/15">
            <motion.button
              type="button"
              whileTap={tactileTap}
              onClick={() => setOrganizeModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-sky-900/15 dark:border-sky-300/25 text-xs font-semibold cursor-pointer"
            >
              {isAr ? 'رجوع / إلغاء' : 'Back / Cancel'}
            </motion.button>
            <motion.button
              type="submit"
              whileTap={tactileTap}
              className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold shadow-[0_6px_20px_rgba(249,115,22,0.4)] cursor-pointer"
            >
              {orgRequestKind === 'become_organizer'
                ? isAr
                  ? 'إرسال طلب الاعتماد للمراجعة'
                  : 'Submit Organizer Application'
                : isAr
                  ? 'إرسال المقترح للمراجعة'
                  : 'Submit Proposal for Review'}
            </motion.button>
          </div>
        </form>
      </GlassModal>

      {/* Digital Membership Card Modal */}
      <MembershipCardModal
        isOpen={membershipCardOpen}
        onClose={() => setMembershipCardOpen(false)}
        language={language}
        data={membershipCardData}
      />

      {/* Send Participant Message / Pre-Event Reminder Modal */}
      <GlassModal
        isOpen={messageModalOpen}
        onClose={() => setMessageModalOpen(false)}
        maxWidthClass="max-w-lg"
        ariaLabel={
          msgType === 'reminder'
            ? isAr
              ? 'إرسال تذكير قبل موعد النشاط'
              : 'Send Pre-Event Reminder'
            : isAr
              ? 'إرسال رسالة للمشاركين'
              : 'Send Message to Participants'
        }
      >
        <div className="flex items-center justify-between border-b border-sky-900/10 dark:border-sky-300/18 pb-3 mb-4">
          <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white flex items-center gap-2">
            {msgType === 'reminder' ? (
              <Bell className="w-4 h-4 text-[#f97316]" />
            ) : (
              <MessageSquare className="w-4 h-4 text-[#38bdf8]" />
            )}
            <span>
              {msgType === 'reminder'
                ? isAr
                  ? 'إرسال تذكير قبل موعد النشاط'
                  : 'Send Pre-Event Reminder'
                : isAr
                  ? 'إرسال رسالة للمشاركين'
                  : 'Send Message to Participants'}
            </span>
          </h3>
          <button
            type="button"
            onClick={() => setMessageModalOpen(false)}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="p-1 rounded-lg hover:bg-sky-950/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSendMsgSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-sky-950/5 dark:bg-white/5 border border-sky-900/10 dark:border-sky-300/15">
            <button
              type="button"
              onClick={() => setMsgType('message')}
              className={`py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                msgType === 'message'
                  ? 'bg-[#0284c7] text-white'
                  : 'text-slate-600 dark:text-sky-100/75'
              }`}
            >
              {isAr ? 'رسالة إدارية' : 'Direct Message'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMsgType('reminder');
                const act = activities.find((a) => a.id === msgActivityId);
                if (act) {
                  setMsgSubject(
                    isAr
                      ? `تذكير بموعد نشاط: ${act.title.ar}`
                      : `Activity Reminder: ${act.title.en}`
                  );
                  setMsgBody(
                    isAr
                      ? `نذكّركم بأن نشاط "${act.title.ar}" سيُقام في ${act.location.ar} (${act.schedule.ar} • ${act.dateRange}).`
                      : `Reminder: "${act.title.en}" at ${act.location.en} (${act.schedule.en} • ${act.dateRange}).`
                  );
                }
              }}
              className={`py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                msgType === 'reminder'
                  ? 'bg-[#f97316] text-white'
                  : 'text-slate-600 dark:text-sky-100/75'
              }`}
            >
              {isAr ? 'تذكير قبل الموعد' : 'Pre-Event Reminder'}
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
              {isAr ? 'النشاط المستهدف' : 'Target Activity'}
            </label>
            <select
              value={msgActivityId}
              onChange={(e) => setMsgActivityId(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
            >
              {supervisedActivities.map((act) => (
                <option key={act.id} value={act.id}>
                  {isAr ? act.title.ar : act.title.en}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl erth-glass-subtle p-3 text-xs flex items-center justify-between">
            <span className="text-slate-500 dark:text-sky-100/70">
              {isAr ? 'المستلم:' : 'Recipient:'}
            </span>
            <span className="font-bold text-[#08203a] dark:text-white">
              {msgRecipientEmail === 'all'
                ? isAr
                  ? 'جميع المشاركين في هذا النشاط'
                  : 'All Participants in Activity'
                : msgRecipientName
                  ? isAr
                    ? msgRecipientName.ar
                    : msgRecipientName.en
                  : msgRecipientEmail}
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
              {isAr ? 'عنوان الرسالة *' : 'Subject *'}
            </label>
            <input
              type="text"
              required
              value={msgSubject}
              onChange={(e) => setMsgSubject(e.target.value)}
              placeholder={isAr ? 'اكتب عنواناً واضحاً...' : 'Enter subject...'}
              className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
              {isAr ? 'نص الرسالة أو التذكير *' : 'Message Content *'}
            </label>
            <textarea
              rows={3}
              required
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              placeholder={
                isAr
                  ? 'اكتب تفاصيل التذكير أو التعليمات المهمة للمشاركين...'
                  : 'Write important instructions or reminder details...'
              }
              className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <motion.button
              type="button"
              whileTap={tactileTap}
              onClick={() => setMessageModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-sky-900/15 dark:border-sky-300/25 text-xs font-semibold cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </motion.button>
            <motion.button
              type="submit"
              whileTap={tactileTap}
              className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_6px_20px_rgba(249,115,22,0.4)] cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isAr ? 'إرسال الآن' : 'Send Now'}</span>
            </motion.button>
          </div>
        </form>
      </GlassModal>

      {/* Rejection Reason Modal for Organizers / Site Manager */}
      <GlassModal
        isOpen={Boolean(rejectTargetReq)}
        onClose={() => {
          setRejectTargetReq(null);
          setRejectReasonInput('');
        }}
        maxWidthClass="max-w-md"
        ariaLabel={isAr ? 'سبب رفض الطلب' : 'Request Rejection Reason'}
      >
        <div className="flex items-center justify-between border-b border-sky-900/10 dark:border-sky-300/18 pb-3 mb-4">
          <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white flex items-center gap-2">
            <XCircle className="w-4 h-4 text-red-500" />
            <span>{isAr ? 'رفض الطلب مع تحديد السبب' : 'Decline Request with Reason'}</span>
          </h3>
          <button
            type="button"
            onClick={() => {
              setRejectTargetReq(null);
              setRejectReasonInput('');
            }}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="p-1 rounded-lg hover:bg-sky-950/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConfirmRejectRequest} className="space-y-4">
          {rejectTargetReq && (
            <div className="rounded-xl erth-glass-subtle p-3 text-xs space-y-1">
              <div className="font-bold text-[#08203a] dark:text-white">
                {isAr ? rejectTargetReq.applicantName.ar : rejectTargetReq.applicantName.en}
              </div>
              <div className="text-slate-500 dark:text-sky-100/70">
                {isAr ? rejectTargetReq.activityTitle.ar : rejectTargetReq.activityTitle.en}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
              {isAr ? 'سبب الرفض (سيظهر للعضو في خانة طلباتي)' : 'Rejection Reason (visible to member)'}
            </label>
            <textarea
              rows={3}
              value={rejectReasonInput}
              onChange={(e) => setRejectReasonInput(e.target.value)}
              placeholder={
                isAr
                  ? 'مثال: اكتمل العدد المتاح في هذا النشاط أو لم يتم استيفاء شروط العمر.'
                  : 'e.g. Activity capacity reached or age requirement not met.'
              }
              className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <motion.button
              type="button"
              whileTap={tactileTap}
              onClick={() => {
                setRejectTargetReq(null);
                setRejectReasonInput('');
              }}
              className="px-4 py-2 rounded-xl border border-sky-900/15 dark:border-sky-300/25 text-xs font-semibold cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </motion.button>
            <motion.button
              type="submit"
              whileTap={tactileTap}
              className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-[0_6px_18px_rgba(220,38,38,0.35)] cursor-pointer"
            >
              {isAr ? 'تأكيد الرفض' : 'Confirm Decline'}
            </motion.button>
          </div>
        </form>
      </GlassModal>

      {/* Printable & Downloadable Certificate Modal */}
      <CertificateModal
        isOpen={Boolean(activeCertificate)}
        onClose={() => {
          setActiveCertificate(null);
          setCertAutoPrint(false);
        }}
        language={language}
        certificate={activeCertificate}
        autoPrint={certAutoPrint}
        onAutoPrintHandled={() => setCertAutoPrint(false)}
      />
    </div>
  );
};
