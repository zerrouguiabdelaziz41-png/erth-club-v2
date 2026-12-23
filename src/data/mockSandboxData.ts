import {
  AuthUser,
  ClubActivity,
  ClubMemberRecord,
  ClubNotification,
  EnrollmentRequest,
  MembershipApplication,
  NewsArticle,
} from '../types';
import { INITIAL_ACTIVITIES, INITIAL_NEWS } from './clubData';

/**
 * ISOLATED TEST SANDBOX DATA (isMock: true)
 * ---------------------------------------------------------------------------
 * Strictly separated from real local user state ('erth_*' keys).
 * Used ONLY when the user explicitly activates "Test Sandbox Mode" to inspect
 * role separation, pending/rejected membership gates, and Admin review flows.
 *
 * SECURITY POLICY:
 * - Contains ZERO real admin passwords or production secrets.
 * - All records carry `isMock: true` so they can never pollute real club records
 *   or future Supabase imports.
 */

export interface SandboxPersona {
  id: string;
  labelAr: string;
  labelEn: string;
  badgeAr: string;
  badgeEn: string;
  descriptionAr: string;
  descriptionEn: string;
  user: AuthUser;
}

export const SANDBOX_PERSONAS: SandboxPersona[] = [
  {
    id: 'sandbox-member',
    labelAr: '[تجريبي] عضو معتمد',
    labelEn: '[TEST] Approved Member',
    badgeAr: 'عضو',
    badgeEn: 'Member',
    descriptionAr: 'يصل إلى لوحة العضو والأنشطة والشهادات فقط.',
    descriptionEn: 'Accesses Member Dashboard, activities, and certificates only.',
    user: {
      id: 'mock-user-member-1',
      email: 'member.sandbox@erth-test.local',
      fullName: 'يوسف بن عمر [تجريبي]',
      phone: '+213600000101',
      passwordHash: '',
      passwordSalt: 'mock-only',
      authStatus: 'active',
      role: 'member',
      membershipStatus: 'approved',
      membershipNumber: 'TEST-260101',
      createdAt: '2026/10/01',
      updatedAt: '2026/12/18',
      isMock: true,
    },
  },
  {
    id: 'sandbox-organizer',
    labelAr: '[تجريبي] منظّم نشاط',
    labelEn: '[TEST] Activity Organizer',
    badgeAr: 'منظم نشاط',
    badgeEn: 'Organizer',
    descriptionAr: 'يدير الأنشطة المسندة، المشاركين، والتقارير (يتطلب تعديلاته موافقة المدير).',
    descriptionEn: 'Manages assigned activities, participants & reports (edits await admin approval).',
    user: {
      id: 'mock-user-org-1',
      email: 'organizer.sandbox@erth-test.local',
      fullName: 'سارة بوزيد [تجريبي]',
      phone: '+213600000102',
      passwordHash: '',
      passwordSalt: 'mock-only',
      authStatus: 'active',
      role: 'organizer',
      membershipStatus: 'approved',
      membershipNumber: 'TEST-260102',
      createdAt: '2026/09/15',
      updatedAt: '2026/12/18',
      isMock: true,
    },
  },
  {
    id: 'sandbox-admin',
    labelAr: '[تجريبي] معاينة مدير الموقع',
    labelEn: '[TEST] Site Admin Preview',
    badgeAr: 'مدير (تجريبي)',
    badgeEn: 'Admin (Test)',
    descriptionAr: 'معاينة صلاحيات الإدارة ومراجعة طلبات الانضمام في بيئة الاختبار المعزولة فقط.',
    descriptionEn: 'Preview administrative review & RBAC controls strictly inside isolated sandbox.',
    user: {
      id: 'mock-user-admin-1',
      email: 'admin.sandbox@erth-test.local',
      fullName: 'حساب معاينة الإدارة [تجريبي]',
      phone: '+213600000100',
      passwordHash: '',
      passwordSalt: 'mock-only',
      authStatus: 'active',
      role: 'admin',
      membershipStatus: 'approved',
      membershipNumber: 'TEST-ADM-01',
      createdAt: '2026/09/01',
      updatedAt: '2026/12/18',
      isMock: true,
    },
  },
  {
    id: 'sandbox-pending',
    labelAr: '[تجريبي] متقدم قيد المراجعة',
    labelEn: '[TEST] Pending Applicant',
    badgeAr: 'قيد المراجعة',
    badgeEn: 'Pending',
    descriptionAr: 'حساب مصادق عليه لكن عضويته قيد المراجعة — ممنوع من دخول لوحة العضو.',
    descriptionEn: 'Authenticated login with pending membership — blocked from Member Dashboard.',
    user: {
      id: 'mock-user-pending-1',
      email: 'pending.sandbox@erth-test.local',
      fullName: 'أمين حداد [تجريبي]',
      phone: '+213600000103',
      passwordHash: '',
      passwordSalt: 'mock-only',
      authStatus: 'active',
      role: null,
      membershipStatus: 'pending',
      createdAt: '2026/12/18',
      updatedAt: '2026/12/18',
      isMock: true,
    },
  },
  {
    id: 'sandbox-rejected',
    labelAr: '[تجريبي] طلب مرفوض',
    labelEn: '[TEST] Rejected Applicant',
    badgeAr: 'مرفوض',
    badgeEn: 'Rejected',
    descriptionAr: 'يشاهد سبب الرفض ويمكنه إعادة تقديم طلب انضمام جديد.',
    descriptionEn: 'Sees rejection reason and can submit a fresh application.',
    user: {
      id: 'mock-user-rejected-1',
      email: 'rejected.sandbox@erth-test.local',
      fullName: 'نور الهدى منصوري [تجريبي]',
      phone: '+213600000104',
      passwordHash: '',
      passwordSalt: 'mock-only',
      authStatus: 'active',
      role: null,
      membershipStatus: 'rejected',
      rejectionReason: 'يرجى استكمال النبذة التعريفية واختيار اللجنة المناسبة وإعادة الإرسال.',
      createdAt: '2026/12/15',
      updatedAt: '2026/12/17',
      isMock: true,
    },
  },
];

export const MOCK_SANDBOX_MEMBERS: ClubMemberRecord[] = [
  {
    id: 'mock-mem-1',
    membershipNumber: 'TEST-260101',
    name: { ar: 'يوسف بن عمر [تجريبي]', en: 'Youssef Benomar [TEST]' },
    email: 'member.sandbox@erth-test.local',
    role: 'member',
    committee: { ar: 'اللجنة الثقافية', en: 'Cultural Committee' },
    joinedDate: '2026/10/01',
    status: 'active',
    gender: 'male',
    age: '23',
    phone: '+213600000101',
  },
  {
    id: 'mock-mem-2',
    membershipNumber: 'TEST-260102',
    name: { ar: 'سارة بوزيد [تجريبي]', en: 'Sara Bouzid [TEST]' },
    email: 'organizer.sandbox@erth-test.local',
    role: 'supervisor',
    committee: { ar: 'لجنة التطوع والمبادرات', en: 'Volunteer Committee' },
    joinedDate: '2026/09/15',
    status: 'active',
    gender: 'female',
    age: '26',
    phone: '+213600000102',
  },
  {
    id: 'mock-mem-3',
    membershipNumber: 'TEST-ADM-01',
    name: { ar: 'حساب معاينة الإدارة [تجريبي]', en: 'Admin Sandbox Preview [TEST]' },
    email: 'admin.sandbox@erth-test.local',
    role: 'admin',
    committee: { ar: 'الهيئة الإدارية [تجريبي]', en: 'Administration [TEST]' },
    joinedDate: '2026/09/01',
    status: 'active',
    gender: 'male',
    age: '29',
    phone: '+213600000100',
  },
];

export const MOCK_SANDBOX_APPLICATIONS: MembershipApplication[] = [
  {
    id: 'mock-app-pending-1',
    userId: 'mock-user-pending-1',
    fullName: 'أمين حداد [تجريبي]',
    email: 'pending.sandbox@erth-test.local',
    phone: '+213600000103',
    age: '22',
    committee: { ar: 'اللجنة الثقافية', en: 'Cultural Committee' },
    bio: 'مهتم بالقراءة الجماعية والعمل التطوعي الشبابي (بيانات اختبار تجريبية).',
    status: 'pending',
    submittedAt: '2026/12/18',
    attemptNumber: 1,
    isMock: true,
  },
  {
    id: 'mock-app-pending-2',
    userId: 'mock-user-pending-2',
    fullName: 'مروة قاسمي [تجريبي]',
    email: 'marwa.sandbox@erth-test.local',
    phone: '+213600000105',
    age: '24',
    committee: { ar: 'اللجنة الإعلامية', en: 'Media Committee' },
    bio: 'خبرة في التصوير الفوتوغرافي وتغطية الفعاليات الثقافية (بيانات اختبار تجريبية).',
    status: 'pending',
    submittedAt: '2026/12/18',
    attemptNumber: 1,
    isMock: true,
  },
  {
    id: 'mock-app-rejected-1',
    userId: 'mock-user-rejected-1',
    fullName: 'نور الهدى منصوري [تجريبي]',
    email: 'rejected.sandbox@erth-test.local',
    phone: '+213600000104',
    age: '20',
    committee: { ar: 'اللجنة الفنية', en: 'Art Committee' },
    bio: 'طلب تجريبي مرفوض لاختبار دورة إعادة التقديم.',
    status: 'rejected',
    submittedAt: '2026/12/15',
    reviewedAt: '2026/12/17',
    reviewedByEmail: 'admin.sandbox@erth-test.local',
    rejectionReason: 'يرجى استكمال النبذة التعريفية واختيار اللجنة المناسبة وإعادة الإرسال.',
    attemptNumber: 1,
    isMock: true,
  },
];

export const MOCK_SANDBOX_REQUESTS: EnrollmentRequest[] = [
  {
    id: 'mock-req-1',
    userId: 'mock-user-member-1',
    requestType: 'enrollment',
    applicantName: { ar: 'يوسف بن عمر [تجريبي]', en: 'Youssef Benomar [TEST]' },
    activityId: 'act-reading-group',
    activityTitle: { ar: 'القراءة', en: 'Reading Circles' },
    date: '2026/12/18',
    status: 'pending',
    gender: 'male',
    age: '23',
    phone: '+213600000101',
    email: 'member.sandbox@erth-test.local',
    notes: {
      ar: 'طلب تجريبي للمشاركة في نشاط القراءة.',
      en: 'Sandbox enrollment request for Reading Circles.',
    },
  },
];

export function createSandboxInitialActivities(): ClubActivity[] {
  return INITIAL_ACTIVITIES.map((act, index) => {
    const cloned: ClubActivity = {
      ...act,
      title: { ...act.title },
      description: { ...act.description },
      schedule: { ...act.schedule },
      supervisor: { ...act.supervisor },
      location: { ...act.location },
      participantsCount: 0,
      publicationStatus: 'published',
    };
    if (act.id === 'act-reading-group' || act.id === 'act-seminars') {
      cloned.supervisorEmail = 'organizer.sandbox@erth-test.local';
      cloned.supervisor = {
        ar: 'سارة بوزيد [تجريبي]',
        en: 'Sara Bouzid [TEST]',
      };
    } else if (index % 2 === 0) {
      cloned.supervisorEmail = 'other.organizer@erth-test.local';
    }
    return cloned;
  });
}

export function createSandboxInitialNews(): NewsArticle[] {
  return INITIAL_NEWS.map((item) => ({
    ...item,
    title: { ...item.title },
    summary: { ...item.summary },
    categoryLabel: { ...item.categoryLabel },
    quote: { ...item.quote },
    date: { ...item.date },
    author: { ...item.author },
    body: item.body.map((b) => ({ ...b })),
    gallery: [...item.gallery],
  }));
}

export function createSandboxInitialNotifications(): ClubNotification[] {
  return [
    {
      id: 'mock-notif-1',
      targetRole: 'member',
      targetEmail: 'member.sandbox@erth-test.local',
      category: 'club_announcement',
      title: { ar: 'مرحباً بك في بيئة التجربة', en: 'Welcome to Test Sandbox' },
      message: {
        ar: 'جميع التعديلات هنا معزولة ولن تؤثر على بيانات النادي الفعلية.',
        en: 'All actions here are isolated and will never affect real club records.',
      },
      date: '2026/12/18',
      read: false,
    },
  ];
}

