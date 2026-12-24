/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ERTH_EASE } from './components/MotionPrimitives';
import {
  ACTIVITY_CATEGORIES,
  CLUB_EVENTS,
  DEFAULT_ROLE_PERMISSIONS,
  DEFAULT_SITE_CONTENT,
  IMAGES,
  INITIAL_ACTIVITIES,
  INITIAL_MEMBERS_LIST,
  INITIAL_NEWS,
  INITIAL_REQUESTS,
} from './data/clubData';
import {
  AccountRole,
  ActivityCategoryId,
  ActivityProposedChanges,
  ActivityPublicationStatus,
  ActivityReport,
  AuthAccountStatus,
  AuthAttemptResult,
  AuthUser,
  BilingualText,
  CertificateSnapshot,
  ClubActivity,
  ClubMemberRecord,
  ClubNotification,
  ContactSubmission,
  CustomCertificateRecord,
  DataSourceMode,
  EnrollmentRequest,
  Language,
  MembershipApplication,
  NewsArticle,
  NotificationCategory,
  PageId,
  ParticipantMessage,
  PasswordRecoveryResult,
  RequestStatus,
  RolePermissionsMatrix,
  SiteContentConfig,
  SiteInterfaceRevision,
  ThemeMode,
} from './types';
import {
  MOCK_SANDBOX_APPLICATIONS,
  MOCK_SANDBOX_MEMBERS,
  MOCK_SANDBOX_REQUESTS,
  SANDBOX_PERSONAS,
  createSandboxInitialActivities,
  createSandboxInitialNews,
  createSandboxInitialNotifications,
} from './data/mockSandboxData';
import {
  approveApplicationByAdmin,
  generateSecureId,
  reapplyForMembership,
  rejectApplicationByAdmin,
  todayFormatted,
  updateAuthAccountStatus,
} from './services/dataService';
import { getSupabaseClient } from './services/supabaseClient';
import {
  IS_SANDBOX_ENABLED,
  clearAuthArtifactsFromStorage,
  fetchMembershipApplications,
  fetchProfileById,
  reapplyForMembershipSupabase,
  requestPasswordRecoverySupabase,
  reviewMembershipApplicationSupabase,
  signInWithSupabase,
  signOutWithSupabase,
  signUpWithSupabase,
  updatePasswordSupabase,
  updateProfileSupabase,
} from './services/supabaseAuth';
import {
  EligibleOrganizerOption,
  assignActivityOrganizerInSupabase,
  createActivityInSupabase,
  deleteActivityInSupabase,
  fetchActivitiesFromSupabase,
  fetchEligibleOrganizersFromSupabase,
  isValidUuid,
  updateActivityInSupabase,
  updateActivityStatusInSupabase,
} from './services/activitySupabase';
import {
  assertAuthorized,
  canAccessDashboard,
  canManageActivity,
  canMutateActivityDirect,
  hasPermission,
  toCanonicalRole,
  toUiRole,
} from './services/rbac';
import {
  discardSiteInterfaceDraft,
  getMemberEnrolledActivityIds,
  issueOrganizerCertificateSnapshot,
  issueParticipationCertificateSnapshot,
  normalizeSiteContentConfig,
  publishSiteInterfaceConfig,
  restoreSiteInterfaceRevision,
  reviewEnrollmentRequestTransition,
  saveSiteInterfaceDraft,
  submitActivityEnrollment,
  updateScopedProfileRecords,
} from './services/clubDomain';
import { DEFAULT_CLUB_DIRECTOR_NAME } from './components/CertificateModal';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import {
  SiteBrandingProvider,
  getFontPairCssValues,
} from './components/SiteBrandingContext';
import { CinematicIntro } from './components/CinematicIntro';
import { AccountErrorBoundary } from './components/AccountErrorBoundary';
import { RouteGuard } from './components/RouteGuard';
const HomePage = lazy(() =>
  import('./pages/HomePage').then((m) => ({ default: m.HomePage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ActivitiesPage = lazy(() =>
  import('./pages/ActivitiesPage').then((m) => ({ default: m.ActivitiesPage }))
);
const NewsPage = lazy(() =>
  import('./pages/NewsPage').then((m) => ({ default: m.NewsPage }))
);
const EventsPage = lazy(() =>
  import('./pages/EventsPage').then((m) => ({ default: m.EventsPage }))
);
const MembershipPage = lazy(() =>
  import('./pages/MembershipPage').then((m) => ({ default: m.MembershipPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);

const PageLoadingFallback: React.FC<{ language: Language }> = ({ language }) => (
  <div
    role="status"
    aria-live="polite"
    className="min-h-[55vh] flex flex-col items-center justify-center gap-3 px-4 pt-24 pb-12"
  >
    <span className="w-8 h-8 rounded-full border-2 border-[#f97316]/25 border-t-[#f97316] animate-spin" />
    <span className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
      {language === 'ar' ? 'جاري التحميل...' : 'Loading...'}
    </span>
  </div>
);

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const INTRO_SESSION_KEY = 'erth_intro_seen_v1';

function shouldShowInitialIntro(): boolean {
  try {
    if (window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1') {
      return false;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export default function App() {
  const [showIntro, setShowIntro] = useState<boolean>(shouldShowInitialIntro);
  const [currentPage, setCurrentPage] = useState<PageId>('home');
  const [pageHistory, setPageHistory] = useState<PageId[]>([]);
  const [language, setLanguage] = useState<Language>(() =>
    loadStored<Language>('erth_lang', 'ar')
  );
  const [theme, setTheme] = useState<ThemeMode>(() =>
    loadStored<ThemeMode>('erth_theme', 'dark')
  );
  const [authUsers, setAuthUsers] = useState<AuthUser[]>([]);
  const [membershipApplications, setMembershipApplications] = useState<MembershipApplication[]>(
    []
  );
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [activeRole, setActiveRole] = useState<AccountRole>('member');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [userEmail, setUserEmail] = useState<string>('');
  const [dataMode, setDataMode] = useState<DataSourceMode>('local_store');
  const [loginInitialViewMode, setLoginInitialViewMode] = useState<'signin' | 'recovery'>(
    'signin'
  );
  const [loginInitialRecoveryStep, setLoginInitialRecoveryStep] = useState<'email' | 'verify'>(
    'email'
  );
  const dataModeRef = useRef<DataSourceMode>('local_store');
  dataModeRef.current = dataMode;
  const [sandboxPersonaId, setSandboxPersonaId] = useState<string>('');
  const [sandboxAuthUsers, setSandboxAuthUsers] = useState<AuthUser[]>(() =>
    SANDBOX_PERSONAS.map((p) => p.user)
  );
  const [sandboxMembers, setSandboxMembers] = useState<ClubMemberRecord[]>(
    MOCK_SANDBOX_MEMBERS
  );
  const [sandboxApplications, setSandboxApplications] = useState<MembershipApplication[]>(
    MOCK_SANDBOX_APPLICATIONS
  );
  const [sandboxRequests, setSandboxRequests] = useState<EnrollmentRequest[]>(
    MOCK_SANDBOX_REQUESTS
  );
  const [sandboxActivities, setSandboxActivities] = useState<ClubActivity[]>(() =>
    createSandboxInitialActivities()
  );
  const [sandboxNews, setSandboxNews] = useState<NewsArticle[]>(() =>
    createSandboxInitialNews()
  );
  const [sandboxNotifications, setSandboxNotifications] = useState<ClubNotification[]>(() =>
    createSandboxInitialNotifications()
  );
  const [sandboxParticipantMessages, setSandboxParticipantMessages] = useState<ParticipantMessage[]>([]);
  const [sandboxActivityReports, setSandboxActivityReports] = useState<ActivityReport[]>([]);
  const [sandboxCertificateApprovals, setSandboxCertificateApprovals] = useState<
    Record<string, boolean>
  >({});
  const [sandboxCustomCertificates, setSandboxCustomCertificates] = useState<
    CustomCertificateRecord[]
  >([]);
  const [sandboxCertificateSnapshots, setSandboxCertificateSnapshots] = useState<
    Record<string, CertificateSnapshot>
  >({});
  const [sandboxEnrolledByUser, setSandboxEnrolledByUser] = useState<Record<string, string[]>>({});
  const [sandboxSiteContent, setSandboxSiteContent] = useState<SiteContentConfig>(() =>
    normalizeSiteContentConfig(DEFAULT_SITE_CONTENT)
  );
  const [sandboxSiteContentDraft, setSandboxSiteContentDraft] =
    useState<SiteContentConfig | null>(null);
  const [sandboxSiteContentHistory, setSandboxSiteContentHistory] = useState<
    SiteInterfaceRevision[]
  >([]);
  const [sandboxRolePermissions, setSandboxRolePermissions] = useState<RolePermissionsMatrix>(
    DEFAULT_ROLE_PERMISSIONS
  );
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);

  const [accountRevealPhase, setAccountRevealPhase] = useState<'idle' | 'entering' | 'ready'>(
    'idle'
  );
  const sessionVerifiedRef = useRef<boolean>(false);
  const revealTimersRef = useRef<number[]>([]);

  const [selectedActivityCategory, setSelectedActivityCategory] = useState<
    ActivityCategoryId | 'all'
  >('all');
  const [activityNavVersion, setActivityNavVersion] = useState(0);
  const [selectedNewsId, setSelectedNewsId] = useState<string>(INITIAL_NEWS[0]?.id ?? '');

  const [activities, setActivities] = useState<ClubActivity[]>(() =>
    loadStored<ClubActivity[]>('erth_activities_v4', INITIAL_ACTIVITIES)
  );
  const [activitiesSource, setActivitiesSource] = useState<'local' | 'supabase'>('local');
  const [eligibleOrganizers, setEligibleOrganizers] = useState<EligibleOrganizerOption[]>([]);
  const [news, setNews] = useState<NewsArticle[]>(() =>
    loadStored<NewsArticle[]>('erth_news_v2', INITIAL_NEWS)
  );
  const [requests, setRequests] = useState<EnrollmentRequest[]>(() =>
    loadStored<EnrollmentRequest[]>('erth_requests_v2', INITIAL_REQUESTS)
  );
  const [members, setMembers] = useState<ClubMemberRecord[]>(() => {
    const loaded = loadStored<Array<ClubMemberRecord & { password?: unknown }>>(
      'erth_members_v2',
      INITIAL_MEMBERS_LIST
    );
    return loaded.map((m) => {
      if (m && typeof m === 'object' && 'password' in m) {
        const { password: _stripped, ...rest } = m;
        return rest as ClubMemberRecord;
      }
      return m as ClubMemberRecord;
    });
  });
  const [enrolledByUser, setEnrolledByUser] = useState<Record<string, string[]>>(() =>
    loadStored<Record<string, string[]>>('erth_enrolled_by_user_v1', {})
  );
  const [registeredEventIds, setRegisteredEventIds] = useState<string[]>(() =>
    loadStored<string[]>('erth_registered_events_v2', [])
  );
const INITIAL_NOTIFICATIONS: ClubNotification[] = [
  {
    id: 'notif-mem-welcome-renewal',
    targetRole: 'member',
    category: 'membership_renewal',
    title: { ar: 'تنبيه تجديد العضوية السنوية', en: 'Annual Membership Renewal Notice' },
    message: {
      ar: 'عضويتك في نادي إرث نشطة حالياً، وتنتهي صلاحية البطاقة السنوية في 2027/04/15. يمكنك مراجعة بطاقتك من ملفك الشخصي.',
      en: 'Your Erth Club membership is active until 2027/04/15. Review your card details anytime from your profile.',
    },
    date: '2026/12/18',
    read: false,
    senderName: { ar: 'إدارة العضوية — نادي إرث', en: 'Erth Membership Office' },
    actionTab: 'profile',
  },
  {
    id: 'notif-mem-invite',
    targetRole: 'member',
    category: 'activity_invitation',
    title: { ar: 'دعوة للمشاركة في الأنشطة الثقافية والقيادية', en: 'Invitation to Join Youth Leadership Activities' },
    message: {
      ar: 'ندعوك للانضمام إلى حلقات القراءة وملتقى القادة الشباب هذا الأسبوع بمقر النادي.',
      en: 'You are invited to join this week’s Reading Circles and Young Leaders Forum at the club headquarters.',
    },
    date: '2026/12/18',
    read: false,
    senderName: { ar: 'لجنة البرامج والأنشطة', en: 'Programs Committee' },
    actionTab: 'activities',
  },
  {
    id: 'notif-mem-admin-msg',
    targetRole: 'member',
    category: 'admin_message',
    title: { ar: 'رسالة ترحيبية من إدارة نادي إرث', en: 'Welcome Message from Club Administration' },
    message: {
      ar: 'أهلاً بك في المنصة التفاعلية لنادي إرث. يمكنك متابعة طلبات التسجيل وشهادات المشاركة من لوحة حسابك.',
      en: 'Welcome to the Erth Club interactive portal. Track your registrations and certificates directly from your dashboard.',
    },
    date: '2026/12/18',
    read: true,
    senderName: { ar: 'إدارة نادي إرث', en: 'Erth Club Administration' },
  },
  {
    id: 'notif-sup-mgmt-invite',
    targetRole: 'supervisor',
    category: 'management_invitation',
    title: { ar: 'دعوة لإدارة وتنسيق الأنشطة الشبابية', en: 'Invitation to Supervise Club Activities' },
    message: {
      ar: 'بصفتك منظم نشاط معتمد، يمكنك متابعة المسجلين وتأكيد الحضور وإرسال التذكيرات عبر لوحة الإشراف.',
      en: 'As a verified Activity Organizer, you can review registrants, confirm attendance, and send reminders from your dashboard.',
    },
    date: '2026/12/18',
    read: false,
    senderName: { ar: 'إدارة نادي إرث', en: 'Erth Club Administration' },
    actionTab: 'activities',
  },
  {
    id: 'notif-sup-renewal',
    targetRole: 'supervisor',
    category: 'membership_renewal',
    title: { ar: 'تنبيه تجديد اعتماد منظم النشاط', en: 'Organizer Membership Renewal Alert' },
    message: {
      ar: 'يرجى التأكد من تحديث بيانات تواصلك قبل موعد المراجعة السنوية لاعتماد منظمي الأنشطة.',
      en: 'Please ensure your contact details are up to date ahead of the annual organizer accreditation renewal.',
    },
    date: '2026/12/18',
    read: false,
    senderName: { ar: 'إدارة العضوية — نادي إرث', en: 'Erth Membership Office' },
    actionTab: 'settings',
  },
  {
    id: 'notif-sup-admin-msg',
    targetRole: 'supervisor',
    category: 'admin_message',
    title: { ar: 'توجيهات إدارة النادي لمنظمي الأنشطة', en: 'Club Administration Guidelines for Organizers' },
    message: {
      ar: 'يرجى تأكيد حضور المشاركين يوم النشاط وتصدير القوائم المعتمدة لإصدار شهادات المشاركة الرقمية تلقائياً.',
      en: 'Please confirm day-of participant attendance so digital participation certificates are verified automatically.',
    },
    date: '2026/12/18',
    read: true,
    senderName: { ar: 'مدير الموقع', en: 'Site Manager' },
    actionTab: 'participants',
  },
];

  const [contactSubmissions, setContactSubmissions] = useState<ContactSubmission[]>(() =>
    loadStored<ContactSubmission[]>('erth_contacts_v2', [])
  );
  const [notifications, setNotifications] = useState<ClubNotification[]>(() =>
    loadStored<ClubNotification[]>('erth_notifications_v1', INITIAL_NOTIFICATIONS)
  );
  const [participantMessages, setParticipantMessages] = useState<ParticipantMessage[]>(() =>
    loadStored<ParticipantMessage[]>('erth_participant_messages_v1', [])
  );
  const [activityReports, setActivityReports] = useState<ActivityReport[]>(() =>
    loadStored<ActivityReport[]>('erth_activity_reports_v1', [])
  );
  const [certificateApprovals, setCertificateApprovals] = useState<Record<string, boolean>>(() =>
    loadStored<Record<string, boolean>>('erth_cert_approvals_v1', {})
  );
  const [customCertificates, setCustomCertificates] = useState<CustomCertificateRecord[]>(() =>
    loadStored<CustomCertificateRecord[]>('erth_custom_certs_v1', [])
  );
  const [certificateSnapshots, setCertificateSnapshots] = useState<
    Record<string, CertificateSnapshot>
  >(() => loadStored<Record<string, CertificateSnapshot>>('erth_cert_snapshots_v1', {}));
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(() =>
    normalizeSiteContentConfig(
      loadStored<SiteContentConfig>('erth_site_content_v1', DEFAULT_SITE_CONTENT)
    )
  );
  const [siteContentDraft, setSiteContentDraft] = useState<SiteContentConfig | null>(() => {
    const loaded = loadStored<SiteContentConfig | null>('erth_site_content_draft_v1', null);
    return loaded ? normalizeSiteContentConfig(loaded) : null;
  });
  const [siteContentHistory, setSiteContentHistory] = useState<SiteInterfaceRevision[]>(() =>
    loadStored<SiteInterfaceRevision[]>('erth_site_content_history_v1', [])
  );
  const [rolePermissions, setRolePermissions] = useState<RolePermissionsMatrix>(() =>
    loadStored<RolePermissionsMatrix>('erth_role_permissions_v1', DEFAULT_ROLE_PERMISSIONS)
  );

  // Sync document dir, lang, and Tailwind dark class
  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('erth_lang', JSON.stringify(language));
      window.localStorage.setItem('erth_theme', JSON.stringify(theme));
    } catch {
      // Ignore storage quota issues
    }
  }, [language, theme]);

  useEffect(() => {
    clearAuthArtifactsFromStorage();

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    let pendingTimer: number | undefined;

    const isInSandbox = () => dataModeRef.current === 'dev_mock_sandbox';

    const clearLiveAuthState = () => {
      sessionVerifiedRef.current = false;
      setIsAuthenticated(false);
      setCurrentUser(null);
      setUserEmail('');
      setActiveRole('member');
      setMembershipApplications([]);
      setAuthUsers([]);
      setEligibleOrganizers([]);
    };

    const refreshActivitiesFromDb = async () => {
      if (cancelled || isInSandbox()) return;
      const result = await fetchActivitiesFromSupabase();
      if (!cancelled && !isInSandbox() && result.ok) {
        setActivities(result.activities);
        setActivitiesSource('supabase');
      }
    };

    const hydrateSupabaseUser = async (userId: string) => {
      const profile = await fetchProfileById(userId);
      if (cancelled || isInSandbox()) return;

      if (!profile || profile.authStatus === 'suspended') {
        await signOutWithSupabase();
        if (!cancelled && !isInSandbox()) {
          clearLiveAuthState();
        }
        return;
      }

      sessionVerifiedRef.current = true;
      setCurrentUser(profile);
      setActiveRole(toUiRole(profile.role));
      setUserEmail(profile.email);
      setIsAuthenticated(true);

      const [apps] = await Promise.all([
        fetchMembershipApplications(profile.role, profile.id),
        refreshActivitiesFromDb(),
      ]);
      if (!cancelled && !isInSandbox()) {
        setMembershipApplications(apps);
      }

      if (profile.role === 'admin') {
        const orgs = await fetchEligibleOrganizersFromSupabase();
        if (!cancelled && !isInSandbox()) {
          setEligibleOrganizers(orgs);
        }
      } else {
        setEligibleOrganizers([]);
      }
    };

    void (async () => {
      const supabase = await getSupabaseClient();
      if (!supabase || cancelled) return;

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, nextSession) => {
        if (cancelled) return;

        if (event === 'PASSWORD_RECOVERY') {
          setLoginInitialViewMode('recovery');
          setLoginInitialRecoveryStep('verify');
          setLoginModalOpen(true);
          return;
        }

        if (event === 'SIGNED_OUT') {
          if (!isInSandbox()) {
            clearLiveAuthState();
            void refreshActivitiesFromDb();
          }
          return;
        }

        if (
          (event === 'SIGNED_IN' ||
            event === 'TOKEN_REFRESHED' ||
            event === 'INITIAL_SESSION') &&
          nextSession?.user &&
          !isInSandbox()
        ) {
          if (pendingTimer) window.clearTimeout(pendingTimer);
          pendingTimer = window.setTimeout(() => {
            void hydrateSupabaseUser(nextSession.user.id);
          }, 0);
        }
      });

      unsubscribe = () => subscription.unsubscribe();

      // Load live public activities immediately so visitors see current Supabase records
      void refreshActivitiesFromDb();

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user && !cancelled && !isInSandbox()) {
        await hydrateSupabaseUser(session.user.id);
      }
    })();

    return () => {
      cancelled = true;
      if (pendingTimer) window.clearTimeout(pendingTimer);
      if (unsubscribe) unsubscribe();
    };
  }, []);

  useEffect(() => {
    try {
      if (activitiesSource === 'local') {
        window.localStorage.setItem('erth_activities_v4', JSON.stringify(activities));
      }
      window.localStorage.setItem('erth_news_v2', JSON.stringify(news));
      window.localStorage.setItem('erth_requests_v2', JSON.stringify(requests));
      window.localStorage.setItem('erth_members_v2', JSON.stringify(members));
      window.localStorage.setItem(
        'erth_enrolled_by_user_v1',
        JSON.stringify(enrolledByUser)
      );
      window.localStorage.setItem(
        'erth_registered_events_v2',
        JSON.stringify(registeredEventIds)
      );
      window.localStorage.setItem('erth_contacts_v2', JSON.stringify(contactSubmissions));
      window.localStorage.setItem('erth_notifications_v1', JSON.stringify(notifications));
      window.localStorage.setItem(
        'erth_participant_messages_v1',
        JSON.stringify(participantMessages)
      );
      window.localStorage.setItem('erth_activity_reports_v1', JSON.stringify(activityReports));
      window.localStorage.setItem('erth_cert_approvals_v1', JSON.stringify(certificateApprovals));
      window.localStorage.setItem('erth_custom_certs_v1', JSON.stringify(customCertificates));
      window.localStorage.setItem('erth_cert_snapshots_v1', JSON.stringify(certificateSnapshots));
      window.localStorage.setItem('erth_site_content_v1', JSON.stringify(siteContent));
      window.localStorage.setItem('erth_site_content_draft_v1', JSON.stringify(siteContentDraft));
      window.localStorage.setItem(
        'erth_site_content_history_v1',
        JSON.stringify(siteContentHistory)
      );
      window.localStorage.setItem('erth_role_permissions_v1', JSON.stringify(rolePermissions));
    } catch {
      // Ignore storage quota issues
    }
  }, [
    activities,
    activitiesSource,
    news,
    requests,
    members,
    enrolledByUser,
    registeredEventIds,
    contactSubmissions,
    notifications,
    participantMessages,
    activityReports,
    certificateApprovals,
    customCertificates,
    certificateSnapshots,
    siteContent,
    siteContentDraft,
    siteContentHistory,
    rolePermissions,
  ]);

  // Active mode selectors — strictly isolate sandbox collections from real state
  const isSandboxMode = dataMode === 'dev_mock_sandbox';
  const activeActivities = isSandboxMode ? sandboxActivities : activities;
  const setActiveActivities = isSandboxMode ? setSandboxActivities : setActivities;
  const activeNews = isSandboxMode ? sandboxNews : news;
  const setActiveNews = isSandboxMode ? setSandboxNews : setNews;
  const activeRequests = isSandboxMode ? sandboxRequests : requests;
  const setActiveRequests = isSandboxMode ? setSandboxRequests : setRequests;
  const activeMembers = isSandboxMode ? sandboxMembers : members;
  const setActiveMembers = isSandboxMode ? setSandboxMembers : setMembers;
  const activeNotifications = isSandboxMode ? sandboxNotifications : notifications;
  const setActiveNotifications = isSandboxMode ? setSandboxNotifications : setNotifications;
  const activeParticipantMessages = isSandboxMode
    ? sandboxParticipantMessages
    : participantMessages;
  const setActiveParticipantMessages = isSandboxMode
    ? setSandboxParticipantMessages
    : setParticipantMessages;
  const activeActivityReports = isSandboxMode ? sandboxActivityReports : activityReports;
  const setActiveActivityReports = isSandboxMode ? setSandboxActivityReports : setActivityReports;
  const activeCertificateApprovals = isSandboxMode
    ? sandboxCertificateApprovals
    : certificateApprovals;
  const setActiveCertificateApprovals = isSandboxMode
    ? setSandboxCertificateApprovals
    : setCertificateApprovals;
  const activeCustomCertificates = isSandboxMode
    ? sandboxCustomCertificates
    : customCertificates;
  const setActiveCustomCertificates = isSandboxMode
    ? setSandboxCustomCertificates
    : setCustomCertificates;
  const activeCertificateSnapshots = isSandboxMode
    ? sandboxCertificateSnapshots
    : certificateSnapshots;
  const setActiveCertificateSnapshots = isSandboxMode
    ? setSandboxCertificateSnapshots
    : setCertificateSnapshots;
  const activeEnrolledByUser = isSandboxMode ? sandboxEnrolledByUser : enrolledByUser;
  const setActiveEnrolledByUser = isSandboxMode ? setSandboxEnrolledByUser : setEnrolledByUser;
  const activeSiteContent = isSandboxMode ? sandboxSiteContent : siteContent;
  const setActiveSiteContent = isSandboxMode ? setSandboxSiteContent : setSiteContent;
  const activeSiteContentDraft = isSandboxMode ? sandboxSiteContentDraft : siteContentDraft;
  const setActiveSiteContentDraft = isSandboxMode
    ? setSandboxSiteContentDraft
    : setSiteContentDraft;
  const activeSiteContentHistory = isSandboxMode
    ? sandboxSiteContentHistory
    : siteContentHistory;
  const setActiveSiteContentHistory = isSandboxMode
    ? setSandboxSiteContentHistory
    : setSiteContentHistory;

  useEffect(() => {
    const root = document.documentElement;
    const normalized = normalizeSiteContentConfig(activeSiteContent);
    const branding = normalized.branding!;
    const fonts = getFontPairCssValues(branding.fontPair);
    root.style.setProperty('--font-display', fonts.display);
    root.style.setProperty('--font-body', fonts.body);
    root.style.setProperty('--erth-primary', branding.primaryColor);
    root.style.setProperty('--erth-secondary', branding.secondaryColor);
    root.style.setProperty('--erth-surface-bg', branding.surfaceBgColor);
    root.style.setProperty('--erth-text', branding.textColor);
    root.style.setProperty('--erth-btn-text', branding.buttonTextColor);
  }, [activeSiteContent]);
  const activeRolePermissions = isSandboxMode ? sandboxRolePermissions : rolePermissions;
  const setActiveRolePermissions = isSandboxMode ? setSandboxRolePermissions : setRolePermissions;
  const activeAuthUsers = isSandboxMode ? sandboxAuthUsers : authUsers;
  const setActiveAuthUsers = isSandboxMode ? setSandboxAuthUsers : setAuthUsers;

  const activeActivitiesRef = useRef(activeActivities);
  activeActivitiesRef.current = activeActivities;
  const activeRequestsRef = useRef(activeRequests);
  activeRequestsRef.current = activeRequests;
  const activeEnrolledRef = useRef(activeEnrolledByUser);
  activeEnrolledRef.current = activeEnrolledByUser;

  const currentUserEnrolledIds = getMemberEnrolledActivityIds(
    activeEnrolledByUser,
    currentUser,
    userEmail,
    isAuthenticated
  );

  const handleSelectRoleGuarded = (nextRole: AccountRole) => {
    if (!canAccessDashboard(currentUser, nextRole)) return;
    setActiveRole(nextRole);
  };

  const navigateTo = (page: PageId) => {
    if (page === 'activities') {
      setSelectedActivityCategory('all');
      setActivityNavVersion((prev) => prev + 1);
    }
    setPageHistory((prev) =>
      page !== currentPage ? [...prev.slice(-12), currentPage] : prev
    );
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoBack = () => {
    setPageHistory((prev) => {
      if (prev.length === 0) {
        setCurrentPage('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return [];
      }
      const nextStack = [...prev];
      const previousPage = nextStack.pop() || 'home';
      setCurrentPage(previousPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return nextStack;
    });
  };

  const handleSelectCategoryFromHome = (category: ActivityCategoryId) => {
    setSelectedActivityCategory(category);
    setActivityNavVersion((prev) => prev + 1);
    setCurrentPage('activities');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenNewsArticle = (articleId: string) => {
    setSelectedNewsId(articleId);
    navigateTo('news');
  };

  const resolveEnrolledOwnerKey = (
    req: Pick<EnrollmentRequest, 'userId' | 'email'>,
    usersList: AuthUser[]
  ): string => {
    if (req.userId) return req.userId;
    const clean = req.email?.trim().toLowerCase() || '';
    if (!clean) return '';
    const matched = usersList.find((u) => u.email.toLowerCase() === clean);
    return matched?.id || clean;
  };

  const lockCertificateSnapshot = (
    snapshotId: string,
    snapshot: CertificateSnapshot
  ) => {
    setActiveCertificateSnapshots((prev) =>
      prev[snapshotId] ? prev : { ...prev, [snapshotId]: snapshot }
    );
  };

  const pushNotification = (
    draft: Omit<ClubNotification, 'id' | 'date' | 'read'>
  ) => {
    const today = todayFormatted();
    const created: ClubNotification = {
      ...draft,
      id: generateSecureId('notif'),
      date: today,
      read: false,
    };
    setActiveNotifications((prev) => [created, ...prev]);
  };

  const handleMarkNotificationRead = (id: string) => {
    setActiveNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const handleToggleNotificationRead = (id: string) => {
    setActiveNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  };

  const handleMarkAllNotificationsRead = (role: AccountRole) => {
    const emailLower = (currentUser?.email || userEmail).trim().toLowerCase();
    setActiveNotifications((prev) =>
      prev.map((n) =>
        (n.targetRole === 'all' || n.targetRole === role) &&
        (!n.targetEmail || !emailLower || n.targetEmail.toLowerCase() === emailLower)
          ? { ...n, read: true }
          : n
      )
    );
  };

  const handleEnrollActivity = (
    act: ClubActivity,
    details?: {
      fullName?: string;
      age?: string;
      phone?: string;
      email?: string;
      gender?: 'male' | 'female';
      educationStage?: string;
      interests?: string;
      notes?: string;
      avatarDataUrl?: string;
    }
  ): { ok: boolean; errorAr?: string; errorEn?: string } => {
    const enrollRes = submitActivityEnrollment(
      {
        activities: activeActivitiesRef.current,
        requests: activeRequestsRef.current,
        enrolledByUser: activeEnrolledRef.current,
        authUsers: activeAuthUsers,
      },
      act,
      details,
      currentUser,
      userEmail
    );

    if (!enrollRes.ok || !enrollRes.request) {
      return {
        ok: false,
        errorAr: enrollRes.errorAr,
        errorEn: enrollRes.errorEn,
      };
    }

    const latestAct = activeActivitiesRef.current.find((a) => a.id === act.id) || act;
    const newReq = enrollRes.request;

    // Pending requests NEVER inflate participantsCount or enrolledActivityIds before approval
    activeRequestsRef.current = enrollRes.nextState.requests;
    setActiveRequests(enrollRes.nextState.requests);

    pushNotification({
      targetRole: 'supervisor',
      targetEmail: latestAct.supervisorEmail,
      category: 'activity_participants',
      title: {
        ar: `طلب تسجيل جديد في "${latestAct.title.ar}"`,
        en: `New Registration Request in "${latestAct.title.en}"`,
      },
      message: {
        ar: `تقدّم ${newReq.applicantName.ar} بطلب التسجيل في النشاط الذي تشرف عليه (بانتظار مراجعتك).`,
        en: `${newReq.applicantName.en} submitted a registration request for your supervised activity.`,
      },
      relatedActivityId: latestAct.id,
      actionTab: 'requests',
    });

    return { ok: true };
  };

  const handleRegisterEvent = (eventId: string) => {
    const ev = CLUB_EVENTS.find((item) => item.id === eventId);
    if (!registeredEventIds.includes(eventId)) {
      setRegisteredEventIds((prev) => [...prev, eventId]);
      if (ev) {
        pushNotification({
          targetRole: 'member',
          targetEmail: currentUser?.email,
          category: 'registration_confirmed',
          title: {
            ar: `تأكيد التسجيل في فعالية "${ev.title.ar}"`,
            en: `Registration Confirmed — "${ev.title.en}"`,
          },
          message: {
            ar: `تم تأكيد مقعدك في الفعالية بتاريخ ${ev.day} ${ev.month.ar} في ${ev.location.ar}.`,
            en: `Your seat is confirmed for ${ev.month.en} ${ev.day} at ${ev.location.en}.`,
          },
        });
        pushNotification({
          targetRole: 'supervisor',
          category: 'event_registration',
          title: {
            ar: `تأكيد تسجيل في فعالية "${ev.title.ar}"`,
            en: `Event Registration Confirmed — "${ev.title.en}"`,
          },
          message: {
            ar: `تم تسجيل حضور جديد في فعالية ${ev.title.ar}.`,
            en: `A new registration was confirmed for ${ev.title.en}.`,
          },
        });
      }
    }
    navigateTo('events');
  };

  const handleAddActivity = async (
    draft: Omit<ClubActivity, 'id' | 'participantsCount'>,
    actingActor: AuthUser | null = currentUser
  ): Promise<{ ok: boolean; errorAr?: string; errorEn?: string }> => {
    const isAdmin =
      assertAuthorized(actingActor, 'admin:approve_activities_and_edits', activeRolePermissions).ok;
    const isOrganizer =
      assertAuthorized(actingActor, 'organizer:create_drafts', activeRolePermissions).ok ||
      assertAuthorized(actingActor, 'organizer:submit_activities', activeRolePermissions).ok;

    if (!isAdmin && !isOrganizer) {
      return {
        ok: false,
        errorAr: 'ليست لديك صلاحية إنشاء الأنشطة.',
        errorEn: 'You do not have permission to create activities.',
      };
    }

    // Organizers cannot publish directly — forced to draft or pending_approval, bound to own email/id
    const pubStatus: ActivityPublicationStatus = isAdmin
      ? draft.publicationStatus || 'published'
      : draft.publicationStatus === 'draft'
        ? 'draft'
        : 'pending_approval';

    // Always bind newly created activities to the authenticated creator (Admin or Organizer).
    const creatorName = (actingActor?.fullName || actingActor?.email || '').trim() || 'مشرف النشاط';
    const resolvedSupervisorEmail = actingActor?.email;
    const resolvedSupervisorName = { ar: creatorName, en: creatorName };
    const resolvedOrganizerId = isValidUuid(actingActor?.id) ? actingActor!.id : null;

    let created: ClubActivity;
    if (!isSandboxMode) {
      const dbResult = await createActivityInSupabase(
        {
          ...draft,
          organizerId: resolvedOrganizerId,
          supervisor: resolvedSupervisorName,
          supervisorEmail: resolvedSupervisorEmail,
          publicationStatus: pubStatus,
        },
        actingActor
      );
      if (!dbResult.ok || !dbResult.activity) {
        return {
          ok: false,
          errorAr: dbResult.errorAr,
          errorEn: dbResult.errorEn,
        };
      }
      created = dbResult.activity;
      setActivitiesSource('supabase');
    } else {
      created = {
        ...draft,
        organizerId: resolvedOrganizerId,
        supervisor: resolvedSupervisorName,
        supervisorEmail: resolvedSupervisorEmail,
        publicationStatus: pubStatus,
        id: generateSecureId('act'),
        participantsCount: 0,
      };
    }

    setActiveActivities((prev) => [created, ...prev]);

    if (pubStatus === 'published') {
      if (created.supervisorEmail) {
        const orgCert = issueOrganizerCertificateSnapshot({
          activity: created,
          authUsers: activeAuthUsers,
          members: activeMembers,
          existingSnapshots: activeCertificateSnapshots,
          language,
        });
        if (orgCert.ok && orgCert.certId && orgCert.snapshot) {
          lockCertificateSnapshot(orgCert.certId, orgCert.snapshot);
        }
      }
      pushNotification({
        targetRole: 'member',
        category: 'activity_invitation',
        title: {
          ar: `دعوة للمشاركة في نشاط جديد: ${created.title.ar}`,
          en: `New Activity Invitation: ${created.title.en}`,
        },
        message: {
          ar: `أُضيف نشاط "${created.title.ar}" في ${created.location.ar} (${created.dateRange}). بادر بالتسجيل قبل امتلاء المقاعد.`,
          en: `"${created.title.en}" is now open at ${created.location.en} (${created.dateRange}).`,
        },
        relatedActivityId: created.id,
        actionTab: 'activities',
      });
    } else if (pubStatus === 'pending_approval') {
      pushNotification({
        targetRole: 'supervisor',
        targetEmail: created.supervisorEmail,
        category: 'management_invitation',
        title: {
          ar: `تم إرسال نشاط "${created.title.ar}" لموافقة مدير الموقع`,
          en: `Activity "${created.title.en}" Sent for Manager Approval`,
        },
        message: {
          ar: `نشاط "${created.title.ar}" محفوظ حالياً في قائمة الانتظار ولن يظهر للجمهور حتى موافقة مدير الموقع.`,
          en: `"${created.title.en}" is awaiting Site Manager approval before publication.`,
        },
        relatedActivityId: created.id,
        actionTab: 'activities',
      });
    }
    return { ok: true };
  };

  const handleSubmitActivityForApproval = async (
    activityId: string
  ): Promise<{ ok: boolean; errorAr?: string; errorEn?: string }> => {
    const act = activeActivities.find((a) => a.id === activityId);
    if (!act || !canManageActivity(currentUser, act)) {
      return {
        ok: false,
        errorAr: 'ليست لديك صلاحية إرسال هذا النشاط للموافقة.',
        errorEn: 'You do not have permission to submit this activity.',
      };
    }

    if (!isSandboxMode && isValidUuid(act.id)) {
      const dbResult = await updateActivityStatusInSupabase(act, 'pending_approval', currentUser);
      if (!dbResult.ok || !dbResult.activity) {
        return { ok: false, errorAr: dbResult.errorAr, errorEn: dbResult.errorEn };
      }
      setActiveActivities((prev) =>
        prev.map((a) => (a.id === activityId ? dbResult.activity! : a))
      );
    } else {
      setActiveActivities((prev) =>
        prev.map((a) =>
          a.id === activityId
            ? { ...a, publicationStatus: 'pending_approval', rejectionReason: undefined }
            : a
        )
      );
    }

    pushNotification({
      targetRole: 'supervisor',
      targetEmail: act.supervisorEmail,
      category: 'management_invitation',
      title: {
        ar: `تم إرسال مسودة "${act.title.ar}" لموافقة مدير الموقع`,
        en: `Draft "${act.title.en}" Submitted for Approval`,
      },
      message: {
        ar: `أُرسل النشاط للمراجعة من طرف مدير الموقع وسيتم إشعارك فور اتخاذ القرار.`,
        en: `The activity has been sent to the Site Manager for review.`,
      },
      relatedActivityId: act.id,
      actionTab: 'activities',
    });
    return { ok: true };
  };

  const handleApproveActivityPublication = async (
    activityId: string,
    approved: boolean,
    rejectionReason?: string
  ): Promise<{ ok: boolean; errorAr?: string; errorEn?: string }> => {
    if (!assertAuthorized(currentUser, 'admin:approve_activities_and_edits', activeRolePermissions).ok) {
      return {
        ok: false,
        errorAr: 'هذه الصلاحية مقتصرة على مدير الموقع.',
        errorEn: 'Admin permission required.',
      };
    }
    const targetAct = activeActivities.find((a) => a.id === activityId);
    if (!targetAct) return { ok: false, errorAr: 'النشاط غير موجود.', errorEn: 'Activity not found.' };

    const cleanReason = rejectionReason?.trim();
    const resolvedReason: BilingualText | undefined = !approved
      ? {
          ar: cleanReason || 'يرجى استكمال تفاصيل البرنامج أو تعديل الموعد والمكان المقترح.',
          en: cleanReason || 'Please refine the program details or proposed schedule/venue.',
        }
      : undefined;

    if (!isSandboxMode && isValidUuid(targetAct.id)) {
      const dbResult = await updateActivityStatusInSupabase(
        targetAct,
        approved ? 'published' : 'rejected',
        currentUser,
        resolvedReason?.ar
      );
      if (!dbResult.ok || !dbResult.activity) {
        return { ok: false, errorAr: dbResult.errorAr, errorEn: dbResult.errorEn };
      }
      setActiveActivities((prev) =>
        prev.map((a) => (a.id === activityId ? dbResult.activity! : a))
      );
    } else {
      setActiveActivities((prev) =>
        prev.map((a) =>
          a.id === activityId
            ? {
                ...a,
                publicationStatus: approved ? 'published' : 'rejected',
                rejectionReason: resolvedReason,
              }
            : a
        )
      );
    }

    if (approved) {
      if (targetAct.supervisorEmail) {
        const publishedAct: ClubActivity = { ...targetAct, publicationStatus: 'published' };
        const orgCert = issueOrganizerCertificateSnapshot({
          activity: publishedAct,
          authUsers: activeAuthUsers,
          members: activeMembers,
          existingSnapshots: activeCertificateSnapshots,
          language,
        });
        if (orgCert.ok && orgCert.certId && orgCert.snapshot) {
          lockCertificateSnapshot(orgCert.certId, orgCert.snapshot);
        }
      }
      pushNotification({
        targetRole: 'supervisor',
        targetEmail: targetAct.supervisorEmail,
        category: 'proposal_approved',
        title: {
          ar: `تم قبول ونشر نشاط "${targetAct.title.ar}"`,
          en: `Activity Approved & Published: "${targetAct.title.en}"`,
        },
        message: {
          ar: `وافق مدير الموقع على نشاط "${targetAct.title.ar}" وأصبح منشوراً ومتاحاً لتسجيل الأعضاء.`,
          en: `The Site Manager approved "${targetAct.title.en}". It is now live for member enrollment.`,
        },
        relatedActivityId: targetAct.id,
        actionTab: 'activities',
      });
      pushNotification({
        targetRole: 'member',
        category: 'activity_invitation',
        title: {
          ar: `نشاط جديد متاح: ${targetAct.title.ar}`,
          en: `New Activity Available: ${targetAct.title.en}`,
        },
        message: {
          ar: `أُضيف نشاط "${targetAct.title.ar}" في ${targetAct.location.ar} (${targetAct.dateRange}).`,
          en: `"${targetAct.title.en}" is now open at ${targetAct.location.en} (${targetAct.dateRange}).`,
        },
        relatedActivityId: targetAct.id,
        actionTab: 'activities',
      });
    } else {
      pushNotification({
        targetRole: 'supervisor',
        targetEmail: targetAct.supervisorEmail,
        category: 'admin_message',
        title: {
          ar: `لم يُعتمد نشر نشاط "${targetAct.title.ar}"`,
          en: `Activity Submission Declined: "${targetAct.title.en}"`,
        },
        message: {
          ar: `رفض مدير الموقع طلب نشر النشاط. السبب: ${resolvedReason?.ar}`,
          en: `Site Manager declined publishing this activity. Reason: ${resolvedReason?.en}`,
        },
        relatedActivityId: targetAct.id,
        actionTab: 'activities',
      });
    }
    return { ok: true };
  };

  const handleToggleActivityPublication = async (
    activityId: string,
    publicationStatus: ActivityPublicationStatus
  ): Promise<{ ok: boolean; errorAr?: string; errorEn?: string }> => {
    if (!assertAuthorized(currentUser, 'admin:approve_activities_and_edits', activeRolePermissions).ok) {
      return {
        ok: false,
        errorAr: 'هذه الصلاحية مقتصرة على مدير الموقع.',
        errorEn: 'Admin permission required.',
      };
    }
    const targetAct = activeActivities.find((a) => a.id === activityId);
    if (!targetAct) return { ok: false, errorAr: 'النشاط غير موجود.', errorEn: 'Activity not found.' };

    if (!isSandboxMode && isValidUuid(targetAct.id)) {
      const dbResult = await updateActivityStatusInSupabase(
        targetAct,
        publicationStatus,
        currentUser
      );
      if (!dbResult.ok || !dbResult.activity) {
        return { ok: false, errorAr: dbResult.errorAr, errorEn: dbResult.errorEn };
      }
      setActiveActivities((prev) =>
        prev.map((a) => (a.id === activityId ? dbResult.activity! : a))
      );
      return { ok: true };
    }

    setActiveActivities((prev) =>
      prev.map((a) =>
        a.id === activityId
          ? { ...a, publicationStatus, rejectionReason: undefined }
          : a
      )
    );
    return { ok: true };
  };

  const handleAssignActivitySupervisor = async (
    activityId: string,
    supervisorMember: ClubMemberRecord
  ): Promise<{ ok: boolean; errorAr?: string; errorEn?: string }> => {
    if (!assertAuthorized(currentUser, 'admin:approve_activities_and_edits', activeRolePermissions).ok) {
      return {
        ok: false,
        errorAr: 'تعيين المشرفين مقتصر على مدير الموقع.',
        errorEn: 'Only admins can assign organizers.',
      };
    }
    const act = activeActivities.find((a) => a.id === activityId);
    if (!act) return { ok: false, errorAr: 'النشاط غير موجود.', errorEn: 'Activity not found.' };

    if (!isSandboxMode && isValidUuid(act.id)) {
      const dbResult = await assignActivityOrganizerInSupabase(
        act,
        supervisorMember,
        currentUser
      );
      if (!dbResult.ok || !dbResult.activity) {
        return { ok: false, errorAr: dbResult.errorAr, errorEn: dbResult.errorEn };
      }
      setActiveActivities((prev) =>
        prev.map((a) => (a.id === activityId ? dbResult.activity! : a))
      );
    } else {
      setActiveActivities((prev) =>
        prev.map((a) =>
          a.id === activityId
            ? {
                ...a,
                organizerId: isValidUuid(supervisorMember.id) ? supervisorMember.id : a.organizerId,
                supervisor: supervisorMember.name,
                supervisorEmail: supervisorMember.email,
              }
            : a
        )
      );
    }

    pushNotification({
      targetRole: 'supervisor',
      targetEmail: supervisorMember.email,
      category: 'management_invitation',
      title: {
        ar: `تم تعيينك منظّماً لنشاط "${act.title.ar}"`,
        en: `Assigned as Organizer for "${act.title.en}"`,
      },
      message: {
        ar: `عيّنك مدير الموقع مشرفاً ومنظّماً لنشاط "${act.title.ar}". يمكنك إدارته الآن من قسم إدارة الأنشطة.`,
        en: `The Site Manager assigned you to supervise "${act.title.en}".`,
      },
      relatedActivityId: act.id,
      actionTab: 'activities',
    });
    return { ok: true };
  };

  const handleUpdateRequestStatus = (
    id: string,
    status: RequestStatus,
    rejectionReason?: string
  ): { ok: boolean; errorAr?: string; errorEn?: string } => {
    const targetReq = activeRequestsRef.current.find((r) => r.id === id);
    if (!targetReq) {
      return {
        ok: false,
        errorAr: 'تعذر العثور على الطلب المطلوب.',
        errorEn: 'Target request was not found.',
      };
    }

    const reqType = targetReq.requestType || 'enrollment';

    if (reqType === 'enrollment') {
      const transition = reviewEnrollmentRequestTransition(
        {
          activities: activeActivitiesRef.current,
          requests: activeRequestsRef.current,
          enrolledByUser: activeEnrolledRef.current,
          authUsers: activeAuthUsers,
        },
        id,
        status,
        currentUser,
        activeRolePermissions,
        rejectionReason
      );
      if (!transition.ok) {
        return {
          ok: false,
          errorAr: transition.errorAr,
          errorEn: transition.errorEn,
        };
      }

      activeActivitiesRef.current = transition.nextState.activities;
      activeRequestsRef.current = transition.nextState.requests;
      activeEnrolledRef.current = transition.nextState.enrolledByUser;
      setActiveActivities(transition.nextState.activities);
      setActiveRequests(transition.nextState.requests);
      setActiveEnrolledByUser(transition.nextState.enrolledByUser);

      const cleanReason = rejectionReason?.trim();
      const resolvedRejectionReason: BilingualText | undefined =
        status === 'rejected'
          ? {
              ar:
                cleanReason ||
                'لم يستوفِ الطلب شروط المشاركة المحددة أو اكتمل العدد المتاح في النشاط.',
              en:
                cleanReason ||
                'Request did not meet participation requirements or activity capacity is full.',
            }
          : undefined;

      if (status === 'approved' && targetReq.status !== 'approved') {
        pushNotification({
          targetRole: 'member',
          targetEmail: targetReq.email,
          category: 'registration_confirmed',
          title: {
            ar: `تم تأكيد تسجيلك في نشاط "${targetReq.activityTitle.ar}"`,
            en: `Enrollment Confirmed — "${targetReq.activityTitle.en}"`,
          },
          message: {
            ar: `وافق منظم النشاط على طلب تسجيلك. يمكنك الآن متابعة تفاصيل النشاط وشهادات المشاركة من حسابك.`,
            en: `Your enrollment request was approved. View activity details and certificates in your dashboard.`,
          },
          relatedActivityId: targetReq.activityId,
          actionTab: 'activities',
        });
      } else if (status === 'waitlisted' && targetReq.status !== 'waitlisted') {
        pushNotification({
          targetRole: 'member',
          targetEmail: targetReq.email,
          category: 'activity_invitation',
          title: {
            ar: `أُدرج طلبك في قائمة الانتظار لنشاط "${targetReq.activityTitle.ar}"`,
            en: `Added to Waitlist — "${targetReq.activityTitle.en}"`,
          },
          message: {
            ar: `تم وضع تسجيلك في قائمة الانتظار وسيتم إشعارك فور توفر مقعد شاغر.`,
            en: `Your registration has been placed on the waitlist. We will notify you as soon as a seat opens.`,
          },
          relatedActivityId: targetReq.activityId,
          actionTab: 'requests',
        });
      } else if (status === 'rejected' && targetReq.status !== 'rejected') {
        pushNotification({
          targetRole: 'member',
          targetEmail: targetReq.email,
          category: 'admin_message',
          title: {
            ar: `تحديث بخصوص طلب تسجيلك في "${targetReq.activityTitle.ar}"`,
            en: `Update on Enrollment Request — "${targetReq.activityTitle.en}"`,
          },
          message: {
            ar: `نعتذر عن عدم قبول الطلب حالياً. سبب الرفض: ${
              resolvedRejectionReason?.ar || 'اكتمل العدد المتاح أو لم تستوفِ الشروط.'
            }`,
            en: `Your request was declined. Reason: ${
              resolvedRejectionReason?.en || 'Capacity full or criteria not met.'
            }`,
          },
          relatedActivityId: targetReq.activityId,
          actionTab: 'requests',
        });
      }

      return { ok: true };
    }

    const adminCheck = assertAuthorized(
      currentUser,
      'admin:approve_activities_and_edits',
      activeRolePermissions
    );
    if (!adminCheck.ok) return adminCheck;
    if (reqType === 'become_organizer') {
      const roleCheck = assertAuthorized(
        currentUser,
        'admin:manage_members_and_roles',
        activeRolePermissions
      );
      if (!roleCheck.ok) return roleCheck;
    }

    const cleanReason = rejectionReason?.trim();
    const resolvedRejectionReason: BilingualText | undefined =
      status === 'rejected'
        ? {
            ar:
              cleanReason ||
              'لم يستوفِ الطلب شروط المشاركة المحددة أو اكتمل العدد المتاح في النشاط.',
            en:
              cleanReason ||
              'Request did not meet participation requirements or activity capacity is full.',
          }
        : undefined;

    setActiveRequests((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              status,
              rejectionReason: status === 'rejected' ? resolvedRejectionReason : undefined,
            }
          : r
      )
    );

    if (reqType === 'organize' && status === 'approved' && targetReq.status !== 'approved') {
      const todayStr = todayFormatted();
      const endDateStr = new Date(Date.now() + 30 * 86400000)
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, '/');
      const resolvedCapacity = Math.max(
        5,
        Math.min(500, Number(targetReq.proposedCapacity) || 35)
      );
      handleAddActivity(
        {
          category: targetReq.proposedCategory || 'cultural',
          title: targetReq.activityTitle,
          description: targetReq.notes || {
            ar: 'نشاط شبابي مقترح ومعتمد ضمن برامج نادي إرث.',
            en: 'Approved youth-proposed activity within Erth Club.',
          },
          schedule: {
            ar: targetReq.proposedSchedule || 'وفق جدول النادي الأسبوعي',
            en: targetReq.proposedSchedule || 'Per club weekly schedule',
          },
          dateRange: `${todayStr} - ${endDateStr}`,
          supervisor: targetReq.applicantName,
          supervisorEmail: targetReq.email,
          capacity: resolvedCapacity,
          image: IMAGES.outdoorTeam,
          location: {
            ar: targetReq.proposedLocation || 'دار الشباب مراكب قدور - سوق أهراس',
            en: targetReq.proposedLocation || 'Dar El Chebab Marakeb Kaddour - Souk Ahras',
          },
          status: 'active',
          publicationStatus: 'published',
        },
        currentUser
      );

      if (targetReq.email) {
        const targetEmailLower = targetReq.email.toLowerCase();
        setActiveMembers((prev) =>
          prev.map((m) =>
            m.email.toLowerCase() === targetEmailLower && m.role === 'member'
              ? { ...m, role: 'supervisor' }
              : m
          )
        );
        setActiveAuthUsers((prev) =>
          prev.map((u) =>
            u.email.toLowerCase() === targetEmailLower && u.role === 'member'
              ? { ...u, role: 'organizer', updatedAt: todayFormatted() }
              : u
          )
        );
      }

      pushNotification({
        targetRole: 'member',
        targetEmail: targetReq.email,
        category: 'organizer_approval',
        title: {
          ar: `تم قبول اعتمادك لتنظيم "${targetReq.activityTitle.ar}" وأصبحت منظم نشاط`,
          en: `Approved to Organize "${targetReq.activityTitle.en}" — You are now an Organizer`,
        },
        message: {
          ar: `تهانينا! وافقت إدارة النادي على طلبك لتنظيم "${targetReq.activityTitle.ar}" وتمت ترقية صلاحيتك إلى منظم نشاط.`,
          en: `Congratulations! Your proposal for "${targetReq.activityTitle.en}" was approved and you are now an Activity Organizer.`,
        },
        actionTab: 'activities',
      });
      pushNotification({
        targetRole: 'supervisor',
        targetEmail: targetReq.email,
        category: 'proposal_approved',
        title: {
          ar: `تم قبول النشاط المقترح: "${targetReq.activityTitle.ar}"`,
          en: `Proposed Activity Approved: "${targetReq.activityTitle.en}"`,
        },
        message: {
          ar: `تم اعتماد نشاطك المقترح ونشره رسمياً ضمن قائمة الأنشطة التي تشرف عليها.`,
          en: `Your proposed activity has been approved and added to your supervised activities.`,
        },
        actionTab: 'activities',
      });
    } else if (reqType === 'edit_activity' && targetReq.status !== status) {
      if (status === 'approved' && targetReq.proposedChanges) {
        const changes = targetReq.proposedChanges;
        const existingAct = activeActivitiesRef.current.find(
          (a) => a.id === targetReq.activityId
        );
        if (!isSandboxMode && existingAct && isValidUuid(existingAct.id)) {
          void updateActivityInSupabase(
            existingAct.id,
            changes,
            existingAct,
            currentUser
          ).then((res) => {
            if (res.ok && res.activity) {
              setActiveActivities((prev) =>
                prev.map((a) => (a.id === existingAct.id ? res.activity! : a))
              );
            }
          });
        }
        setActiveActivities((prev) =>
          prev.map((a) =>
            a.id === targetReq.activityId
              ? {
                  ...a,
                  title: changes.title,
                  category: changes.category,
                  description: changes.description,
                  schedule: changes.schedule,
                  scheduleDays: changes.scheduleDays,
                  scheduleTime: changes.scheduleTime,
                  isRecurring: changes.isRecurring,
                  detailedSchedule: changes.detailedSchedule,
                  startDate: changes.startDate,
                  endDate: changes.endDate,
                  dateRange: changes.dateRange,
                  minAge: changes.minAge,
                  maxAge: changes.maxAge,
                  ageGroup: changes.ageGroup,
                  location: changes.location,
                  capacity: Math.max(a.participantsCount, changes.capacity),
                  image: changes.image,
                  conditions: changes.conditions,
                  registrationDeadline: changes.registrationDeadline,
                  detailedProgram: changes.detailedProgram,
                  programSections: changes.programSections,
                  additionalDetails: changes.additionalDetails,
                }
              : a
          )
        );
        pushNotification({
          targetRole: 'supervisor',
          targetEmail: targetReq.email,
          category: 'proposal_approved',
          title: {
            ar: `تمت الموافقة على تعديل نشاط "${changes.title.ar}"`,
            en: `Activity Edit Approved: "${changes.title.en}"`,
          },
          message: {
            ar: `اعتمد مدير الموقع التعديلات المطلوبة على نشاط "${changes.title.ar}" وتم تحديث النسخة المنشورة.`,
            en: `The Site Manager approved your requested changes for "${changes.title.en}".`,
          },
          relatedActivityId: targetReq.activityId,
          actionTab: 'activities',
        });
      } else if (status === 'rejected') {
        pushNotification({
          targetRole: 'supervisor',
          targetEmail: targetReq.email,
          category: 'admin_message',
          title: {
            ar: `تم رفض طلب تعديل نشاط "${targetReq.activityTitle.ar}"`,
            en: `Activity Edit Request Declined: "${targetReq.activityTitle.en}"`,
          },
          message: {
            ar: `احتفظت الإدارة بالنسخة المنشورة الحالية دون تغيير. السبب: ${
              resolvedRejectionReason?.ar || 'التعديلات غير متوافقة مع الخطة.'
            }`,
            en: `The published activity version was kept unchanged. Reason: ${
              resolvedRejectionReason?.en || 'Requested edits were declined.'
            }`,
          },
          relatedActivityId: targetReq.activityId,
          actionTab: 'activities',
        });
      }
    } else if (reqType === 'delete_activity' && targetReq.status !== status) {
      if (status === 'approved') {
        if (!isSandboxMode && isValidUuid(targetReq.activityId)) {
          void deleteActivityInSupabase(targetReq.activityId);
        }
        setActiveActivities((prev) => prev.filter((a) => a.id !== targetReq.activityId));
        setActiveEnrolledByUser((prev) => {
          const next: Record<string, string[]> = {};
          Object.entries(prev).forEach(([k, ids]) => {
            next[k] = ids.filter((aid) => aid !== targetReq.activityId);
          });
          return next;
        });
        pushNotification({
          targetRole: 'supervisor',
          targetEmail: targetReq.email,
          category: 'proposal_approved',
          title: {
            ar: `تمت الموافقة على حذف نشاط "${targetReq.activityTitle.ar}"`,
            en: `Activity Deletion Approved: "${targetReq.activityTitle.en}"`,
          },
          message: {
            ar: `تمت مراجعة طلب حذف النشاط واعتماده من قبل مدير الموقع.`,
            en: `Your activity deletion request has been approved by the Site Manager.`,
          },
          actionTab: 'activities',
        });
      } else if (status === 'rejected') {
        pushNotification({
          targetRole: 'supervisor',
          targetEmail: targetReq.email,
          category: 'admin_message',
          title: {
            ar: `تم رفض طلب حذف نشاط "${targetReq.activityTitle.ar}"`,
            en: `Activity Delete Request Declined: "${targetReq.activityTitle.en}"`,
          },
          message: {
            ar: `يبقى النشاط منشوراً كما هو. السبب: ${
              resolvedRejectionReason?.ar || 'النشاط ما زال ضمن البرامج المعتمدة.'
            }`,
            en: `The activity remains published. Reason: ${
              resolvedRejectionReason?.en || 'Deletion request was declined.'
            }`,
          },
          relatedActivityId: targetReq.activityId,
          actionTab: 'activities',
        });
      }
    } else if (reqType === 'become_organizer' && status === 'approved' && targetReq.status !== 'approved') {
      const catMeta = ACTIVITY_CATEGORIES.find((c) => c.id === targetReq.proposedCategory);
      if (targetReq.email) {
        const targetEmailLower = targetReq.email.toLowerCase();
        setActiveMembers((prev) =>
          prev.map((m) =>
            m.email.toLowerCase() === targetEmailLower
              ? {
                  ...m,
                  role: 'supervisor',
                  committee: catMeta ? catMeta.name : m.committee,
                }
              : m
          )
        );
        setActiveAuthUsers((prev) =>
          prev.map((u) =>
            u.email.toLowerCase() === targetEmailLower
              ? { ...u, role: 'organizer', updatedAt: todayFormatted() }
              : u
          )
        );
      }

      pushNotification({
        targetRole: 'member',
        targetEmail: targetReq.email,
        category: 'organizer_approval',
        title: {
          ar: 'تم قبول طلبك وأصبحت منظم نشاط في نادي إرث',
          en: 'Your Organizer Application Was Approved — You Are Now an Activity Organizer',
        },
        message: {
          ar: `تهانينا! اعتمدت إدارة النادي طلبك لتصبح منظم نشاط رسمياً${
            catMeta ? ` في مجال ${catMeta.name.ar}` : ''
          }. يمكنك الآن إدارة الأنشطة والمشاركين من بوابة منظم النشاط.`,
          en: `Congratulations! Your application to become an Activity Organizer${
            catMeta ? ` in ${catMeta.name.en}` : ''
          } has been approved.`,
        },
        actionTab: 'overview',
      });

      pushNotification({
        targetRole: 'supervisor',
        targetEmail: targetReq.email,
        category: 'management_invitation',
        title: {
          ar: 'مرحباً بك في فريق منظمي أنشطة نادي إرث',
          en: 'Welcome to the Erth Club Activity Organizers Team',
        },
        message: {
          ar: 'تم تفعيل صلاحياتك كمنظم نشاط بنجاح، ويمكنك الآن إضافة الأنشطة وإدارة المشاركين.',
          en: 'Your Activity Organizer permissions are now active. You can create activities and manage participants.',
        },
        actionTab: 'activities',
      });
    } else if (reqType === 'become_organizer' && status === 'rejected' && targetReq.status !== 'rejected') {
      pushNotification({
        targetRole: 'member',
        targetEmail: targetReq.email,
        category: 'admin_message',
        title: {
          ar: 'تحديث حول طلب الانضمام كمنظم نشاط',
          en: 'Update on Your Activity Organizer Application',
        },
        message: {
          ar: `تمت مراجعة طلبك ولم يُعتمد في هذه المرحلة. السبب: ${
            resolvedRejectionReason?.ar || 'ننصح بمزيد من المشاركة في الأنشطة قبل الترقية لمنظم نشاط.'
          }`,
          en: `Your organizer application was not approved at this stage. Reason: ${
            resolvedRejectionReason?.en || 'More prior activity participation is recommended.'
          }`,
        },
        actionTab: 'requests',
      });
    } else if (reqType === 'organize' && status === 'rejected' && targetReq.status !== 'rejected') {
      pushNotification({
        targetRole: 'member',
        targetEmail: targetReq.email,
        category: 'admin_message',
        title: {
          ar: `تحديث حول طلب تنظيم نشاط "${targetReq.activityTitle.ar}"`,
          en: `Proposal Update — "${targetReq.activityTitle.en}"`,
        },
        message: {
          ar: `تمت مراجعة طلبك ولم يُعتمد في هذه المرحلة. السبب: ${
            resolvedRejectionReason?.ar || 'البرنامج يتطلب مزيداً من التفاصيل التنظيمية.'
          }`,
          en: `Your proposal was not approved at this time. Reason: ${
            resolvedRejectionReason?.en || 'Further organizational details required.'
          }`,
        },
        actionTab: 'requests',
      });
    }

    return { ok: true };
  };

  const handleToggleAttendanceConfirmed = (requestId: string) => {
    const req = activeRequests.find((r) => r.id === requestId);
    if (!req) return;
    const act = activeActivities.find((a) => a.id === req.activityId);
    if (!act || !canManageActivity(currentUser, act)) return;

    const nextConfirmed = !req.attendanceConfirmed;
    if (nextConfirmed && req.status !== 'approved' && act.participantsCount >= act.capacity) {
      return;
    }

    const wasApproved = req.status === 'approved';
    const nextStatus: RequestStatus = nextConfirmed ? 'approved' : req.status;

    setActiveRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: nextStatus,
              attendanceConfirmed: nextConfirmed,
            }
          : r
      )
    );

    if (nextConfirmed && !wasApproved) {
      const ownerKey = resolveEnrolledOwnerKey(req, activeAuthUsers);
      setActiveActivities((prev) =>
        prev.map((a) =>
          a.id === act.id
            ? { ...a, participantsCount: Math.min(a.capacity, a.participantsCount + 1) }
            : a
        )
      );
      if (ownerKey) {
        setActiveEnrolledByUser((prev) => {
          const list = prev[ownerKey] || [];
          return list.includes(act.id) ? prev : { ...prev, [ownerKey]: [...list, act.id] };
        });
      }
    }

    if (nextConfirmed) {
      const holderUser =
        activeAuthUsers.find(
          (u) =>
            (req.userId && u.id === req.userId) ||
            (req.email && u.email.toLowerCase() === req.email.trim().toLowerCase())
        ) || null;
      const confirmedReq: EnrollmentRequest = {
        ...req,
        status: 'approved',
        attendanceConfirmed: true,
      };
      const issued = issueParticipationCertificateSnapshot({
        activity: act,
        request: confirmedReq,
        holderUser,
        authUsers: activeAuthUsers,
        members: activeMembers,
        existingSnapshots: activeCertificateSnapshots,
        language,
      });
      if (issued.ok && issued.certId && issued.snapshot) {
        lockCertificateSnapshot(issued.certId, issued.snapshot);

        pushNotification({
          targetRole: 'member',
          targetEmail: req.email,
          category: 'registration_confirmed',
          title: {
            ar: `تم تأكيد حضورك في "${req.activityTitle.ar}"`,
            en: `Attendance Confirmed — "${req.activityTitle.en}"`,
          },
          message: {
            ar: `أكّد منظم النشاط حضورك في "${req.activityTitle.ar}" وأصبحت شهادة المشاركة متاحة ومعتمدة في حسابك.`,
            en: `Your attendance in "${req.activityTitle.en}" was confirmed and your Participation Certificate is now verified.`,
          },
          relatedActivityId: req.activityId,
          actionTab: 'certificates',
        });
      }
    }
  };

  const handleToggleDayCheckIn = (requestId: string) => {
    const req = activeRequests.find((r) => r.id === requestId);
    if (!req) return;
    const act = activeActivities.find((a) => a.id === req.activityId);
    if (!act || !canManageActivity(currentUser, act)) return;

    const nextChecked = !req.checkedInToday;
    if (nextChecked && req.status !== 'approved' && act.participantsCount >= act.capacity) {
      return;
    }

    const wasApproved = req.status === 'approved';
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setActiveRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: nextChecked ? 'approved' : r.status,
              checkedInToday: nextChecked,
              checkedInAt: nextChecked ? nowTime : undefined,
              attendanceConfirmed: nextChecked ? true : r.attendanceConfirmed,
            }
          : r
      )
    );

    if (nextChecked && !wasApproved) {
      const ownerKey = resolveEnrolledOwnerKey(req, activeAuthUsers);
      setActiveActivities((prev) =>
        prev.map((a) =>
          a.id === act.id
            ? { ...a, participantsCount: Math.min(a.capacity, a.participantsCount + 1) }
            : a
        )
      );
      if (ownerKey) {
        setActiveEnrolledByUser((prev) => {
          const list = prev[ownerKey] || [];
          return list.includes(act.id) ? prev : { ...prev, [ownerKey]: [...list, act.id] };
        });
      }
    }

    if (nextChecked) {
      const holderUser =
        activeAuthUsers.find(
          (u) =>
            (req.userId && u.id === req.userId) ||
            (req.email && u.email.toLowerCase() === req.email.trim().toLowerCase())
        ) || null;
      const checkedReq: EnrollmentRequest = {
        ...req,
        status: 'approved',
        checkedInToday: true,
      };
      const issued = issueParticipationCertificateSnapshot({
        activity: act,
        request: checkedReq,
        holderUser,
        authUsers: activeAuthUsers,
        members: activeMembers,
        existingSnapshots: activeCertificateSnapshots,
        language,
      });
      if (issued.ok && issued.certId && issued.snapshot) {
        lockCertificateSnapshot(issued.certId, issued.snapshot);
      }

      pushNotification({
        targetRole: 'member',
        targetEmail: req.email,
        category: 'registration_confirmed',
        title: {
          ar: `تم تسجيل حضورك يوم النشاط: "${req.activityTitle.ar}"`,
          en: `Day-of Check-In Recorded — "${req.activityTitle.en}"`,
        },
        message: {
          ar: `تم تسجيل حضورك بنجاح الساعة ${nowTime} في نشاط "${req.activityTitle.ar}".`,
          en: `Your day-of attendance was recorded at ${nowTime} for "${req.activityTitle.en}".`,
        },
        relatedActivityId: req.activityId,
        actionTab: 'certificates',
      });
    }
  };

  const handleSendParticipantMessage = (payload: {
    activityId: string;
    activityTitle: BilingualText;
    recipientEmail?: string;
    recipientName?: BilingualText;
    type: 'message' | 'reminder';
    subject: string;
    body: string;
    senderName: string;
  }) => {
    const act = activeActivities.find((a) => a.id === payload.activityId);
    if (!act || !canManageActivity(currentUser, act)) return;
    if (!assertAuthorized(currentUser, 'organizer:send_messages', activeRolePermissions).ok) return;

    const sentAt = new Date().toISOString().slice(0, 16).replace('T', ' • ').replace(/-/g, '/');
    const createdMsg: ParticipantMessage = {
      id: generateSecureId('msg'),
      activityId: payload.activityId,
      activityTitle: payload.activityTitle,
      recipientEmail: payload.recipientEmail,
      recipientName: payload.recipientName,
      type: payload.type,
      subject: payload.subject.trim(),
      body: payload.body.trim(),
      sentAt,
      senderName: currentUser?.fullName || payload.senderName,
    };
    setActiveParticipantMessages((prev) => [createdMsg, ...prev]);

    const category: NotificationCategory =
      payload.type === 'reminder' ? 'activity_invitation' : 'admin_message';

    pushNotification({
      targetRole: 'member',
      targetEmail: payload.recipientEmail,
      category,
      title: {
        ar:
          payload.type === 'reminder'
            ? `تذكير بموعد النشاط: ${payload.subject.trim()}`
            : `رسالة من منظم النشاط: ${payload.subject.trim()}`,
        en:
          payload.type === 'reminder'
            ? `Activity Reminder: ${payload.subject.trim()}`
            : `Organizer Message: ${payload.subject.trim()}`,
      },
      message: {
        ar: `${payload.body.trim()} (${payload.activityTitle.ar})`,
        en: `${payload.body.trim()} (${payload.activityTitle.en})`,
      },
      senderName: {
        ar: currentUser?.fullName || payload.senderName,
        en: currentUser?.fullName || payload.senderName,
      },
      relatedActivityId: payload.activityId,
      actionTab: 'activities',
    });
  };

  const handleRequestEditActivity = (
    activityId: string,
    proposedChanges: ActivityProposedChanges,
    reason?: string
  ) => {
    const act = activeActivities.find((a) => a.id === activityId);
    if (!act || !canManageActivity(currentUser, act)) return;

    const today = todayFormatted();
    const matched = activeMembers.find(
      (m) => m.email.toLowerCase() === (currentUser?.email || userEmail).trim().toLowerCase()
    );
    const supervisorNameAr = currentUser?.fullName || matched?.name.ar || userEmail || 'منظم نشاط';
    const supervisorNameEn = currentUser?.fullName || matched?.name.en || userEmail || 'Activity Organizer';

    const newReq: EnrollmentRequest = {
      id: generateSecureId('edit-req'),
      userId: currentUser?.id,
      requestType: 'edit_activity',
      applicantName: { ar: supervisorNameAr, en: supervisorNameEn },
      activityId,
      activityTitle: proposedChanges.title,
      date: today,
      status: 'pending',
      gender: matched?.gender || 'male',
      email: currentUser?.email || matched?.email || userEmail,
      phone: currentUser?.phone || matched?.phone,
      avatarDataUrl: currentUser?.avatarDataUrl || matched?.avatarDataUrl,
      proposedChanges,
      notes: reason?.trim()
        ? { ar: reason.trim(), en: reason.trim() }
        : {
            ar: 'طلب تعديل بيانات النشاط بانتظار موافقة مدير الموقع.',
            en: 'Activity edit request awaiting Site Manager approval.',
          },
    };
    setActiveRequests((prev) => [newReq, ...prev]);
  };

  const handleRequestDeleteActivity = (activity: ClubActivity, reason?: string) => {
    if (!canManageActivity(currentUser, activity)) return;

    const today = todayFormatted();
    const matched = activeMembers.find(
      (m) => m.email.toLowerCase() === (currentUser?.email || userEmail).trim().toLowerCase()
    );
    const supervisorNameAr = currentUser?.fullName || matched?.name.ar || userEmail || 'منظم نشاط';
    const supervisorNameEn = currentUser?.fullName || matched?.name.en || userEmail || 'Activity Organizer';

    const newReq: EnrollmentRequest = {
      id: generateSecureId('del-req'),
      userId: currentUser?.id,
      requestType: 'delete_activity',
      applicantName: { ar: supervisorNameAr, en: supervisorNameEn },
      activityId: activity.id,
      activityTitle: activity.title,
      date: today,
      status: 'pending',
      gender: matched?.gender || 'male',
      email: currentUser?.email || matched?.email || userEmail,
      phone: currentUser?.phone || matched?.phone,
      avatarDataUrl: currentUser?.avatarDataUrl || matched?.avatarDataUrl,
      notes: reason?.trim()
        ? { ar: reason.trim(), en: reason.trim() }
        : {
            ar: 'طلب حذف النشاط بانتظار موافقة مدير الموقع.',
            en: 'Activity deletion request awaiting Site Manager approval.',
          },
    };
    setActiveRequests((prev) => [newReq, ...prev]);
  };

  const handleDirectUpdateActivity = async (
    activityId: string,
    changes: ActivityProposedChanges
  ): Promise<{ ok: boolean; errorAr?: string; errorEn?: string }> => {
    const act = activeActivities.find((a) => a.id === activityId);
    if (!act || !canMutateActivityDirect(currentUser, act)) {
      return {
        ok: false,
        errorAr: 'ليست لديك صلاحية التعديل المباشر على هذا النشاط.',
        errorEn: 'You do not have permission to update this activity directly.',
      };
    }

    if (!isSandboxMode && isValidUuid(act.id)) {
      const dbResult = await updateActivityInSupabase(
        activityId,
        changes,
        act,
        currentUser
      );
      if (!dbResult.ok || !dbResult.activity) {
        return { ok: false, errorAr: dbResult.errorAr, errorEn: dbResult.errorEn };
      }
      setActiveActivities((prev) =>
        prev.map((a) => (a.id === activityId ? dbResult.activity! : a))
      );
      return { ok: true };
    }

    // General edits always preserve the original assigned supervisor/organizer.
    setActiveActivities((prev) =>
      prev.map((a) =>
        a.id === activityId
          ? {
              ...a,
              title: changes.title,
              category: changes.category,
              description: changes.description,
              schedule: changes.schedule,
              scheduleDays: changes.scheduleDays,
              scheduleTime: changes.scheduleTime,
              isRecurring: changes.isRecurring,
              detailedSchedule: changes.detailedSchedule,
              startDate: changes.startDate,
              endDate: changes.endDate,
              dateRange: changes.dateRange,
              minAge: changes.minAge,
              maxAge: changes.maxAge,
              ageGroup: changes.ageGroup,
              location: changes.location,
              capacity: Math.max(a.participantsCount, changes.capacity),
              image: changes.image,
              conditions: changes.conditions,
              registrationDeadline: changes.registrationDeadline,
              detailedProgram: changes.detailedProgram,
              programSections: changes.programSections,
              additionalDetails: changes.additionalDetails,
            }
          : a
      )
    );
    return { ok: true };
  };

  const handleDirectDeleteActivity = async (
    activityId: string
  ): Promise<{ ok: boolean; errorAr?: string; errorEn?: string }> => {
    const act = activeActivities.find((a) => a.id === activityId);
    if (!act || !canMutateActivityDirect(currentUser, act)) {
      return {
        ok: false,
        errorAr: 'ليست لديك صلاحية حذف هذا النشاط مباشرة.',
        errorEn: 'You do not have permission to delete this activity directly.',
      };
    }

    if (!isSandboxMode && isValidUuid(act.id)) {
      const dbResult = await deleteActivityInSupabase(activityId);
      if (!dbResult.ok) {
        return { ok: false, errorAr: dbResult.errorAr, errorEn: dbResult.errorEn };
      }
    }

    setActiveActivities((prev) => prev.filter((a) => a.id !== activityId));
    setActiveEnrolledByUser((prev) => {
      const next: Record<string, string[]> = {};
      Object.entries(prev).forEach(([k, ids]) => {
        next[k] = ids.filter((aid) => aid !== activityId);
      });
      return next;
    });
    return { ok: true };
  };

  const handlePublishNews = (draft: Omit<NewsArticle, 'id'>) => {
    if (!assertAuthorized(currentUser, 'admin:edit_site_content', activeRolePermissions).ok) return;
    const created: NewsArticle = {
      ...draft,
      id: generateSecureId('news'),
    };
    setActiveNews((prev) => [created, ...prev]);
    setSelectedNewsId(created.id);

    pushNotification({
      targetRole: 'all',
      category: 'club_announcement',
      title: {
        ar: `إعلان جديد من النادي: ${created.title.ar}`,
        en: `New Club Announcement: ${created.title.en}`,
      },
      message: created.summary,
      senderName: created.author,
      actionTab: 'news',
    });
  };

  const handleUpdateNews = (newsId: string, updates: Partial<NewsArticle>) => {
    if (!assertAuthorized(currentUser, 'admin:edit_site_content', activeRolePermissions).ok) return;
    setActiveNews((prev) => prev.map((n) => (n.id === newsId ? { ...n, ...updates } : n)));
  };

  const handleDeleteNews = (newsId: string) => {
    if (!assertAuthorized(currentUser, 'admin:edit_site_content', activeRolePermissions).ok) return;
    setActiveNews((prev) => prev.filter((n) => n.id !== newsId));
  };

  const handleAddMember = async (
    draft: Omit<ClubMemberRecord, 'id' | 'joinedDate' | 'status'> & { initialPassword?: string }
  ) => {
    if (!assertAuthorized(currentUser, 'admin:manage_members_and_roles', activeRolePermissions).ok) {
      return;
    }
    const cleanEmail = draft.email.trim().toLowerCase();
    if (!cleanEmail) return;
    if (activeMembers.some((m) => m.email.toLowerCase() === cleanEmail)) return;

    const today = todayFormatted();
    const { initialPassword, ...memberDraft } = draft;
    const membershipNum =
      memberDraft.membershipNumber || String(260100 + activeMembers.length + 1);
    const createdMember: ClubMemberRecord = {
      ...memberDraft,
      email: cleanEmail,
      id: generateSecureId('mem'),
      membershipNumber: membershipNum,
      joinedDate: today,
      status: 'active',
    };
    setActiveMembers((prev) => [createdMember, ...prev]);

    const existingAuth = activeAuthUsers.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!existingAuth && isSandboxMode) {
      const newAuthUser: AuthUser = {
        id: generateSecureId('usr'),
        email: cleanEmail,
        fullName: memberDraft.name.ar || memberDraft.name.en,
        phone: memberDraft.phone,
        passwordHash: '',
        passwordSalt: '',
        authStatus: 'active',
        role: toCanonicalRole(memberDraft.role) || 'member',
        membershipStatus: 'approved',
        membershipNumber: membershipNum,
        createdAt: today,
        updatedAt: today,
        isMock: true,
      };
      setActiveAuthUsers((prev) => [newAuthUser, ...prev]);
    }
    void initialPassword;
  };

  const handleUpdateMember = (
    memberId: string,
    updates: Partial<Pick<ClubMemberRecord, 'role' | 'status' | 'committee' | 'phone' | 'name'>>
  ) => {
    if (!assertAuthorized(currentUser, 'admin:manage_members_and_roles', activeRolePermissions).ok) {
      return;
    }
    const target = activeMembers.find((m) => m.id === memberId);
    if (!target) return;

    const isSelf =
      currentUser && target.email.toLowerCase() === currentUser.email.toLowerCase();
    const activeAdmins = activeMembers.filter(
      (m) => m.role === 'admin' && m.status === 'active'
    );
    const wouldLoseAdmin =
      target.role === 'admin' &&
      ((updates.role && updates.role !== 'admin') || updates.status === 'inactive');
    if (wouldLoseAdmin && (isSelf || activeAdmins.length <= 1)) {
      return;
    }

    if (!isSandboxMode && (updates.role !== undefined || updates.status !== undefined)) {
      return;
    }

    setActiveMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, ...updates } : m))
    );

    if (isSandboxMode && (updates.role || updates.status)) {
      const targetEmailLower = target.email.toLowerCase();
      setActiveAuthUsers((prev) =>
        prev.map((u) =>
          u.email.toLowerCase() === targetEmailLower
            ? {
                ...u,
                role: updates.role ? toCanonicalRole(updates.role) : u.role,
                authStatus:
                  updates.status === 'inactive'
                    ? 'suspended'
                    : updates.status === 'active'
                      ? 'active'
                      : u.authStatus,
                updatedAt: todayFormatted(),
              }
            : u
        )
      );
    }

    if (isSandboxMode && updates.role && updates.role !== target.role) {
      pushNotification({
        targetRole: updates.role === 'supervisor' ? 'supervisor' : 'member',
        targetEmail: target.email,
        category: updates.role === 'supervisor' ? 'organizer_approval' : 'admin_message',
        title: {
          ar:
            updates.role === 'supervisor'
              ? 'تمت ترقيتك إلى منظم نشاط في نادي إرث'
              : updates.role === 'admin'
                ? 'تم منحك صلاحية مدير الموقع'
                : 'تحديث صلاحية حسابك في نادي إرث',
          en:
            updates.role === 'supervisor'
              ? 'Your Account Role Updated to Activity Organizer'
              : updates.role === 'admin'
                ? 'Granted Site Manager Access'
                : 'Account Role Updated',
        },
        message: {
          ar: 'قامت إدارة الموقع بتحديث دور حسابك وصلاحياتك داخل المنصة.',
          en: 'Site administration updated your account role and portal permissions.',
        },
        actionTab: 'overview',
      });
    }
  };

  const handleDeleteMember = (memberId: string) => {
    if (!assertAuthorized(currentUser, 'admin:manage_members_and_roles', activeRolePermissions).ok) {
      return;
    }
    if (!isSandboxMode) {
      return;
    }
    const target = activeMembers.find((m) => m.id === memberId);
    if (!target) return;

    const isSelf =
      currentUser && target.email.toLowerCase() === currentUser.email.toLowerCase();
    const activeAdmins = activeMembers.filter(
      (m) => m.role === 'admin' && m.status === 'active'
    );
    if (isSelf || (target.role === 'admin' && activeAdmins.length <= 1)) {
      return;
    }

    const targetEmailLower = target.email.toLowerCase();
    setActiveMembers((prev) => prev.filter((m) => m.id !== memberId));
    setActiveAuthUsers((prev) =>
      prev.map((u) =>
        u.email.toLowerCase() === targetEmailLower
          ? { ...u, authStatus: 'suspended', role: null, updatedAt: todayFormatted() }
          : u
      )
    );
  };

  const handleSubmitActivityReport = (
    reportDraft: Omit<ActivityReport, 'id' | 'reportDate'>
  ) => {
    const act = activeActivities.find((a) => a.id === reportDraft.activityId);
    if (!act || !canManageActivity(currentUser, act)) return;
    if (!assertAuthorized(currentUser, 'organizer:submit_reports', activeRolePermissions).ok) return;

    const today = todayFormatted();
    const created: ActivityReport = {
      ...reportDraft,
      organizerName: currentUser?.fullName || reportDraft.organizerName,
      organizerEmail: currentUser?.email || reportDraft.organizerEmail,
      id: generateSecureId('rep'),
      reportDate: today,
    };
    setActiveActivityReports((prev) => [created, ...prev]);
    pushNotification({
      targetRole: 'supervisor',
      targetEmail: created.organizerEmail,
      category: 'proposal_approved',
      title: {
        ar: `تم حفظ واعتماد التقرير الختامي لنشاط "${created.activityTitle.ar}"`,
        en: `Activity Report Saved — "${created.activityTitle.en}"`,
      },
      message: {
        ar: `سُجّل الحضور الفعلي (${created.actualAttendanceCount} مشارك) وإرفاق ${created.photos.length} صور في تقرير النشاط.`,
        en: `Recorded ${created.actualAttendanceCount} actual attendees with ${created.photos.length} attached photos.`,
      },
      relatedActivityId: created.activityId,
      actionTab: 'reports',
    });
  };

  const handleSetCertificateAccreditation = (
    certId: string,
    verified: boolean,
    meta?: {
      targetEmail?: string;
      targetRole?: AccountRole;
      activityTitle?: BilingualText;
      snapshot?: CertificateSnapshot;
    }
  ) => {
    if (!assertAuthorized(currentUser, 'admin:accredit_certificates', activeRolePermissions).ok) {
      return;
    }
    setActiveCertificateApprovals((prev) => ({ ...prev, [certId]: verified }));
    setActiveCustomCertificates((prev) =>
      prev.map((c) => (c.id === certId ? { ...c, verified } : c))
    );
    if (verified && meta?.snapshot) {
      lockCertificateSnapshot(certId, { ...meta.snapshot, verified: true });
    }
    if (verified && meta?.activityTitle) {
      pushNotification({
        targetRole: meta.targetRole === 'supervisor' ? 'supervisor' : 'member',
        targetEmail: meta.targetEmail,
        category: 'registration_confirmed',
        title: {
          ar: `تم اعتماد وإصدار شهادتك لنشاط "${meta.activityTitle.ar}"`,
          en: `Certificate Accredited — "${meta.activityTitle.en}"`,
        },
        message: {
          ar: 'اعتمد مدير الموقع شهادتك الرسمية ويمكنك الآن معاينتها وتحميلها أو طباعتها من قسم الشهادات.',
          en: 'The Site Manager accredited your official certificate. Preview, print, or download it from Certificates.',
        },
        actionTab: 'certificates',
      });
    }
  };

  const handleIssueCustomCertificate = (
    draft: Omit<CustomCertificateRecord, 'id' | 'certificateNumber' | 'issuedDate'>
  ) => {
    if (!assertAuthorized(currentUser, 'admin:accredit_certificates', activeRolePermissions).ok) {
      return;
    }
    const today = todayFormatted();
    const isOrg = draft.kind === 'organization';
    const created: CustomCertificateRecord = {
      ...draft,
      directorName: draft.directorName?.trim() || DEFAULT_CLUB_DIRECTOR_NAME,
      supervisorName: isOrg ? undefined : draft.supervisorName?.trim(),
      snapshotLocked: true,
      id: generateSecureId('cert-custom'),
      certificateNumber: `ERTH-ACC-${String(3100 + activeCustomCertificates.length + 1)}`,
      issuedDate: today,
    };
    setActiveCustomCertificates((prev) => [created, ...prev]);
    if (created.verified) {
      pushNotification({
        targetRole: created.role === 'supervisor' ? 'supervisor' : 'member',
        targetEmail: created.holderEmail,
        category: 'registration_confirmed',
        title: {
          ar: `إصدار شهادة معتمدة جديدة: ${created.activityTitle.ar}`,
          en: `New Accredited Certificate Issued: ${created.activityTitle.en}`,
        },
        message: {
          ar: `أصدرت إدارة النادي شهادة ${
            created.kind === 'organization' ? 'تقدير لمنظم النشاط' : 'مشاركة وتقدير'
          } باسم ${created.holderName}.`,
          en: `Club administration issued a certificate for ${created.holderName}.`,
        },
        actionTab: 'certificates',
      });
    }
  };

  const handleSendAdminNotification = (payload: {
    targetRole: 'member' | 'supervisor' | 'all';
    targetEmail?: string;
    category: NotificationCategory;
    title: BilingualText;
    message: BilingualText;
  }) => {
    if (!assertAuthorized(currentUser, 'admin:manage_members_and_roles', activeRolePermissions).ok) {
      return;
    }
    pushNotification({
      targetRole: payload.targetRole,
      targetEmail: payload.targetEmail?.trim() || undefined,
      category: payload.category,
      title: payload.title,
      message: payload.message,
      senderName: { ar: 'مدير الموقع — نادي إرث', en: 'Site Manager — Erth Club' },
    });
  };

  const handleUpdateSiteContent = (next: SiteContentConfig) => {
    if (!assertAuthorized(currentUser, 'admin:edit_site_content', activeRolePermissions).ok) return;
    setActiveSiteContent(normalizeSiteContentConfig(next));
  };

  const handleSaveSiteDraft = (nextDraft: SiteContentConfig) => {
    const res = saveSiteInterfaceDraft({
      actingUser: currentUser,
      rolePermissions: activeRolePermissions,
      state: {
        published: activeSiteContent,
        draft: activeSiteContentDraft,
        history: activeSiteContentHistory,
      },
      nextDraft,
    });
    if (!res.ok) return { ok: false, errorAr: res.errorAr, errorEn: res.errorEn };
    setActiveSiteContentDraft(res.nextState.draft);
    return { ok: true };
  };

  const handlePublishSiteContent = (configToPublish: SiteContentConfig, note?: string) => {
    const res = publishSiteInterfaceConfig({
      actingUser: currentUser,
      rolePermissions: activeRolePermissions,
      state: {
        published: activeSiteContent,
        draft: activeSiteContentDraft,
        history: activeSiteContentHistory,
      },
      configToPublish,
      note,
    });
    if (!res.ok) return { ok: false, errorAr: res.errorAr, errorEn: res.errorEn };
    setActiveSiteContent(res.nextState.published);
    setActiveSiteContentDraft(res.nextState.draft);
    setActiveSiteContentHistory(res.nextState.history);
    return { ok: true };
  };

  const handleDiscardSiteDraft = () => {
    const res = discardSiteInterfaceDraft({
      actingUser: currentUser,
      rolePermissions: activeRolePermissions,
      state: {
        published: activeSiteContent,
        draft: activeSiteContentDraft,
        history: activeSiteContentHistory,
      },
    });
    if (!res.ok) return { ok: false, errorAr: res.errorAr, errorEn: res.errorEn };
    setActiveSiteContentDraft(null);
    return { ok: true };
  };

  const handleRestoreSiteRevision = (revisionId: string, publishImmediately?: boolean) => {
    const res = restoreSiteInterfaceRevision({
      actingUser: currentUser,
      rolePermissions: activeRolePermissions,
      state: {
        published: activeSiteContent,
        draft: activeSiteContentDraft,
        history: activeSiteContentHistory,
      },
      revisionId,
      publishImmediately,
    });
    if (!res.ok) return { ok: false, errorAr: res.errorAr, errorEn: res.errorEn };
    setActiveSiteContent(res.nextState.published);
    setActiveSiteContentDraft(res.nextState.draft);
    setActiveSiteContentHistory(res.nextState.history);
    return { ok: true };
  };

  const handleResetSiteContent = () => {
    const res = publishSiteInterfaceConfig({
      actingUser: currentUser,
      rolePermissions: activeRolePermissions,
      state: {
        published: activeSiteContent,
        draft: activeSiteContentDraft,
        history: activeSiteContentHistory,
      },
      configToPublish: DEFAULT_SITE_CONTENT,
      note: 'استعادة الإعدادات الافتراضية',
    });
    if (!res.ok) return { ok: false, errorAr: res.errorAr, errorEn: res.errorEn };
    setActiveSiteContent(res.nextState.published);
    setActiveSiteContentDraft(res.nextState.draft);
    setActiveSiteContentHistory(res.nextState.history);
    return { ok: true };
  };

  const handleUpdateRolePermissions = (next: RolePermissionsMatrix) => {
    if (!assertAuthorized(currentUser, 'admin:manage_members_and_roles', activeRolePermissions).ok) {
      return;
    }
    setActiveRolePermissions(next);
  };

  const handleUpdateCurrentProfile = async (updates: {
    fullName?: string;
    phone?: string;
    email?: string;
    avatarDataUrl?: string | null;
  }): Promise<{ ok: boolean; errorAr?: string; errorEn?: string }> => {
    if (!currentUser) {
      return {
        ok: false,
        errorAr: 'يجب تسجيل الدخول أولاً.',
        errorEn: 'Please sign in first.',
      };
    }

    if (isSandboxMode) {
      const oldEmailLower = currentUser.email.trim().toLowerCase();
      const res = updateScopedProfileRecords({
        actingUser: currentUser,
        targetUserIdOrEmail: currentUser.id,
        updates,
        authUsers: activeAuthUsers,
        members: activeMembers,
      });
      if (!res.ok || !res.updatedUser || !res.nextAuthUsers) {
        return { ok: false, errorAr: res.errorAr, errorEn: res.errorEn };
      }
      setCurrentUser(res.updatedUser);
      setActiveAuthUsers(res.nextAuthUsers);
      if (res.nextMembers) {
        setActiveMembers(res.nextMembers);
      }
      if (res.updatedUser.email && res.updatedUser.email !== oldEmailLower) {
        setUserEmail(res.updatedUser.email);
      }
      return { ok: true };
    }

    const res = await updateProfileSupabase(currentUser.id, {
      fullName: updates.fullName,
      phone: updates.phone,
      avatarUrl: updates.avatarDataUrl,
    });
    if (!res.ok || !res.profile) {
      return { ok: false, errorAr: res.errorAr, errorEn: res.errorEn };
    }

    const updatedProfile = res.profile;
    setCurrentUser(updatedProfile);

    const emailLower = updatedProfile.email.trim().toLowerCase();
    const today = todayFormatted();
    setMembers((prev) => {
      const idx = prev.findIndex((m) => m.email.toLowerCase() === emailLower);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          name: {
            ar: updatedProfile.fullName || copy[idx].name.ar,
            en: updatedProfile.fullName || copy[idx].name.en,
          },
          phone: updatedProfile.phone,
          avatarDataUrl: updatedProfile.avatarDataUrl,
        };
        return copy;
      }
      const fallbackName = updatedProfile.fullName || emailLower.split('@')[0] || 'عضو نادي إرث';
      const created: ClubMemberRecord = {
        id: generateSecureId('mem'),
        membershipNumber: updatedProfile.membershipNumber || String(260100 + prev.length + 1),
        name: { ar: fallbackName, en: fallbackName },
        email: updatedProfile.email,
        role: toUiRole(updatedProfile.role),
        committee: { ar: 'اللجنة الثقافية', en: 'Cultural Committee' },
        joinedDate: today,
        status: 'active',
        gender: 'male',
        phone: updatedProfile.phone,
        avatarDataUrl: updatedProfile.avatarDataUrl,
      };
      return [created, ...prev];
    });

    return { ok: true };
  };

  const handleSubmitOrganizeRequest = (proposal: {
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
  }) => {
    const today = todayFormatted();
    const effectiveUserEmail = (currentUser?.email || userEmail).trim();
    const matched = activeMembers.find(
      (m) => m.email.toLowerCase() === effectiveUserEmail.toLowerCase()
    );
    const applicantNameAr =
      currentUser?.fullName || matched?.name.ar || effectiveUserEmail || 'عضو نادي إرث';
    const applicantNameEn =
      currentUser?.fullName || matched?.name.en || effectiveUserEmail || 'Erth Club Member';
    const isBecomeOrganizer = proposal.requestKind === 'become_organizer';
    const catMeta = ACTIVITY_CATEGORIES.find((c) => c.id === proposal.category);

    const resolvedTitleAr = isBecomeOrganizer
      ? proposal.title.trim() || `طلب اعتماد كمنظم نشاط — ${catMeta?.name.ar || 'عام'}`
      : proposal.title.trim();
    const resolvedTitleEn = isBecomeOrganizer
      ? proposal.title.trim() || `Activity Organizer Accreditation — ${catMeta?.name.en || 'General'}`
      : proposal.title.trim();

    const newReq: EnrollmentRequest = {
      id: generateSecureId(isBecomeOrganizer ? 'beorg-req' : 'org-req'),
      userId: currentUser?.id,
      requestType: isBecomeOrganizer ? 'become_organizer' : 'organize',
      applicantName: { ar: applicantNameAr, en: applicantNameEn },
      activityId: generateSecureId('proposed'),
      activityTitle: { ar: resolvedTitleAr, en: resolvedTitleEn },
      date: today,
      status: 'pending',
      gender: matched?.gender || 'male',
      phone: currentUser?.phone || matched?.phone,
      email: effectiveUserEmail || matched?.email,
      avatarDataUrl: currentUser?.avatarDataUrl || matched?.avatarDataUrl,
      proposedCategory: proposal.category,
      proposedSchedule: proposal.schedule.trim(),
      proposedLocation: proposal.location.trim(),
      proposedCapacity: proposal.capacity,
      proposedTargetAudience: proposal.targetAudience?.trim(),
      organizerExperience: proposal.experience?.trim(),
      organizerMotivation: proposal.motivation?.trim(),
      organizerSkills: proposal.skills?.trim(),
      organizerAvailability: proposal.availability?.trim(),
      notes: (proposal.motivation || proposal.description).trim()
        ? {
            ar: (proposal.motivation || proposal.description).trim(),
            en: (proposal.motivation || proposal.description).trim(),
          }
        : undefined,
    };
    setActiveRequests((prev) => [newReq, ...prev]);
  };

  const handleWithdrawRequest = (requestId: string) => {
    const target = activeRequests.find((r) => r.id === requestId);
    if (!target || target.status !== 'pending') return;
    const isOwner =
      (currentUser?.id && target.userId === currentUser.id) ||
      (target.email &&
        target.email.toLowerCase() === (currentUser?.email || userEmail).trim().toLowerCase());
    const isAdmin = currentUser?.role === 'admin';
    if (!isOwner && !isAdmin) return;
    setActiveRequests((prev) => prev.filter((r) => r.id !== requestId));
  };

  const handleSubmitContact = (
    submission: Omit<ContactSubmission, 'id' | 'submittedAt'>
  ) => {
    const entry: ContactSubmission = {
      ...submission,
      id: `contact-${Date.now()}`,
      submittedAt: new Date().toISOString(),
    };
    setContactSubmissions((prev) => [entry, ...prev]);
  };

  const handleIntroComplete = () => {
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage quota issues
    }
    setShowIntro(false);
  };

  useEffect(() => {
    return () => {
      revealTimersRef.current.forEach((id) => window.clearTimeout(id));
      revealTimersRef.current = [];
    };
  }, []);

  const handleSignOutAll = () => {
    const wasSandbox = dataModeRef.current === 'dev_mock_sandbox';
    sessionVerifiedRef.current = false;
    setIsAuthenticated(false);
    setCurrentUser(null);
    setUserEmail('');
    setActiveRole('member');
    setDataMode('local_store');
    setSandboxPersonaId('');
    setAccountRevealPhase('idle');
    setMembershipApplications([]);
    setAuthUsers([]);
    setLoginInitialViewMode('signin');
    setLoginInitialRecoveryStep('email');
    clearAuthArtifactsFromStorage();
    if (!wasSandbox) {
      void signOutWithSupabase();
    }
  };

  const handleSubmitMembershipApplication = async (applicant: {
    fullName: string;
    email: string;
    password: string;
    phone: string;
    age: string;
    committee: BilingualText;
    bio?: string;
  }) => {
    const res = await signUpWithSupabase({
      fullName: applicant.fullName,
      email: applicant.email,
      password: applicant.password,
      phone: applicant.phone,
      age: applicant.age,
      committee: applicant.committee,
      bio: applicant.bio,
    });
    if (!res.ok) {
      return {
        ok: false,
        errorAr: res.errorAr,
        errorEn: res.errorEn,
      };
    }

    if (res.user) {
      sessionVerifiedRef.current = true;
      setDataMode('local_store');
      setSandboxPersonaId('');
      setCurrentUser(res.user);
      setActiveRole(toUiRole(res.user.role));
      setUserEmail(res.user.email);
      setIsAuthenticated(true);
      const apps = await fetchMembershipApplications(res.user.role, res.user.id);
      setMembershipApplications(apps);
    }

    return { ok: true, needsEmailConfirmation: res.needsEmailConfirmation };
  };

  const handleReapplyMembership = async (details: {
    fullName: string;
    phone: string;
    age: string;
    committee: BilingualText;
    bio?: string;
  }) => {
    if (!currentUser) {
      return { ok: false, errorAr: 'يجب تسجيل الدخول أولاً.', errorEn: 'Sign in required.' };
    }

    if (dataMode === 'dev_mock_sandbox' && IS_SANDBOX_ENABLED) {
      const res = reapplyForMembership(
        currentUser,
        details,
        sandboxAuthUsers,
        sandboxApplications
      );
      if (!res.ok || !res.user || !res.nextUsers || !res.nextApps) {
        return { ok: false, errorAr: res.errorAr, errorEn: res.errorEn };
      }
      setSandboxAuthUsers(res.nextUsers);
      setSandboxApplications(res.nextApps);
      setCurrentUser(res.user);
      return { ok: true };
    }

    const res = await reapplyForMembershipSupabase(details);
    if (!res.ok) {
      return { ok: false, errorAr: res.errorAr, errorEn: res.errorEn };
    }

    const refreshedProfile = await fetchProfileById(currentUser.id);
    if (refreshedProfile) {
      setCurrentUser(refreshedProfile);
      setActiveRole(toUiRole(refreshedProfile.role));
    }
    const refreshedApps = await fetchMembershipApplications(
      refreshedProfile?.role ?? currentUser.role,
      currentUser.id
    );
    setMembershipApplications(refreshedApps);
    return { ok: true };
  };

  const handleApproveMembershipApplication = async (appId: string) => {
    const isSandbox = dataMode === 'dev_mock_sandbox' && IS_SANDBOX_ENABLED;
    if (isSandbox) {
      const res = approveApplicationByAdmin(
        appId,
        currentUser,
        sandboxApplications,
        sandboxAuthUsers,
        sandboxMembers
      );
      if (!res.ok || !res.nextApplications || !res.nextUsers || !res.createdOrUpdatedMember) {
        return { ok: false, errorAr: res.errorAr, errorEn: res.errorEn };
      }
      const activatedMember = res.createdOrUpdatedMember;
      setSandboxApplications(res.nextApplications);
      setSandboxAuthUsers(res.nextUsers);
      setSandboxMembers((prev) => {
        const exists = prev.some(
          (m) => m.email.toLowerCase() === activatedMember.email.toLowerCase()
        );
        return exists
          ? prev.map((m) =>
              m.email.toLowerCase() === activatedMember.email.toLowerCase()
                ? activatedMember
                : m
            )
          : [activatedMember, ...prev];
      });
      return { ok: true };
    }

    const res = await reviewMembershipApplicationSupabase(appId, true);
    if (!res.ok) {
      return { ok: false, errorAr: res.errorAr, errorEn: res.errorEn };
    }

    if (currentUser) {
      const refreshedApps = await fetchMembershipApplications(currentUser.role, currentUser.id);
      setMembershipApplications(refreshedApps);
    }
    return { ok: true };
  };

  const handleRejectMembershipApplication = async (appId: string, reason: string) => {
    const isSandbox = dataMode === 'dev_mock_sandbox' && IS_SANDBOX_ENABLED;
    if (isSandbox) {
      const res = rejectApplicationByAdmin(
        appId,
        reason,
        currentUser,
        sandboxApplications,
        sandboxAuthUsers
      );
      if (!res.ok || !res.nextApplications || !res.nextUsers) {
        return { ok: false, errorAr: res.errorAr, errorEn: res.errorEn };
      }
      setSandboxApplications(res.nextApplications);
      setSandboxAuthUsers(res.nextUsers);
      return { ok: true };
    }

    const res = await reviewMembershipApplicationSupabase(appId, false, reason);
    if (!res.ok) {
      return { ok: false, errorAr: res.errorAr, errorEn: res.errorEn };
    }

    if (currentUser) {
      const refreshedApps = await fetchMembershipApplications(currentUser.role, currentUser.id);
      setMembershipApplications(refreshedApps);
    }
    return { ok: true };
  };

  const handleToggleAuthAccountStatus = (
    email: string,
    nextStatus: AuthAccountStatus
  ) => {
    if (dataMode !== 'dev_mock_sandbox' || !IS_SANDBOX_ENABLED) {
      return;
    }
    const res = updateAuthAccountStatus(
      email,
      nextStatus,
      currentUser,
      sandboxAuthUsers
    );
    if (!res.ok || !res.nextUsers) return;
    setSandboxAuthUsers(res.nextUsers);
  };

  const handleRequestPasswordRecovery = async (
    email: string
  ): Promise<PasswordRecoveryResult> => {
    return requestPasswordRecoverySupabase(email);
  };

  const handleUpdateRecoveredPassword = async (
    newPassword: string
  ): Promise<{ ok: boolean; errorAr?: string; errorEn?: string }> => {
    const res = await updatePasswordSupabase(newPassword);
    if (!res.ok) return res;
    setLoginInitialViewMode('signin');
    setLoginInitialRecoveryStep('email');
    return { ok: true };
  };

  const handleCompletePasswordRecovery = async (
    _email: string,
    _code: string,
    newPassword: string
  ) => {
    return handleUpdateRecoveredPassword(newPassword);
  };

  const handleEnterSandboxPersona = (personaId: string): AuthAttemptResult => {
    if (!IS_SANDBOX_ENABLED) {
      return {
        ok: false,
        errorAr: 'وضع التجربة معطّل في نسخة الإنتاج.',
        errorEn: 'Sandbox mode is disabled in production.',
      };
    }

    const matchedUser =
      sandboxAuthUsers.find((u) => {
        const persona = SANDBOX_PERSONAS.find((p) => p.id === personaId);
        return persona && u.id === persona.user.id;
      }) ||
      SANDBOX_PERSONAS.find((p) => p.id === personaId)?.user ||
      SANDBOX_PERSONAS[0].user;

    const uiRole = toUiRole(matchedUser.role);
    sessionVerifiedRef.current = true;
    setDataMode('dev_mock_sandbox');
    setSandboxPersonaId(personaId);
    setCurrentUser(matchedUser);
    setActiveRole(uiRole);
    setUserEmail(matchedUser.email);
    setIsAuthenticated(true);

    return {
      ok: true,
      role: uiRole,
      rbacRole: matchedUser.role,
      user: matchedUser,
      membershipStatus: matchedUser.membershipStatus,
      isSandbox: true,
      targetPage: 'account',
    };
  };

  const handleAuthenticate = async (
    _requestedRole: AccountRole,
    email?: string,
    password?: string
  ): Promise<AuthAttemptResult> => {
    const res = await signInWithSupabase(email || '', password || '');

    if (!res.ok || !res.user) {
      return res;
    }

    const uiRole = res.role || toUiRole(res.user.role);
    sessionVerifiedRef.current = true;
    setDataMode('local_store');
    setSandboxPersonaId('');
    setCurrentUser(res.user);
    setActiveRole(uiRole);
    setUserEmail(res.user.email);
    setIsAuthenticated(true);

    const apps = await fetchMembershipApplications(res.user.role, res.user.id);
    setMembershipApplications(apps);

    return res;
  };

  const handleChangePassword = async (
    _currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; errorAr?: string; errorEn?: string }> => {
    if (isSandboxMode) {
      return {
        ok: false,
        errorAr: 'تغيير كلمة المرور غير متاح لحسابات وضع التجربة المعزول.',
        errorEn: 'Password updates are disabled in isolated sandbox test mode.',
      };
    }
    return updatePasswordSupabase(newPassword);
  };

  const handlePortalRevealTo = (targetPage: PageId) => {
    if (!sessionVerifiedRef.current) return;

    revealTimersRef.current.forEach((id) => window.clearTimeout(id));
    revealTimersRef.current = [];

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || targetPage !== 'account') {
      setAccountRevealPhase('idle');
      setCurrentPage(targetPage);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    setAccountRevealPhase('entering');
    setCurrentPage(targetPage);
    window.scrollTo({ top: 0, behavior: 'auto' });

    const raf1 = window.requestAnimationFrame(() => {
      const raf2 = window.requestAnimationFrame(() => {
        setAccountRevealPhase('ready');
      });
      revealTimersRef.current.push(raf2 as unknown as number);
    });
    revealTimersRef.current.push(raf1 as unknown as number);

    const settleTimer = window.setTimeout(() => {
      setAccountRevealPhase('idle');
    }, 520);
    revealTimersRef.current.push(settleTimer);
  };

  const publishedActivities = activeActivities.filter(
    (a) => !a.publicationStatus || a.publicationStatus === 'published'
  );

  return (
    <MotionConfig reducedMotion="user">
      <SiteBrandingProvider branding={activeSiteContent.branding}>
      <div className="relative min-h-screen flex flex-col bg-[#f4f8fc] bg-gradient-to-b from-[#f4f8fc] via-[#eaf2fa] to-[#e2ecf7] text-[#08203a] dark:bg-[#03172e] dark:bg-gradient-to-br dark:from-[#021327] dark:via-[#041e3c] dark:to-[#021226] dark:text-slate-100 transition-colors overflow-x-clip">
        {showIntro && currentPage === 'home' && (
          <CinematicIntro language={language} onComplete={handleIntroComplete} />
        )}
      {/* Atmospheric ocean blue, sky & sunset orange light blooms behind frosted glass panels */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-44 right-[4%] w-[680px] h-[680px] rounded-full bg-sky-400/20 dark:bg-sky-500/18 blur-[155px]" />
        <div className="absolute top-[22%] left-[5%] w-[580px] h-[580px] rounded-full bg-blue-500/16 dark:bg-blue-600/18 blur-[160px]" />
        <div className="absolute top-[42%] -left-24 w-[460px] h-[460px] rounded-full bg-orange-400/14 dark:bg-orange-500/10 blur-[150px]" />
        <div className="absolute -bottom-40 right-[14%] w-[620px] h-[620px] rounded-full bg-sky-600/14 dark:bg-sky-400/14 blur-[155px]" />
        {/* Subtle luminous grid echoing the frosted glass backdrop */}
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.04] dark:opacity-[0.06]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="erth-glass-grid" width="64" height="64" patternUnits="userSpaceOnUse">
              <path d="M 64 0 L 0 0 0 64" fill="none" stroke="currentColor" strokeWidth="0.7" />
              <circle cx="0" cy="0" r="1.4" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#erth-glass-grid)" className="text-sky-900 dark:text-sky-200" />
        </svg>
      </div>

      <Header
        currentPage={currentPage}
        onNavigate={navigateTo}
        language={language}
        onToggleLanguage={() => setLanguage((prev) => (prev === 'ar' ? 'en' : 'ar'))}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        activeRole={activeRole}
        onSelectRole={handleSelectRoleGuarded}
        isAuthenticated={isAuthenticated}
        membershipStatus={currentUser?.membershipStatus || 'none'}
        isSandboxMode={isSandboxMode}
        loginModalOpenExternal={loginModalOpen}
        onLoginModalOpenChange={(open) => {
          setLoginModalOpen(open);
          if (!open) {
            setLoginInitialViewMode('signin');
            setLoginInitialRecoveryStep('email');
          }
        }}
        onSignIn={handleAuthenticate}
        onRequestPasswordRecovery={handleRequestPasswordRecovery}
        onCompletePasswordRecovery={handleCompletePasswordRecovery}
        onUpdateRecoveredPassword={handleUpdateRecoveredPassword}
        loginInitialViewMode={loginInitialViewMode}
        loginInitialRecoveryStep={loginInitialRecoveryStep}
        onEnterSandboxPersona={IS_SANDBOX_ENABLED ? handleEnterSandboxPersona : undefined}
        onPortalRevealTo={handlePortalRevealTo}
        onSignOut={handleSignOutAll}
        siteContent={activeSiteContent}
      />

      <main className="relative z-10 flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={accountRevealPhase !== 'idle' ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: ERTH_EASE }}
          >
            <Suspense fallback={<PageLoadingFallback language={language} />}>
            {currentPage === 'home' && (
              <HomePage
                language={language}
                news={activeNews}
                events={CLUB_EVENTS}
                siteContent={activeSiteContent}
                onNavigate={navigateTo}
                onSelectCategory={handleSelectCategoryFromHome}
                onOpenNewsArticle={handleOpenNewsArticle}
                onRegisterEvent={handleRegisterEvent}
              />
            )}

            {currentPage === 'about' && (
              <AboutPage
                language={language}
                members={activeMembers}
                activitiesCount={publishedActivities.length}
                siteContent={activeSiteContent}
                onNavigate={navigateTo}
              />
            )}

            {currentPage === 'activities' && (
              <ActivitiesPage
                key={activityNavVersion}
                language={language}
                activities={publishedActivities}
                selectedCategory={selectedActivityCategory}
                onSelectCategory={setSelectedActivityCategory}
                enrolledActivityIds={currentUserEnrolledIds}
                onEnrollActivity={handleEnrollActivity}
                onNavigate={navigateTo}
                siteContent={activeSiteContent}
              />
            )}

            {currentPage === 'news' && (
              <NewsPage
                language={language}
                news={activeNews}
                selectedArticleId={selectedNewsId}
                onSelectArticle={setSelectedNewsId}
                onNavigate={navigateTo}
              />
            )}

            {currentPage === 'events' && (
              <EventsPage
                language={language}
                events={CLUB_EVENTS}
                registeredEventIds={registeredEventIds}
                onRegisterEvent={handleRegisterEvent}
                onNavigate={navigateTo}
              />
            )}

            {currentPage === 'membership' && (
              <MembershipPage
                language={language}
                onNavigate={navigateTo}
                onOpenSignIn={() => setLoginModalOpen(true)}
                onSubmitMembershipApplication={handleSubmitMembershipApplication}
              />
            )}

            {currentPage === 'contact' && (
              <ContactPage
                language={language}
                siteContent={activeSiteContent}
                onNavigate={navigateTo}
                onSubmitContact={handleSubmitContact}
              />
            )}

            {currentPage === 'account' && (
              <div
                className={
                  accountRevealPhase === 'entering'
                    ? 'opacity-0 scale-[0.965] will-change-transform'
                    : accountRevealPhase === 'ready'
                      ? 'opacity-100 scale-100 transition-[opacity,transform] duration-[380ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
                      : ''
                }
              >
                <AccountErrorBoundary
                  language={language}
                  onNavigate={navigateTo}
                  onSignOut={() => {
                    handleSignOutAll();
                    navigateTo('home');
                  }}
                >
                  {(() => {
                    const activeAppsList = isSandboxMode
                      ? sandboxApplications
                      : membershipApplications;
                    const latestApp = currentUser
                      ? activeAppsList.find(
                          (a) =>
                            a.userId === currentUser.id ||
                            a.email.toLowerCase() === currentUser.email.toLowerCase()
                        ) || null
                      : null;

                    return (
                      <RouteGuard
                        language={language}
                        isAuthenticated={isAuthenticated}
                        currentUser={currentUser}
                        activeRole={activeRole}
                        isSandboxMode={isSandboxMode}
                        latestApplication={latestApp}
                        onOpenLogin={() => setLoginModalOpen(true)}
                        onEnterSandbox={
                          IS_SANDBOX_ENABLED
                            ? () => handleEnterSandboxPersona('sandbox-member')
                            : undefined
                        }
                        onSelectRole={handleSelectRoleGuarded}
                        onReapplyMembership={handleReapplyMembership}
                        onSignOut={() => {
                          handleSignOutAll();
                          navigateTo('home');
                        }}
                        onNavigate={navigateTo}
                      >
                        <AccountPage
                          language={language}
                          activeRole={activeRole}
                          onSelectRole={handleSelectRoleGuarded}
                          currentUser={currentUser}
                          activities={activeActivities}
                          enrolledActivityIds={currentUserEnrolledIds}
                          news={activeNews}
                          requests={activeRequests}
                          members={activeMembers}
                          notifications={activeNotifications}
                          participantMessages={activeParticipantMessages}
                          activityReports={activeActivityReports}
                          certificateApprovals={activeCertificateApprovals}
                          customCertificates={activeCustomCertificates}
                          certificateSnapshots={activeCertificateSnapshots}
                          siteContent={activeSiteContent}
                          siteContentDraft={activeSiteContentDraft}
                          siteContentHistory={activeSiteContentHistory}
                          rolePermissions={activeRolePermissions}
                          contactSubmissions={contactSubmissions}
                          userEmail={currentUser?.email || userEmail}
                          isSandboxMode={isSandboxMode}
                          sandboxPersonaId={sandboxPersonaId}
                          onSwitchSandboxPersona={
                            IS_SANDBOX_ENABLED
                              ? (pid) => handleEnterSandboxPersona(pid)
                              : undefined
                          }
                          onExitSandbox={() => {
                            handleSignOutAll();
                            navigateTo('home');
                          }}
                          membershipApplications={activeAppsList}
                          authUsers={activeAuthUsers}
                          onApproveMembershipApplication={handleApproveMembershipApplication}
                          onRejectMembershipApplication={handleRejectMembershipApplication}
                          onToggleAuthAccountStatus={handleToggleAuthAccountStatus}
                          onUpdateRequestStatus={handleUpdateRequestStatus}
                          onAddActivity={(draft) => handleAddActivity(draft, currentUser)}
                          onSubmitActivityForApproval={handleSubmitActivityForApproval}
                          onApproveActivityPublication={handleApproveActivityPublication}
                          onToggleActivityPublication={handleToggleActivityPublication}
                          onAssignActivitySupervisor={handleAssignActivitySupervisor}
                          onSubmitActivityReport={handleSubmitActivityReport}
                          onPublishNews={handlePublishNews}
                          onUpdateNews={handleUpdateNews}
                          onDeleteNews={handleDeleteNews}
                          onSendAdminNotification={handleSendAdminNotification}
                          onAddMember={handleAddMember}
                          onUpdateMember={handleUpdateMember}
                          onDeleteMember={handleDeleteMember}
                          onSetCertificateAccreditation={handleSetCertificateAccreditation}
                          onIssueCustomCertificate={handleIssueCustomCertificate}
                          onUpdateSiteContent={handleUpdateSiteContent}
                          onResetSiteContent={handleResetSiteContent}
                          onSaveSiteDraft={handleSaveSiteDraft}
                          onPublishSiteContent={handlePublishSiteContent}
                          onDiscardSiteDraft={handleDiscardSiteDraft}
                          onRestoreSiteRevision={handleRestoreSiteRevision}
                          onUpdateRolePermissions={handleUpdateRolePermissions}
                          onUpdateProfile={handleUpdateCurrentProfile}
                          onChangePassword={handleChangePassword}
                          onMarkNotificationRead={handleMarkNotificationRead}
                          onToggleNotificationRead={handleToggleNotificationRead}
                          onMarkAllNotificationsRead={() =>
                            handleMarkAllNotificationsRead(activeRole)
                          }
                          onToggleAttendanceConfirmed={handleToggleAttendanceConfirmed}
                          onToggleDayCheckIn={handleToggleDayCheckIn}
                          onSendParticipantMessage={handleSendParticipantMessage}
                          onEnrollActivity={handleEnrollActivity}
                          onSubmitOrganizeRequest={handleSubmitOrganizeRequest}
                          onWithdrawRequest={handleWithdrawRequest}
                          onRequestEditActivity={handleRequestEditActivity}
                          onRequestDeleteActivity={handleRequestDeleteActivity}
                          onDirectUpdateActivity={handleDirectUpdateActivity}
                          onDirectDeleteActivity={handleDirectDeleteActivity}
                          eligibleOrganizers={isSandboxMode ? [] : eligibleOrganizers}
                          onSignOut={() => {
                            handleSignOutAll();
                            navigateTo('home');
                          }}
                          onNavigate={navigateTo}
                          onGoBack={handleGoBack}
                          portalRevealing={accountRevealPhase !== 'idle'}
                        />
                      </RouteGuard>
                    );
                  })()}
                </AccountErrorBoundary>
              </div>
            )}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer language={language} siteContent={activeSiteContent} onNavigate={navigateTo} />
      </div>
      </SiteBrandingProvider>
    </MotionConfig>
  );
}
