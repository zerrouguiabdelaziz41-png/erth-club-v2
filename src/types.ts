export type PageId =
  | 'home'
  | 'about'
  | 'activities'
  | 'news'
  | 'events'
  | 'membership'
  | 'contact'
  | 'account';

export type AccountRole = 'member' | 'supervisor' | 'admin';

export type Language = 'ar' | 'en';

export type ThemeMode = 'dark' | 'light';

export type ActivityCategoryId =
  | 'volunteer'
  | 'art'
  | 'cultural'
  | 'sports'
  | 'tech'
  | 'environmental'
  | 'media'
  | 'social'
  | 'scouting';

export type NewsCategoryId =
  | 'all'
  | 'competitions'
  | 'gallery'
  | 'achievements'
  | 'general';

export type RequestStatus = 'approved' | 'pending' | 'rejected' | 'waitlisted';

export type ActivityPublicationStatus =
  | 'published'
  | 'draft'
  | 'pending_approval'
  | 'rejected'
  | 'archived';

export interface BilingualText {
  ar: string;
  en: string;
}

export interface HeroSlide {
  id: string;
  eyebrow: BilingualText;
  titlePart1: BilingualText;
  titleHighlight: BilingualText;
  subtitle: BilingualText;
  image: string;
}

export interface ActivityCategory {
  id: ActivityCategoryId;
  name: BilingualText;
  description: BilingualText;
  accentColor: string;
}

export interface ActivityProgramSection {
  id: string;
  title: string;
  timing?: string;
  details?: string;
}

export interface ClubActivity {
  id: string;
  organizerId?: string | null;
  category: ActivityCategoryId;
  title: BilingualText;
  tagline?: BilingualText;
  description: BilingualText;
  schedule: BilingualText;
  scheduleDays?: string[];
  scheduleTime?: string;
  isRecurring?: boolean;
  detailedSchedule?: BilingualText;
  startDate?: string;
  endDate?: string;
  dateRange: string;
  minAge?: number;
  maxAge?: number;
  ageGroup?: BilingualText;
  supervisor: BilingualText;
  participantsCount: number;
  capacity: number;
  image: string;
  gallery?: string[];
  iconName?:
    | 'book'
    | 'users'
    | 'message'
    | 'brain'
    | 'heart'
    | 'leaf'
    | 'camera'
    | 'compass'
    | 'palette'
    | 'trophy'
    | 'laptop'
    | 'handshake'
    | 'shield'
    | 'brush'
    | 'sparkles'
    | 'feather'
    | 'activity'
    | 'bike'
    | 'award'
    | 'code'
    | 'cpu'
    | 'recycle'
    | 'sprout'
    | 'globe'
    | 'mic'
    | 'video'
    | 'megaphone'
    | 'tent'
    | 'flag';
  location: BilingualText;
  status: 'active' | 'upcoming' | 'closed';
  publicationStatus?: ActivityPublicationStatus;
  rejectionReason?: BilingualText;
  archiveReason?: string;
  archivedAt?: string;
  supervisorEmail?: string;
  conditions?: BilingualText;
  registrationDeadline?: string;
  detailedProgram?: BilingualText;
  programSections?: ActivityProgramSection[];
  additionalDetails?: BilingualText;
}

export interface ClubEvent {
  id: string;
  title: BilingualText;
  description: BilingualText;
  day: string;
  month: BilingualText;
  year: string;
  location: BilingualText;
  time: BilingualText;
  image: string;
  seatsLeft: number;
  category: BilingualText;
}

export interface NewsArticle {
  id: string;
  category: Exclude<NewsCategoryId, 'all'>;
  categoryLabel: BilingualText;
  title: BilingualText;
  summary: BilingualText;
  body: BilingualText[];
  quote: BilingualText;
  date: BilingualText;
  author: BilingualText;
  image: string;
  gallery: string[];
}

export interface BoardMember {
  id: string;
  name: BilingualText;
  role: BilingualText;
  gender: 'male' | 'female';
  bio: BilingualText;
}

export interface ActivityProposedChanges {
  title: BilingualText;
  category: ActivityCategoryId;
  description: BilingualText;
  schedule: BilingualText;
  scheduleDays?: string[];
  scheduleTime?: string;
  isRecurring?: boolean;
  detailedSchedule?: BilingualText;
  startDate?: string;
  endDate?: string;
  dateRange: string;
  minAge?: number;
  maxAge?: number;
  ageGroup?: BilingualText;
  location: BilingualText;
  capacity: number;
  image: string;
  conditions?: BilingualText;
  registrationDeadline?: string;
  detailedProgram?: BilingualText;
  programSections?: ActivityProgramSection[];
  additionalDetails?: BilingualText;
  supervisor?: BilingualText;
  supervisorEmail?: string;
  organizerId?: string | null;
}

export interface EnrollmentRequest {
  id: string;
  userId?: string;
  requestType?:
    | 'enrollment'
    | 'organize'
    | 'become_organizer'
    | 'edit_activity'
    | 'delete_activity';
  applicantName: BilingualText;
  activityId: string;
  activityTitle: BilingualText;
  date: string;
  status: RequestStatus;
  gender: 'male' | 'female';
  age?: string;
  phone?: string;
  email?: string;
  educationStage?: string;
  interests?: string;
  avatarDataUrl?: string;
  proposedCategory?: ActivityCategoryId;
  proposedSchedule?: string;
  proposedLocation?: string;
  proposedCapacity?: number;
  proposedTargetAudience?: string;
  organizerExperience?: string;
  organizerMotivation?: string;
  organizerSkills?: string;
  organizerAvailability?: string;
  proposedChanges?: ActivityProposedChanges;
  notes?: BilingualText;
  rejectionReason?: BilingualText;
  attendanceConfirmed?: boolean;
  checkedInToday?: boolean;
  checkedInAt?: string;
}

export interface ClubMemberRecord {
  id: string;
  membershipNumber?: string;
  name: BilingualText;
  email: string;
  role: AccountRole;
  committee: BilingualText;
  joinedDate: string;
  status: 'active' | 'inactive';
  gender: 'male' | 'female';
  age?: string;
  phone?: string;
  bio?: string;
  avatarDataUrl?: string;
}

export type NotificationCategory =
  | 'organizer_approval'
  | 'registration_confirmed'
  | 'club_announcement'
  | 'activity_invitation'
  | 'admin_message'
  | 'membership_renewal'
  | 'proposal_approved'
  | 'activity_participants'
  | 'event_registration'
  | 'management_invitation';

export interface ClubNotification {
  id: string;
  targetRole: 'member' | 'supervisor' | 'all';
  targetEmail?: string;
  category: NotificationCategory;
  title: BilingualText;
  message: BilingualText;
  date: string;
  read: boolean;
  senderName?: BilingualText;
  relatedActivityId?: string;
  actionTab?: string;
}

export interface ParticipantMessage {
  id: string;
  activityId: string;
  activityTitle: BilingualText;
  recipientEmail?: string;
  recipientName?: BilingualText;
  type: 'message' | 'reminder';
  subject: string;
  body: string;
  sentAt: string;
  senderName: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  submittedAt: string;
}

export interface ActivityReport {
  id: string;
  activityId: string;
  activityTitle: BilingualText;
  organizerName: string;
  organizerEmail: string;
  reportDate: string;
  actualAttendanceCount: number;
  registeredCount: number;
  photos: string[];
  summary: string;
  outcomes: string;
  recommendations?: string;
}

export interface CustomCertificateRecord {
  id: string;
  certificateNumber: string;
  recipientUserId?: string;
  holderName: string;
  holderEmail?: string;
  role: AccountRole;
  activityId?: string;
  activityTitle: BilingualText;
  activityIconName?: ClubActivity['iconName'];
  dateRange: string;
  location: BilingualText;
  issuedDate: string;
  kind: 'participation' | 'organization';
  directorName?: string;
  supervisorName?: string;
  snapshotLocked?: boolean;
  verified: boolean;
}

export interface CertificateSnapshot {
  id: string;
  certificateNumber: string;
  holderUserId?: string;
  holderEmail: string;
  holderName: string;
  role: AccountRole;
  activityId: string;
  activityTitle: BilingualText;
  activityIconName?: ClubActivity['iconName'];
  dateRange: string;
  location: BilingualText;
  issuedDate: string;
  kind: 'participation' | 'organization';
  directorName: string;
  supervisorName?: string;
  verified: boolean;
}

export type HomeSectionId = 'activities' | 'events' | 'news' | 'membership';

export type SiteFontPairId =
  | 'cairo_tajawal'
  | 'tajawal_cairo'
  | 'ibm_plex_arabic'
  | 'system_arabic';

export interface SiteBrandingConfig {
  clubName: BilingualText;
  primaryColor: string;
  secondaryColor: string;
  surfaceBgColor: string;
  textColor: string;
  buttonTextColor: string;
  fontPair: SiteFontPairId;
  logoUrl: string;
  fallbackImageUrl: string;
}

export interface SiteSectionMeta {
  title: BilingualText;
  description: BilingualText;
  ctaLabel: BilingualText;
  highlight?: BilingualText;
}

export interface SiteMediaConfig {
  aboutBannerImage: string;
  activitiesBannerImage: string;
  contactBannerImage: string;
  aboutShowcaseImage: string;
}

export interface SiteContentConfig {
  heroEyebrow: BilingualText;
  heroTitlePart1?: BilingualText;
  heroTitleHighlight?: BilingualText;
  heroSubtitle: BilingualText;
  heroPrimaryCtaLabel?: BilingualText;
  heroSecondaryCtaLabel?: BilingualText;
  heroSlides?: HeroSlide[];
  aboutVision: BilingualText;
  aboutMission: BilingualText;
  aboutHistory?: BilingualText;
  aboutQuote?: BilingualText;
  footerSlogan: BilingualText;
  footerCopyright?: BilingualText;
  contactLocation: BilingualText;
  contactHours: BilingualText;
  contactPhone: string;
  contactEmail: string;
  visibleSections: {
    activities: boolean;
    events: boolean;
    news: boolean;
    membership: boolean;
  };
  sectionOrder?: HomeSectionId[];
  sectionMeta?: Record<HomeSectionId, SiteSectionMeta>;
  branding?: SiteBrandingConfig;
  media?: SiteMediaConfig;
}

export interface SiteInterfaceRevision {
  id: string;
  savedAt: string;
  savedBy: string;
  note: string;
  config: SiteContentConfig;
}

export interface RolePermissionsMatrix {
  member: {
    canEnrollActivities: boolean;
    canProposeActivities: boolean;
    canApplyOrganizer: boolean;
    canDownloadCertificates: boolean;
  };
  supervisor: {
    canCreateDrafts: boolean;
    canSubmitNewActivities: boolean;
    canManageParticipants: boolean;
    canSendParticipantMessages: boolean;
    canSubmitActivityReports: boolean;
    requireApprovalForEditsAndDeletes: boolean;
  };
  admin: {
    canApproveActivitiesAndEdits: boolean;
    canManageMembersAndRoles: boolean;
    canEditSiteContent: boolean;
    canAccreditCertificates: boolean;
  };
}

export type RbacRole = 'member' | 'organizer' | 'admin';

export type AuthAccountStatus = 'active' | 'suspended';

export type MembershipApplicationStatus = 'none' | 'pending' | 'approved' | 'rejected';

export type DataSourceMode = 'local_store' | 'dev_mock_sandbox';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  avatarDataUrl?: string;
  passwordHash: string;
  passwordSalt: string;
  authStatus: AuthAccountStatus;
  role: RbacRole | null;
  membershipStatus: MembershipApplicationStatus;
  membershipNumber?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  isMock?: boolean;
}

export interface AuthSession {
  userId: string;
  email: string;
  role: RbacRole | null;
  authStatus: AuthAccountStatus;
  membershipStatus: MembershipApplicationStatus;
  mode: DataSourceMode;
  authenticatedAt: string;
  isMock?: boolean;
}

export interface MembershipApplication {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  age: string;
  committee: BilingualText;
  bio?: string;
  avatarDataUrl?: string;
  status: Exclude<MembershipApplicationStatus, 'none'>;
  submittedAt: string;
  reviewedAt?: string;
  reviewedByEmail?: string;
  rejectionReason?: string;
  attemptNumber: number;
  isMock?: boolean;
}

export interface PasswordRecoveryResult {
  ok: boolean;
  devVerificationCode?: string;
  errorAr?: string;
  errorEn?: string;
}

export interface AuthAttemptResult {
  ok: boolean;
  role?: AccountRole;
  rbacRole?: RbacRole | null;
  user?: AuthUser;
  membershipStatus?: MembershipApplicationStatus;
  isSandbox?: boolean;
  targetPage?: PageId;
  errorAr?: string;
  errorEn?: string;
}
