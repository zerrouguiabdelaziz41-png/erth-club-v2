import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Award,
  Bike,
  BookOpen,
  Brain,
  Brush,
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code,
  Compass,
  Cpu,
  Feather,
  FileText,
  Flag,
  Globe,
  GraduationCap,
  Handshake,
  Heart,
  Home,
  Info,
  Laptop,
  Leaf,
  Lightbulb,
  ListChecks,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  Mic,
  Palette,
  PenLine,
  Phone,
  Recycle,
  Repeat,
  Search,
  ShieldCheck,
  Sparkles,
  Sprout,
  Tent,
  Trophy,
  User,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { ACTIVITY_CATEGORIES, IMAGES } from '../data/clubData';
import {
  ActivityCategoryId,
  ClubActivity,
  Language,
  PageId,
  SiteContentConfig,
} from '../types';
import { formatAgeRangeBilingual, formatSlashDate } from '../services/activitySupabase';
import { SafeImage } from '../components/SafeImage';
import {
  ERTH_EASE,
  GlassModal,
  NoticeBanner,
  StaggerGrid,
  StaggerItem,
  tactileTap,
} from '../components/MotionPrimitives';
import {
  OdometerCounter,
  ScrollProgressRibbon,
  SpotlightSurface,
  StrokeCheckmark,
  TideProgressBar,
} from '../components/UiMoments';

interface ActivityRegistrationPayload {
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

interface ActivitiesPageProps {
  language: Language;
  activities: ClubActivity[];
  selectedCategory: ActivityCategoryId | 'all';
  onSelectCategory: (cat: ActivityCategoryId | 'all') => void;
  enrolledActivityIds: string[];
  onEnrollActivity: (
    activity: ClubActivity,
    details?: ActivityRegistrationPayload
  ) => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onNavigate: (page: PageId) => void;
  siteContent?: SiteContentConfig;
}

const CATEGORY_ICONS: Record<ActivityCategoryId, React.ComponentType<{ className?: string }>> = {
  volunteer: Heart,
  art: Palette,
  cultural: BookOpen,
  sports: Trophy,
  tech: Laptop,
  environmental: Leaf,
  media: Camera,
  social: Users,
  scouting: Compass,
};

const ACTIVITY_ICONS: Record<
  NonNullable<ClubActivity['iconName']>,
  React.ComponentType<{ className?: string }>
> = {
  book: BookOpen,
  users: Users,
  message: MessageSquare,
  brain: Brain,
  heart: Heart,
  leaf: Leaf,
  camera: Camera,
  compass: Compass,
  palette: Palette,
  trophy: Trophy,
  laptop: Laptop,
  handshake: Handshake,
  shield: ShieldCheck,
  brush: Brush,
  sparkles: Sparkles,
  feather: Feather,
  activity: Activity,
  bike: Bike,
  award: Award,
  code: Code,
  cpu: Cpu,
  recycle: Recycle,
  sprout: Sprout,
  globe: Globe,
  mic: Mic,
  video: Video,
  megaphone: Megaphone,
  tent: Tent,
  flag: Flag,
};

const AGE_OPTIONS = Array.from({ length: 14 }, (_, i) => String(12 + i));

const CATEGORY_TITLES: Record<ActivityCategoryId, { ar: string; en: string }> = {
  volunteer: { ar: 'الأنشطة التطوعية', en: 'Volunteer Activities' },
  art: { ar: 'الأنشطة الفنية', en: 'Art Activities' },
  cultural: { ar: 'الأنشطة الثقافية', en: 'Cultural Activities' },
  sports: { ar: 'الأنشطة الرياضية', en: 'Sports Activities' },
  tech: { ar: 'الأنشطة التقنية', en: 'Technology Activities' },
  environmental: { ar: 'الأنشطة البيئية', en: 'Environmental Activities' },
  media: { ar: 'الأنشطة الإعلامية', en: 'Media Activities' },
  social: { ar: 'الأنشطة الاجتماعية', en: 'Social Activities' },
  scouting: { ar: 'الأنشطة الكشفية', en: 'Scouting Activities' },
};

export const ActivitiesPage: React.FC<ActivitiesPageProps> = ({
  language,
  activities,
  selectedCategory,
  onSelectCategory,
  enrolledActivityIds,
  onEnrollActivity,
  onNavigate,
  siteContent,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'browse' | 'detail' | 'register'>('browse');
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);

  // Activity registration form state (Screen 3)
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<'' | 'male' | 'female'>('');
  const [educationStage, setEducationStage] = useState('');
  const [interests, setInterests] = useState('');
  const [notes, setNotes] = useState('');
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null);
  const [avatarFileName, setAvatarFileName] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isAr = language === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;
  const ChevronNav = isAr ? ChevronLeft : ChevronRight;

  const filteredActivities = useMemo(() => {
    return activities.filter((act) => {
      const catMatch = selectedCategory === 'all' || act.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return catMatch;
      const title = (isAr ? act.title.ar : act.title.en).toLowerCase();
      const desc = (isAr ? act.description.ar : act.description.en).toLowerCase();
      return catMatch && (title.includes(q) || desc.includes(q));
    });
  }, [activities, selectedCategory, searchQuery, isAr]);

  const activeCategoryMeta = ACTIVITY_CATEGORIES.find((c) => c.id === selectedCategory);

  const activeActivity = useMemo(() => {
    if (!selectedActivityId) return null;
    return activities.find((a) => a.id === selectedActivityId) || null;
  }, [activities, selectedActivityId]);

  const activeActivityCategoryMeta = activeActivity
    ? ACTIVITY_CATEGORIES.find((c) => c.id === activeActivity.category)
    : undefined;

  const openActivityDetail = (act: ClubActivity) => {
    setSelectedActivityId(act.id);
    setActiveGalleryIdx(0);
    setFormError('');
    setSubmittedNotice(null);
    setViewMode('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openActivityRegister = () => {
    setFormError('');
    setSubmittedNotice(null);
    setViewMode('register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCategoryChange = (cat: ActivityCategoryId | 'all') => {
    onSelectCategory(cat);
    setSelectedActivityId(null);
    setSearchQuery('');
    setViewMode('browse');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFileSelected = (file: File | undefined | null) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
      setFormError(
        isAr
          ? 'يرجى اختيار صورة بصيغة PNG أو JPG فقط.'
          : 'Please upload a PNG or JPG image only.'
      );
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFormError(
        isAr
          ? 'الحد الأقصى لحجم الصورة الشخصية هو 2MB.'
          : 'Maximum allowed image size is 2MB.'
      );
      return;
    }
    setFormError('');
    setAvatarFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeActivity) return;

    if (!fullName.trim() || !age || !phone.trim() || !email.trim() || !gender) {
      setFormError(
        isAr
          ? 'يرجى تعبئة الحقول المطلوبة: الاسم الكامل، العمر، رقم الهاتف، البريد الإلكتروني، والجنس.'
          : 'Please complete all required fields: full name, age, phone, email, and gender.'
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError(
        isAr
          ? 'يرجى إدخال بريد إلكتروني صحيح.'
          : 'Please enter a valid email address.'
      );
      return;
    }
    if (!acceptedTerms) {
      setFormError(
        isAr
          ? 'يرجى الموافقة على الشروط والأحكام وسياسة الخصوصية لإتمام التسجيل.'
          : 'Please agree to the terms, conditions, and privacy policy to complete registration.'
      );
      return;
    }

    if (activeActivity.participantsCount >= activeActivity.capacity) {
      setFormError(
        isAr
          ? 'عذراً، اكتملت المقاعد المتاحة لهذا النشاط حالياً.'
          : 'Sorry, this activity has reached full capacity.'
      );
      return;
    }

    setFormError('');
    const enrollResult = onEnrollActivity(activeActivity, {
      fullName: fullName.trim(),
      age,
      phone: phone.trim(),
      email: email.trim(),
      gender,
      educationStage: educationStage || undefined,
      interests: interests.trim() || undefined,
      notes: notes.trim() || undefined,
      avatarDataUrl: avatarDataUrl || undefined,
    });

    if (enrollResult && !enrollResult.ok) {
      setFormError(
        isAr
          ? enrollResult.errorAr || 'تعذر إرسال طلب التسجيل في هذا النشاط.'
          : enrollResult.errorEn || 'Could not submit enrollment request.'
      );
      return;
    }

    setSubmittedNotice(isAr ? activeActivity.title.ar : activeActivity.title.en);
    setFullName('');
    setAge('');
    setPhone('');
    setEmail('');
    setGender('');
    setEducationStage('');
    setInterests('');
    setNotes('');
    setAvatarDataUrl(null);
    setAvatarFileName('');
  };

  const getActivityTitleFormatted = (act: ClubActivity) => {
    const raw = isAr ? act.title.ar : act.title.en;
    if (isAr) {
      return raw.startsWith('نشاط') ||
        raw.startsWith('مبادرة') ||
        raw.startsWith('استوديو') ||
        raw.startsWith('الفرقة') ||
        raw.startsWith('مرسم') ||
        raw.startsWith('دوري') ||
        raw.startsWith('ملتقى') ||
        raw.startsWith('نادي') ||
        raw.startsWith('ورشة') ||
        raw.startsWith('مختبر') ||
        raw.startsWith('قوافل') ||
        raw.startsWith('بودكاست') ||
        raw.startsWith('مخيمات') ||
        raw.startsWith('أمسيات') ||
        raw.startsWith('مسارات')
        ? raw
        : `نشاط ${raw}`;
    }
    return raw;
  };

  // ============================================================================
  // VIEW 3: ACTIVITY REGISTRATION FORM
  // ============================================================================
  if (viewMode === 'register' && activeActivity) {
    const CatIcon = CATEGORY_ICONS[activeActivity.category] || BookOpen;
    const isAlreadyEnrolled = enrolledActivityIds.includes(activeActivity.id);
    const reqChecklist = [
      { ok: fullName.trim().length > 0, ar: 'الاسم الكامل', en: 'Full name' },
      { ok: age.length > 0, ar: 'العمر', en: 'Age' },
      { ok: phone.trim().length > 0, ar: 'الهاتف', en: 'Phone' },
      { ok: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()), ar: 'البريد', en: 'Email' },
      { ok: gender !== '', ar: 'الجنس', en: 'Gender' },
      { ok: acceptedTerms, ar: 'الشروط', en: 'Terms' },
    ];
    const completedSteps = reqChecklist.filter((item) => item.ok).length;

    return (
      <div className="pb-12">
        <ScrollProgressRibbon />
        {/* Subpage Hero Banner */}
        <section className="relative h-64 sm:h-72 pt-16 flex items-center overflow-hidden bg-[#03172e] border-b border-sky-400/25">
          <SafeImage
            src={siteContent?.media?.activitiesBannerImage || IMAGES.heroSunset}
            alt={isAr ? activeActivity.title.ar : activeActivity.title.en}
            className="absolute inset-0 w-full h-full object-contain bg-[#03172e] opacity-80"
          />
          <div
            className={`absolute inset-0 ${
              isAr
                ? 'bg-gradient-to-l from-[#021327]/96 via-[#052344]/80 to-[#083562]/40'
                : 'bg-gradient-to-r from-[#021327]/96 via-[#052344]/80 to-[#083562]/40'
            }`}
          />

          <div className="relative z-10 max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-sky-100/80 mb-3">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="hover:text-[#38bdf8] inline-flex items-center gap-1 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>{isAr ? 'الرئيسية' : 'Home'}</span>
              </button>
              {activeActivityCategoryMeta && (
                <>
                  <span aria-hidden="true">/</span>
                  <button
                    type="button"
                    onClick={() => handleCategoryChange(activeActivity.category)}
                    className="hover:text-[#38bdf8] cursor-pointer"
                  >
                    {isAr
                      ? CATEGORY_TITLES[activeActivity.category].ar
                      : CATEGORY_TITLES[activeActivity.category].en}
                  </button>
                </>
              )}
              <span aria-hidden="true">/</span>
              <span className="text-[#38bdf8] font-semibold">
                {isAr ? 'تسجيل في النشاط' : 'Activity Registration'}
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-xl border border-sky-300/25 text-[#fb923c] flex items-center justify-center shadow-[0_6px_18px_rgba(2,19,39,0.5)]">
                <CatIcon className="w-7 h-7" />
              </div>
              <div>
                <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                  {getActivityTitleFormatted(activeActivity)}
                </h1>
                <p className="text-sm text-sky-100/90 mt-0.5 max-w-2xl">
                  {activeActivity.tagline
                    ? isAr
                      ? activeActivity.tagline.ar
                      : activeActivity.tagline.en
                    : isAr
                      ? activeActivity.description.ar
                      : activeActivity.description.en}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Main Glass Split Container */}
        <div className="-mt-6 relative z-20 max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl erth-glass p-6 sm:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Right Column in RTL: Activity Details Sidebar */}
              <div className="lg:col-span-4 space-y-5">
                <div className="rounded-2xl overflow-hidden border border-sky-900/15 dark:border-sky-300/25 h-48 sm:h-56 bg-[#03172e] flex items-center justify-center p-2">
                  {activeActivity.image ? (
                    <SafeImage
                      src={activeActivity.image}
                      alt={isAr ? activeActivity.title.ar : activeActivity.title.en}
                      className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg"
                    />
                  ) : (
                    <CatIcon className="w-12 h-12 text-[#38bdf8]/60" />
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2.5 pb-3 border-b border-sky-900/10 dark:border-sky-300/18">
                    <div className="w-8 h-8 rounded-full border border-orange-500/40 dark:border-[#fb923c]/40 bg-orange-500/10 dark:bg-white/10 text-[#f97316] dark:text-[#fb923c] flex items-center justify-center shrink-0">
                      <Info className="w-4 h-4" />
                    </div>
                    <h2 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
                      {isAr ? 'تفاصيل النشاط' : 'Activity Details'}
                    </h2>
                  </div>

                  <div className="divide-y divide-sky-900/10 dark:divide-sky-300/18 text-sm">
                    {(() => {
                      const computedAge =
                        formatAgeRangeBilingual(activeActivity.minAge, activeActivity.maxAge) ||
                        activeActivity.ageGroup;
                      const ageText = computedAge
                        ? isAr
                          ? computedAge.ar
                          : computedAge.en
                        : '';
                      const locationText = isAr
                        ? activeActivity.location?.ar?.trim()
                        : activeActivity.location?.en?.trim();
                      const dateRangeText =
                        activeActivity.startDate && activeActivity.endDate
                          ? `${formatSlashDate(activeActivity.startDate)} - ${formatSlashDate(activeActivity.endDate)}`
                          : activeActivity.startDate
                            ? formatSlashDate(activeActivity.startDate)
                            : activeActivity.dateRange?.trim() || '';
                      const scheduleText = isAr
                        ? activeActivity.schedule?.ar?.trim()
                        : activeActivity.schedule?.en?.trim();
                      const detailedScheduleText = activeActivity.detailedSchedule
                        ? (isAr ? activeActivity.detailedSchedule.ar : activeActivity.detailedSchedule.en).trim()
                        : '';
                      const supervisorText = isAr
                        ? activeActivity.supervisor?.ar?.trim()
                        : activeActivity.supervisor?.en?.trim();
                      const descriptionText = isAr
                        ? activeActivity.description?.ar?.trim()
                        : activeActivity.description?.en?.trim();
                      const conditionsText = activeActivity.conditions
                        ? (isAr ? activeActivity.conditions.ar : activeActivity.conditions.en).trim()
                        : '';
                      const detailedProgramText = activeActivity.detailedProgram
                        ? (isAr ? activeActivity.detailedProgram.ar : activeActivity.detailedProgram.en).trim()
                        : '';
                      const programSections = activeActivity.programSections || [];
                      const additionalText = activeActivity.additionalDetails
                        ? (isAr ? activeActivity.additionalDetails.ar : activeActivity.additionalDetails.en).trim()
                        : '';

                      return (
                        <>
                          {ageText && (
                            <div className="py-3.5 flex items-start justify-between gap-4">
                              <span className="inline-flex items-center gap-2 font-bold text-[#08203a] dark:text-white shrink-0">
                                <Users className="w-4 h-4 text-[#f97316] dark:text-[#fb923c]" />
                                <span>{isAr ? 'الفئة العمرية' : 'Age Group'}</span>
                              </span>
                              <span className="text-slate-600 dark:text-sky-100/80 text-end tabular-nums">
                                {ageText}
                              </span>
                            </div>
                          )}

                          {locationText && (
                            <div className="py-3.5 flex items-start justify-between gap-4">
                              <span className="inline-flex items-center gap-2 font-bold text-[#08203a] dark:text-white shrink-0">
                                <MapPin className="w-4 h-4 text-[#f97316] dark:text-[#fb923c]" />
                                <span>{isAr ? 'المكان' : 'Location'}</span>
                              </span>
                              <span className="text-slate-600 dark:text-sky-100/80 text-end">
                                {locationText}
                              </span>
                            </div>
                          )}

                          {dateRangeText && (
                            <div className="py-3.5 flex items-start justify-between gap-4">
                              <span className="inline-flex items-center gap-2 font-bold text-[#08203a] dark:text-white shrink-0">
                                <Calendar className="w-4 h-4 text-[#f97316] dark:text-[#fb923c]" />
                                <span>{isAr ? 'تاريخ النشاط' : 'Activity Dates'}</span>
                              </span>
                              <span className="text-slate-600 dark:text-sky-100/80 text-end font-mono tabular-nums" dir="ltr">
                                {dateRangeText}
                              </span>
                            </div>
                          )}

                          {scheduleText && (
                            <div className="py-3.5 flex items-start justify-between gap-4">
                              <span className="inline-flex items-center gap-2 font-bold text-[#08203a] dark:text-white shrink-0">
                                <Clock className="w-4 h-4 text-[#f97316] dark:text-[#fb923c]" />
                                <span>{isAr ? 'المواعيد' : 'Schedule'}</span>
                              </span>
                              <div className="text-end space-y-1">
                                <span className="text-slate-600 dark:text-sky-100/80 tabular-nums block">
                                  {scheduleText}
                                </span>
                                {activeActivity.isRecurring && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0284c7] dark:text-[#38bdf8]">
                                    <Repeat className="w-3 h-3" />
                                    <span>{isAr ? 'موعد دوري متكرر' : 'Recurring schedule'}</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          )}

                          {detailedScheduleText && (
                            <div className="py-3.5 space-y-1.5">
                              <div className="inline-flex items-center gap-2 font-bold text-[#08203a] dark:text-white">
                                <Clock className="w-4 h-4 text-[#38bdf8]" />
                                <span>{isAr ? 'الجدول التفصيلي' : 'Detailed Schedule'}</span>
                              </div>
                              <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/80 leading-relaxed whitespace-pre-line">
                                {detailedScheduleText}
                              </p>
                            </div>
                          )}

                          {supervisorText && (
                            <div className="py-3.5 flex items-start justify-between gap-4">
                              <span className="inline-flex items-center gap-2 font-bold text-[#08203a] dark:text-white shrink-0">
                                <User className="w-4 h-4 text-[#f97316] dark:text-[#fb923c]" />
                                <span>{isAr ? 'المشرف على النشاط' : 'Supervisor'}</span>
                              </span>
                              <span className="text-slate-600 dark:text-sky-100/80 text-end">
                                {supervisorText}
                              </span>
                            </div>
                          )}

                          {descriptionText && (
                            <div className="py-3.5 space-y-1.5">
                              <div className="inline-flex items-center gap-2 font-bold text-[#08203a] dark:text-white">
                                <FileText className="w-4 h-4 text-[#f97316] dark:text-[#fb923c]" />
                                <span>{isAr ? 'وصف النشاط' : 'Description'}</span>
                              </div>
                              <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/80 leading-relaxed whitespace-pre-line">
                                {descriptionText}
                              </p>
                            </div>
                          )}

                          {activeActivity.registrationDeadline && (
                            <div className="py-3.5 flex items-start justify-between gap-4">
                              <span className="inline-flex items-center gap-2 font-bold text-[#08203a] dark:text-white shrink-0">
                                <Calendar className="w-4 h-4 text-[#38bdf8]" />
                                <span>{isAr ? 'آخر أجل للتسجيل' : 'Registration Deadline'}</span>
                              </span>
                              <span className="text-slate-600 dark:text-sky-100/80 text-end font-mono tabular-nums" dir="ltr">
                                {activeActivity.registrationDeadline}
                              </span>
                            </div>
                          )}

                          {conditionsText && (
                            <div className="py-3.5 space-y-1.5">
                              <div className="inline-flex items-center gap-2 font-bold text-[#08203a] dark:text-white">
                                <ShieldCheck className="w-4 h-4 text-[#38bdf8]" />
                                <span>{isAr ? 'شروط المشاركة' : 'Participation Conditions'}</span>
                              </div>
                              <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/80 leading-relaxed whitespace-pre-line">
                                {conditionsText}
                              </p>
                            </div>
                          )}

                          {(detailedProgramText || programSections.length > 0) && (
                            <div className="py-3.5 space-y-2">
                              <div className="inline-flex items-center gap-2 font-bold text-[#08203a] dark:text-white">
                                <BookOpen className="w-4 h-4 text-[#fb923c]" />
                                <span>{isAr ? 'البرنامج التفصيلي' : 'Detailed Program'}</span>
                              </div>
                              {detailedProgramText && (
                                <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/80 leading-relaxed whitespace-pre-line">
                                  {detailedProgramText}
                                </p>
                              )}
                              {programSections.length > 0 && (
                                <div className="space-y-1.5 pt-1">
                                  {programSections.map((sec, idx) => (
                                    <div
                                      key={sec.id || idx}
                                      className="rounded-xl bg-white/50 dark:bg-[#021327]/50 border border-sky-900/10 dark:border-sky-300/15 px-3 py-2 text-xs space-y-0.5"
                                    >
                                      <div className="flex items-center justify-between gap-2 font-bold text-[#08203a] dark:text-white">
                                        <span>{sec.title}</span>
                                        {sec.timing && (
                                          <span className="text-[11px] font-mono text-[#f97316] dark:text-[#fb923c] shrink-0">
                                            {sec.timing}
                                          </span>
                                        )}
                                      </div>
                                      {sec.details && (
                                        <p className="text-slate-600 dark:text-sky-100/75 leading-relaxed">
                                          {sec.details}
                                        </p>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {additionalText && (
                            <div className="py-3.5 space-y-1.5">
                              <div className="inline-flex items-center gap-2 font-bold text-[#08203a] dark:text-white">
                                <ListChecks className="w-4 h-4 text-[#38bdf8]" />
                                <span>{isAr ? 'تفاصيل وإرشادات إضافية' : 'Additional Details'}</span>
                              </div>
                              <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/80 leading-relaxed whitespace-pre-line">
                                {additionalText}
                              </p>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* Lightbulb Verification Callout */}
                <div className="rounded-2xl erth-glass-subtle p-4 flex items-start gap-3">
                  <Lightbulb className="w-5 h-5 text-[#f97316] dark:text-[#fb923c] shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-600 dark:text-sky-50/85 leading-relaxed">
                    {isAr
                      ? 'بعد إتمام التسجيل سيتم مراجعة بياناتك والتواصل معك عبر البريد الإلكتروني أو رقم الهاتف لتأكيد مشاركتك في النشاط.'
                      : 'After registration, our team will review your details and contact you via email or phone to confirm your seat.'}
                  </p>
                </div>
              </div>

              {/* Left Column in RTL: Activity Registration Form */}
              <div className="lg:col-span-8">
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-sky-900/10 dark:border-sky-300/18 mb-5">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-orange-500/12 dark:bg-white/10 border border-orange-500/30 dark:border-sky-300/25 text-[#f97316] dark:text-[#fb923c] flex items-center justify-center shrink-0 mt-0.5">
                      <UserPlus className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#08203a] dark:text-white">
                        {isAr
                          ? `استمارة تسجيل في ${getActivityTitleFormatted(activeActivity)}`
                          : `Registration Form — ${activeActivity.title.en}`}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/75 mt-1">
                        {isAr
                          ? 'يرجى تعبئة البيانات التالية لإتمام عملية التسجيل في النشاط'
                          : 'Please complete the following information to finalize your activity registration'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setViewMode('detail')}
                    className="text-xs font-semibold text-slate-600 dark:text-sky-100/80 hover:text-[#0284c7] dark:hover:text-[#38bdf8] shrink-0 cursor-pointer"
                  >
                    {isAr ? 'العودة للتفاصيل' : 'Back to Details'}
                  </button>
                </div>

                <NoticeBanner show={Boolean(submittedNotice)} variant="success" className="mb-5">
                  {submittedNotice && (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span>
                        {isAr
                          ? `تم تأكيد إرسال طلب التسجيل في "${submittedNotice}" بنجاح!`
                          : `Your registration request for "${submittedNotice}" has been submitted!`}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('account')}
                        className="text-xs font-bold underline cursor-pointer whitespace-nowrap"
                      >
                        {isAr ? 'عرض طلباتي' : 'View My Requests'}
                      </button>
                    </div>
                  )}
                </NoticeBanner>

                {isAlreadyEnrolled && !submittedNotice && (
                  <div className="mb-5 rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-3 text-xs sm:text-sm text-sky-900 dark:text-sky-200">
                    {isAr
                      ? 'لديك طلب تسجيل مسجل مسبقاً في هذا النشاط، ويمكنك إرسال طلب جديد أو متابعة حالة طلبك من بوابة الحساب.'
                      : 'You already have an active registration for this activity; you may submit another entry or check status in your Account Portal.'}
                  </div>
                )}

                <NoticeBanner show={Boolean(formError)} variant="error" className="mb-5">
                  {formError}
                </NoticeBanner>

                {/* Live Form Completion Readiness Strip */}
                <div className="mb-5 rounded-xl erth-glass-subtle p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-sky-100/80 tabular-nums">
                    <span>{isAr ? 'جاهزية استمارة التسجيل' : 'Form completion'}</span>
                    <span className="text-[#f97316] dark:text-[#fb923c] font-bold">
                      {completedSteps}/{reqChecklist.length}
                    </span>
                  </div>
                  <TideProgressBar value={completedSteps} max={reqChecklist.length} heightClass="h-1.5" />
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5">
                    {reqChecklist.map((step) => (
                      <span
                        key={step.en}
                        className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-sky-100/80"
                      >
                        <StrokeCheckmark checked={step.ok} size={15} />
                        <span>{isAr ? step.ar : step.en}</span>
                      </span>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  {/* Row 1: Full Name | Age */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                        <User className="w-3.5 h-3.5 text-[#f97316] dark:text-[#fb923c]" />
                        <span>{isAr ? 'الاسم الكامل *' : 'Full Name *'}</span>
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={isAr ? 'أدخل اسمك الكامل' : 'Enter your full name'}
                        className="w-full h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                      />
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#f97316] dark:text-[#fb923c]" />
                        <span>{isAr ? 'العمر *' : 'Age *'}</span>
                      </label>
                      <select
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-full h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                      >
                        <option value="">{isAr ? 'اختر العمر' : 'Select age'}</option>
                        {AGE_OPTIONS.map((yr) => (
                          <option key={yr} value={yr}>
                            {isAr ? `${yr} سنة` : `${yr} years`}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Row 2: Phone | Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#f97316] dark:text-[#fb923c]" />
                        <span>{isAr ? 'رقم الهاتف *' : 'Phone Number *'}</span>
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={isAr ? 'أدخل رقم الهاتف' : 'Enter phone number'}
                        className="w-full h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                      />
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#f97316] dark:text-[#fb923c]" />
                        <span>{isAr ? 'البريد الإلكتروني *' : 'Email Address *'}</span>
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={isAr ? 'أدخل بريدك الإلكتروني' : 'Enter your email'}
                        className="w-full h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                      />
                    </div>
                  </div>

                  {/* Row 3: Gender | Education Stage */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                        <Users className="w-3.5 h-3.5 text-[#f97316] dark:text-[#fb923c]" />
                        <span>{isAr ? 'الجنس *' : 'Gender *'}</span>
                      </label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value as '' | 'male' | 'female')}
                        className="w-full h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                      >
                        <option value="">{isAr ? 'اختر الجنس' : 'Select gender'}</option>
                        <option value="male">{isAr ? 'ذكر' : 'Male'}</option>
                        <option value="female">{isAr ? 'أنثى' : 'Female'}</option>
                      </select>
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-[#f97316] dark:text-[#fb923c]" />
                        <span>{isAr ? 'المرحلة الدراسية' : 'Academic Stage'}</span>
                      </label>
                      <select
                        value={educationStage}
                        onChange={(e) => setEducationStage(e.target.value)}
                        className="w-full h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                      >
                        <option value="">
                          {isAr ? 'اختر المرحلة الدراسية' : 'Select academic stage'}
                        </option>
                        <option value="middle">{isAr ? 'متوسط' : 'Middle School'}</option>
                        <option value="high">{isAr ? 'ثانوي' : 'High School'}</option>
                        <option value="university">{isAr ? 'جامعي' : 'University'}</option>
                        <option value="graduate">{isAr ? 'خريج' : 'Graduate'}</option>
                      </select>
                    </div>
                  </div>

                  {/* Row 4: Experience & Interests | Personal Photo Dropzone */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
                    <div className="flex flex-col">
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                        <FileText className="w-3.5 h-3.5 text-[#f97316] dark:text-[#fb923c]" />
                        <span>
                          {isAr
                            ? 'الخبرات والاهتمامات (اختياري)'
                            : 'Experience & Interests (Optional)'}
                        </span>
                      </label>
                      <textarea
                        rows={4}
                        value={interests}
                        onChange={(e) => setInterests(e.target.value)}
                        placeholder={
                          isAr
                            ? 'أخبرنا عن خبراتك أو اهتماماتك في مجال النشاط...'
                            : 'Share your relevant background or interests in this track...'
                        }
                        className="flex-1 w-full p-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                      />
                    </div>

                    <div className="flex flex-col">
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                        <Camera className="w-3.5 h-3.5 text-[#f97316] dark:text-[#fb923c]" />
                        <span>{isAr ? 'الصورة الشخصية *' : 'Personal Photo *'}</span>
                      </label>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg"
                        className="hidden"
                        onChange={(e) => handleFileSelected(e.target.files?.[0])}
                      />
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => fileInputRef.current?.click()}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            fileInputRef.current?.click();
                          }
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOver(true);
                        }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragOver(false);
                          handleFileSelected(e.dataTransfer.files?.[0]);
                        }}
                        className={`flex-1 rounded-xl border border-dashed px-4 py-4 flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                          dragOver
                            ? 'border-[#f97316] bg-orange-500/15 scale-[1.01]'
                            : 'border-sky-900/20 dark:border-sky-300/25 bg-white/60 dark:bg-[#021327]/45 hover:border-[#f97316] dark:hover:border-[#fb923c]'
                        }`}
                      >
                        {avatarDataUrl ? (
                          <div className="flex items-center gap-3">
                            <img
                              src={avatarDataUrl}
                              alt={avatarFileName || 'Preview'}
                              className="w-12 h-12 rounded-full object-cover border border-[#f97316]"
                            />
                            <div className="text-start">
                              <div className="text-xs font-semibold text-[#08203a] dark:text-white truncate max-w-[160px]">
                                {avatarFileName}
                              </div>
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  setAvatarDataUrl(null);
                                  setAvatarFileName('');
                                }}
                                className="text-[11px] text-[#0284c7] dark:text-[#38bdf8] hover:underline cursor-pointer"
                              >
                                {isAr ? 'تغيير الصورة' : 'Change photo'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="w-10 h-10 rounded-full bg-sky-500/15 dark:bg-white/10 border border-sky-500/30 dark:border-sky-300/25 flex items-center justify-center text-[#0284c7] dark:text-[#38bdf8] mb-1.5">
                              <User className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-semibold text-slate-700 dark:text-sky-50">
                              {isAr ? 'اضغط لرفع الصورة أو اسحبها هنا' : 'Click to upload or drag & drop'}
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-sky-100/60 mt-0.5">
                              {isAr
                                ? 'الصيغ المقبولة: PNG, JPG | الحد الأقصى للحجم: 2MB'
                                : 'Accepted: PNG, JPG | Max size: 2MB'}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Row 5: Additional Notes (Optional) */}
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-[#f97316] dark:text-[#fb923c]" />
                      <span>{isAr ? 'ملاحظات إضافية (اختياري)' : 'Additional Notes (Optional)'}</span>
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={
                        isAr
                          ? 'أي ملاحظات أخرى ترغب في توضيحها...'
                          : 'Any additional notes you would like to share...'
                      }
                      className="w-full p-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                    />
                  </div>

                  {/* Terms & Privacy Checkbox */}
                  <div className="flex items-center justify-end gap-2 text-xs text-slate-600 dark:text-sky-100/75">
                    <input
                      id="activity-terms"
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#f97316] cursor-pointer"
                    />
                    <label htmlFor="activity-terms" className="cursor-pointer">
                      {isAr ? 'أوافق على ' : 'I agree to the '}
                      <button
                        type="button"
                        onClick={() => setTermsModalOpen(true)}
                        className="text-[#0284c7] dark:text-[#38bdf8] underline hover:opacity-80 cursor-pointer"
                      >
                        {isAr ? 'الشروط والأحكام' : 'Terms & Conditions'}
                      </button>
                      {isAr ? ' وسياسة ' : ' and '}
                      <button
                        type="button"
                        onClick={() => setTermsModalOpen(true)}
                        className="text-[#0284c7] dark:text-[#38bdf8] underline hover:opacity-80 cursor-pointer"
                      >
                        {isAr ? 'الخصوصية' : 'Privacy Policy'}
                      </button>
                      {isAr ? ' الخاصة بالنادي' : ' of Erth Club'}
                    </label>
                  </div>

                  {/* Submit CTA */}
                  <motion.button
                    type="submit"
                    whileTap={tactileTap}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white font-bold text-sm inline-flex items-center justify-center gap-2.5 shadow-[0_8px_24px_rgba(249,115,22,0.4)] transition-all cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{isAr ? 'تأكيد التسجيل' : 'Confirm Registration'}</span>
                    <ArrowIcon className="w-4 h-4" />
                  </motion.button>
                </form>
              </div>
            </div>
          </div>
        </div>

        {/* Terms & Privacy GlassModal */}
        <GlassModal
          isOpen={termsModalOpen}
          onClose={() => setTermsModalOpen(false)}
          maxWidthClass="max-w-lg"
          ariaLabel={isAr ? 'الشروط والأحكام وسياسة الخصوصية' : 'Terms & Privacy Policy'}
        >
          <div className="flex items-center justify-between border-b border-sky-900/10 dark:border-sky-300/18 pb-3 mb-4">
            <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
              {isAr ? 'الشروط والأحكام وسياسة الخصوصية' : 'Terms & Privacy Policy'}
            </h3>
            <button
              type="button"
              onClick={() => setTermsModalOpen(false)}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="p-1.5 rounded-lg hover:bg-sky-950/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-sm text-slate-600 dark:text-sky-50/85 leading-relaxed">
            {isAr
              ? 'تُستخدم بيانات التسجيل في النشاط للتواصل مع المشاركين وتنظيم الحضور وإصدار الشهادات. يلتزم المشارك بحضور الجلسات وفق المواعيد المحددة واحترام آداب الحوار والعمل الجماعي.'
              : 'Registration information is used to coordinate attendance, communicate updates, and issue participation certificates. Participants agree to attend scheduled sessions and uphold respectful conduct.'}
          </p>
          <div className="mt-5 flex justify-end">
            <motion.button
              type="button"
              whileTap={tactileTap}
              onClick={() => setTermsModalOpen(false)}
              className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold shadow-[0_6px_20px_rgba(249,115,22,0.4)] cursor-pointer"
            >
              {isAr ? 'موافق' : 'Understood'}
            </motion.button>
          </div>
        </GlassModal>
      </div>
    );
  }

  // ============================================================================
  // VIEW 2: ACTIVITY DETAIL PAGE
  // ============================================================================
  if (viewMode === 'detail' && activeActivity) {
    const rawGallery = [
      ...(activeActivity.image ? [activeActivity.image] : []),
      ...(Array.isArray(activeActivity.gallery) ? activeActivity.gallery : []),
    ].filter((src, idx, arr) => Boolean(src) && arr.indexOf(src) === idx);
    const hasMosaic = rawGallery.length >= 2;
    const safeGalleryIdx = activeGalleryIdx < rawGallery.length ? activeGalleryIdx : 0;
    const mainPhoto = rawGallery[safeGalleryIdx] || activeActivity.image || '';
    const sidePhotos = hasMosaic
      ? rawGallery
          .map((src, idx) => ({ src, idx }))
          .filter((item) => item.idx !== safeGalleryIdx)
          .slice(0, 2)
      : [];

    const computedAge =
      formatAgeRangeBilingual(activeActivity.minAge, activeActivity.maxAge) ||
      activeActivity.ageGroup;
    const ageDisplay = computedAge ? (isAr ? computedAge.ar : computedAge.en).trim() : '';
    const descriptionDisplay = (
      isAr ? activeActivity.description?.ar : activeActivity.description?.en
    )?.trim();
    const locationDisplay = (
      isAr ? activeActivity.location?.ar : activeActivity.location?.en
    )?.trim();
    const dateRangeDisplay =
      activeActivity.startDate && activeActivity.endDate
        ? `${formatSlashDate(activeActivity.startDate)} - ${formatSlashDate(activeActivity.endDate)}`
        : activeActivity.startDate
          ? formatSlashDate(activeActivity.startDate)
          : activeActivity.dateRange?.trim() || '';
    const scheduleDisplay = (
      isAr ? activeActivity.schedule?.ar : activeActivity.schedule?.en
    )?.trim();
    const detailedScheduleDisplay = activeActivity.detailedSchedule
      ? (isAr ? activeActivity.detailedSchedule.ar : activeActivity.detailedSchedule.en).trim()
      : '';
    const supervisorDisplay = (
      isAr ? activeActivity.supervisor?.ar : activeActivity.supervisor?.en
    )?.trim();
    const conditionsDisplay = activeActivity.conditions
      ? (isAr ? activeActivity.conditions.ar : activeActivity.conditions.en).trim()
      : '';
    const detailedProgramDisplay = activeActivity.detailedProgram
      ? (isAr ? activeActivity.detailedProgram.ar : activeActivity.detailedProgram.en).trim()
      : '';
    const programSections = activeActivity.programSections || [];
    const additionalDetailsDisplay = activeActivity.additionalDetails
      ? (isAr ? activeActivity.additionalDetails.ar : activeActivity.additionalDetails.en).trim()
      : '';
    const isArchived = activeActivity.publicationStatus === 'archived';
    const isFull = activeActivity.participantsCount >= activeActivity.capacity;
    const isClosed = activeActivity.status === 'closed' || isArchived;

    return (
      <div className="pb-12">
        <ScrollProgressRibbon />
        {/* Subpage Hero Banner */}
        <section className="relative h-64 sm:h-72 pt-16 flex items-center overflow-hidden bg-[#03172e] border-b border-sky-400/25">
          {activeActivity.image && (
            <SafeImage
              src={activeActivity.image}
              alt={isAr ? activeActivity.title.ar : activeActivity.title.en}
              className="absolute inset-0 w-full h-full object-contain bg-[#03172e] opacity-40"
            />
          )}
          <div
            className={`absolute inset-0 ${
              isAr
                ? 'bg-gradient-to-l from-[#021327]/96 via-[#052344]/80 to-[#083562]/40'
                : 'bg-gradient-to-r from-[#021327]/96 via-[#052344]/80 to-[#083562]/40'
            }`}
          />

          <div className="relative z-10 max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-sky-100/80 mb-3">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="hover:text-[#38bdf8] inline-flex items-center gap-1 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>{isAr ? 'الرئيسية' : 'Home'}</span>
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() =>
                  handleCategoryChange(activeActivityCategoryMeta ? activeActivity.category : 'all')
                }
                className="hover:text-[#38bdf8] cursor-pointer"
              >
                {activeActivityCategoryMeta
                  ? isAr
                    ? activeActivityCategoryMeta.name.ar
                    : activeActivityCategoryMeta.name.en
                  : isAr
                    ? 'أنشطة النادي'
                    : 'Club Activities'}
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-[#38bdf8] font-semibold">
                {isAr ? activeActivity.title.ar : activeActivity.title.en}
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-xl border border-sky-300/25 text-[#fb923c] flex items-center justify-center shadow-[0_6px_18px_rgba(2,19,39,0.5)]">
                {React.createElement(CATEGORY_ICONS[activeActivity.category] || BookOpen, {
                  className: 'w-7 h-7',
                })}
              </div>
              <div>
                <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                  {getActivityTitleFormatted(activeActivity)}
                </h1>
                <p className="text-sm text-sky-100/90 mt-0.5 max-w-2xl">
                  {activeActivity.tagline
                    ? isAr
                      ? activeActivity.tagline.ar
                      : activeActivity.tagline.en
                    : locationDisplay || ''}
                </p>
              </div>
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#f97316] via-[#fb923c] to-[#38bdf8]" />
        </section>

        {/* Detail Content */}
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
          {/* Gallery / Cover Image */}
          {rawGallery.length > 0 && mainPhoto && (
            <div className={`grid grid-cols-1 ${hasMosaic ? 'lg:grid-cols-12' : ''} gap-4 items-stretch`}>
              <div
                className={`${
                  hasMosaic ? 'lg:col-span-8' : ''
                } relative h-72 sm:h-[400px] rounded-2xl overflow-hidden border border-sky-900/15 dark:border-sky-300/25 bg-[#03172e] p-2 sm:p-3 flex items-center justify-center shadow-[0_14px_38px_rgba(2,18,38,0.42)]`}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={mainPhoto}
                    initial={{ opacity: 0.25 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0.2 }}
                    transition={{ duration: 0.3, ease: ERTH_EASE }}
                    className="w-full h-full flex items-center justify-center"
                  >
                    <SafeImage
                      src={mainPhoto}
                      alt={isAr ? activeActivity.title.ar : activeActivity.title.en}
                      className="max-w-full max-h-full w-auto h-auto object-contain rounded-xl"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              {hasMosaic && sidePhotos.length > 0 && (
                <div
                  className={`lg:col-span-4 grid ${
                    sidePhotos.length >= 2 ? 'grid-cols-2 lg:grid-cols-1' : 'grid-cols-1'
                  } gap-4`}
                >
                  {sidePhotos.map((item) => (
                    <motion.button
                      key={item.idx}
                      type="button"
                      whileTap={tactileTap}
                      onClick={() => setActiveGalleryIdx(item.idx)}
                      className={`relative ${
                        sidePhotos.length >= 2 ? 'h-36 lg:h-[192px]' : 'h-56 lg:h-[400px]'
                      } rounded-2xl overflow-hidden border border-sky-900/15 dark:border-sky-300/25 hover:border-[#f97316] dark:hover:border-[#fb923c] transition-colors cursor-pointer group bg-[#03172e] p-2 flex items-center justify-center`}
                    >
                      <SafeImage
                        src={item.src}
                        alt={`${isAr ? activeActivity.title.ar : activeActivity.title.en} ${item.idx + 1}`}
                        className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg group-hover:opacity-90 transition-opacity duration-200"
                      />
                    </motion.button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Info Breakdown Card */}
          <div className="rounded-3xl erth-glass p-6 sm:p-8">
            <div className="divide-y divide-sky-900/10 dark:divide-sky-300/18 text-sm sm:text-base">
              {descriptionDisplay && (
                <div className="py-4 first:pt-0 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-start">
                  <div className="sm:col-span-3 flex items-center gap-2.5 font-bold text-[#08203a] dark:text-white">
                    <FileText className="w-5 h-5 text-[#f97316] dark:text-[#fb923c] shrink-0" />
                    <span>{isAr ? 'وصف النشاط' : 'Activity Description'}</span>
                  </div>
                  <div className="sm:col-span-9 text-slate-600 dark:text-sky-50/85 leading-relaxed whitespace-pre-line">
                    {descriptionDisplay}
                  </div>
                </div>
              )}

              {(activeActivityCategoryMeta || CATEGORY_TITLES[activeActivity.category]) && (
                <div className="py-4 first:pt-0 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-center">
                  <div className="sm:col-span-3 flex items-center gap-2.5 font-bold text-[#08203a] dark:text-white">
                    {React.createElement(CATEGORY_ICONS[activeActivity.category] || BookOpen, {
                      className: 'w-5 h-5 text-[#f97316] dark:text-[#fb923c] shrink-0',
                    })}
                    <span>{isAr ? 'مجال النشاط' : 'Category'}</span>
                  </div>
                  <div className="sm:col-span-9 text-slate-600 dark:text-sky-50/85 font-semibold">
                    {activeActivityCategoryMeta
                      ? isAr
                        ? activeActivityCategoryMeta.name.ar
                        : activeActivityCategoryMeta.name.en
                      : isAr
                        ? CATEGORY_TITLES[activeActivity.category].ar
                        : CATEGORY_TITLES[activeActivity.category].en}
                  </div>
                </div>
              )}

              {ageDisplay && (
                <div className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-center">
                  <div className="sm:col-span-3 flex items-center gap-2.5 font-bold text-[#08203a] dark:text-white">
                    <Users className="w-5 h-5 text-[#f97316] dark:text-[#fb923c] shrink-0" />
                    <span>{isAr ? 'الفئة العمرية' : 'Age Group'}</span>
                  </div>
                  <div className="sm:col-span-9 text-slate-600 dark:text-sky-50/85 tabular-nums">
                    {ageDisplay}
                  </div>
                </div>
              )}

              {locationDisplay && (
                <div className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-center">
                  <div className="sm:col-span-3 flex items-center gap-2.5 font-bold text-[#08203a] dark:text-white">
                    <MapPin className="w-5 h-5 text-[#f97316] dark:text-[#fb923c] shrink-0" />
                    <span>{isAr ? 'المكان' : 'Location'}</span>
                  </div>
                  <div className="sm:col-span-9 text-slate-600 dark:text-sky-50/85">
                    {locationDisplay}
                  </div>
                </div>
              )}

              {dateRangeDisplay && (
                <div className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-center">
                  <div className="sm:col-span-3 flex items-center gap-2.5 font-bold text-[#08203a] dark:text-white">
                    <Calendar className="w-5 h-5 text-[#f97316] dark:text-[#fb923c] shrink-0" />
                    <span>{isAr ? 'تاريخ النشاط' : 'Activity Dates'}</span>
                  </div>
                  <div className="sm:col-span-9 text-slate-600 dark:text-sky-50/85 font-mono tabular-nums" dir="ltr">
                    {dateRangeDisplay}
                  </div>
                </div>
              )}

              {scheduleDisplay && (
                <div className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-center">
                  <div className="sm:col-span-3 flex items-center gap-2.5 font-bold text-[#08203a] dark:text-white">
                    <Clock className="w-5 h-5 text-[#f97316] dark:text-[#fb923c] shrink-0" />
                    <span>{isAr ? 'المواعيد' : 'Schedule'}</span>
                  </div>
                  <div className="sm:col-span-9 flex flex-wrap items-center gap-2.5 text-slate-600 dark:text-sky-50/85 tabular-nums">
                    <span>{scheduleDisplay}</span>
                    {activeActivity.isRecurring && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] border border-sky-400/35 bg-sky-500/10 rounded-md px-2 py-0.5">
                        <Repeat className="w-3.5 h-3.5" />
                        <span>{isAr ? 'جدول متكرر' : 'Recurring'}</span>
                      </span>
                    )}
                  </div>
                </div>
              )}

              {detailedScheduleDisplay && (
                <div className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-start">
                  <div className="sm:col-span-3 flex items-center gap-2.5 font-bold text-[#08203a] dark:text-white">
                    <Clock className="w-5 h-5 text-[#0284c7] dark:text-[#38bdf8] shrink-0" />
                    <span>{isAr ? 'الجدول التفصيلي للجلسات' : 'Detailed Session Schedule'}</span>
                  </div>
                  <div className="sm:col-span-9 text-slate-600 dark:text-sky-50/85 leading-relaxed whitespace-pre-line">
                    {detailedScheduleDisplay}
                  </div>
                </div>
              )}

              {supervisorDisplay && (
                <div className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-center">
                  <div className="sm:col-span-3 flex items-center gap-2.5 font-bold text-[#08203a] dark:text-white">
                    <User className="w-5 h-5 text-[#f97316] dark:text-[#fb923c] shrink-0" />
                    <span>{isAr ? 'المشرف' : 'Supervisor'}</span>
                  </div>
                  <div className="sm:col-span-9 text-slate-600 dark:text-sky-50/85">
                    {supervisorDisplay}
                  </div>
                </div>
              )}

              {activeActivity.registrationDeadline && (
                <div className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-center">
                  <div className="sm:col-span-3 flex items-center gap-2.5 font-bold text-[#08203a] dark:text-white">
                    <Calendar className="w-5 h-5 text-[#0284c7] dark:text-[#38bdf8] shrink-0" />
                    <span>{isAr ? 'آخر أجل للتسجيل' : 'Registration Deadline'}</span>
                  </div>
                  <div className="sm:col-span-9 text-slate-600 dark:text-sky-50/85 font-mono tabular-nums" dir="ltr">
                    {activeActivity.registrationDeadline}
                  </div>
                </div>
              )}

              <div className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-center">
                <div className="sm:col-span-3 flex items-center gap-2.5 font-bold text-[#08203a] dark:text-white">
                  <Users className="w-5 h-5 text-[#0284c7] dark:text-[#38bdf8] shrink-0" />
                  <span>{isAr ? 'المقاعد المسجلة' : 'Enrollment Capacity'}</span>
                </div>
                <div className="sm:col-span-9 space-y-2 max-w-md">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-sky-100/80 tabular-nums">
                    <span>
                      {activeActivity.participantsCount} / {activeActivity.capacity}{' '}
                      {isAr ? 'مشارك' : 'participants'}
                    </span>
                    <span className="text-[#f97316] dark:text-[#fb923c]">
                      {Math.min(
                        100,
                        Math.round(
                          (activeActivity.participantsCount / Math.max(activeActivity.capacity, 1)) *
                            100
                        )
                      )}
                      %
                    </span>
                  </div>
                  <TideProgressBar
                    value={activeActivity.participantsCount}
                    max={Math.max(activeActivity.capacity, 1)}
                    heightClass="h-2"
                  />
                </div>
              </div>

              {conditionsDisplay && (
                <div className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-start">
                  <div className="sm:col-span-3 flex items-center gap-2.5 font-bold text-[#08203a] dark:text-white">
                    <ShieldCheck className="w-5 h-5 text-[#0284c7] dark:text-[#38bdf8] shrink-0" />
                    <span>{isAr ? 'شروط المشاركة' : 'Participation Conditions'}</span>
                  </div>
                  <div className="sm:col-span-9 text-slate-600 dark:text-sky-50/85 leading-relaxed whitespace-pre-line">
                    {conditionsDisplay}
                  </div>
                </div>
              )}

              {(detailedProgramDisplay || programSections.length > 0) && (
                <div className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-start">
                  <div className="sm:col-span-3 flex items-center gap-2.5 font-bold text-[#08203a] dark:text-white">
                    <BookOpen className="w-5 h-5 text-[#f97316] dark:text-[#fb923c] shrink-0" />
                    <span>{isAr ? 'البرنامج التفصيلي' : 'Detailed Program'}</span>
                  </div>
                  <div className="sm:col-span-9 space-y-3">
                    {detailedProgramDisplay && (
                      <p className="text-slate-600 dark:text-sky-50/85 leading-relaxed whitespace-pre-line">
                        {detailedProgramDisplay}
                      </p>
                    )}
                    {programSections.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {programSections.map((sec, idx) => (
                          <div
                            key={sec.id || idx}
                            className="rounded-xl erth-glass-subtle p-3.5 space-y-1 border border-sky-900/10 dark:border-sky-300/18"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-bold text-sm text-[#08203a] dark:text-white">
                                {idx + 1}. {sec.title}
                              </span>
                              {sec.timing && (
                                <span className="text-[11px] font-mono font-semibold text-[#f97316] dark:text-[#fb923c] shrink-0">
                                  {sec.timing}
                                </span>
                              )}
                            </div>
                            {sec.details && (
                              <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/80 leading-relaxed whitespace-pre-line">
                                {sec.details}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {additionalDetailsDisplay && (
                <div className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-start">
                  <div className="sm:col-span-3 flex items-center gap-2.5 font-bold text-[#08203a] dark:text-white">
                    <ListChecks className="w-5 h-5 text-[#0284c7] dark:text-[#38bdf8] shrink-0" />
                    <span>{isAr ? 'تفاصيل وإرشادات إضافية' : 'Additional Details'}</span>
                  </div>
                  <div className="sm:col-span-9 text-slate-600 dark:text-sky-50/85 leading-relaxed whitespace-pre-line">
                    {additionalDetailsDisplay}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-sky-900/10 dark:border-sky-300/18 flex flex-wrap items-center justify-center gap-4">
              {isFull || isClosed ? (
                <button
                  type="button"
                  disabled
                  className="px-9 py-3 rounded-full bg-slate-500/30 text-slate-500 dark:text-slate-300 font-bold text-sm sm:text-base inline-flex items-center gap-2.5 cursor-not-allowed whitespace-nowrap border border-slate-400/30"
                >
                  <Users className="w-4 h-4" />
                  <span>
                    {isArchived
                      ? isAr
                        ? 'النشاط مؤرشف'
                        : 'Activity Archived'
                      : isClosed
                        ? isAr
                          ? 'التسجيل مغلق'
                          : 'Registration Closed'
                        : isAr
                          ? 'اكتملت المقاعد المتاحة'
                          : 'Activity Full'}
                  </span>
                </button>
              ) : (
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={tactileTap}
                  onClick={openActivityRegister}
                  className="px-9 py-3 rounded-full bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white font-bold text-sm sm:text-base inline-flex items-center gap-2.5 shadow-[0_8px_24px_rgba(249,115,22,0.4)] transition-all cursor-pointer whitespace-nowrap"
                >
                  <PenLine className="w-4 h-4" />
                  <span>{isAr ? 'سجل في النشاط' : 'Register for Activity'}</span>
                  <ArrowIcon className="w-4 h-4" />
                </motion.button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // VIEW 1: CATEGORY DIRECTORY OR CATEGORY SUB-ACTIVITIES
  // ============================================================================
  const BannerIcon =
    selectedCategory !== 'all' ? CATEGORY_ICONS[selectedCategory] : Compass;
  const bannerTitle =
    selectedCategory !== 'all'
      ? isAr
        ? CATEGORY_TITLES[selectedCategory].ar
        : CATEGORY_TITLES[selectedCategory].en
      : isAr
        ? 'أنشطة نادي إرث'
        : 'Erth Club Activities';
  const bannerSubtitle = activeCategoryMeta
    ? isAr
      ? activeCategoryMeta.description.ar
      : activeCategoryMeta.description.en
    : isAr
      ? 'اختر مجال النشاط لاستعراض البرامج المتاحة والتسجيل فيها'
      : 'Choose an activity track to explore available programs and register';

  const showCategoryDirectory = selectedCategory === 'all' && searchQuery.trim() === '';

  return (
    <div className="pb-12">
      <ScrollProgressRibbon />
      {/* Subpage Hero Banner */}
      <section className="relative h-64 sm:h-72 pt-16 flex items-center overflow-hidden bg-[#03172e] border-b border-sky-400/25">
        <SafeImage
          src={siteContent?.media?.activitiesBannerImage || IMAGES.heroSunset}
          alt={bannerTitle}
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div
          className={`absolute inset-0 ${
            isAr
              ? 'bg-gradient-to-l from-[#021327]/96 via-[#052344]/80 to-[#083562]/40'
              : 'bg-gradient-to-r from-[#021327]/96 via-[#052344]/80 to-[#083562]/40'
          }`}
        />

        <div className="relative z-10 max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-sky-100/80 mb-3">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-[#38bdf8] inline-flex items-center gap-1 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{isAr ? 'الرئيسية' : 'Home'}</span>
            </button>
            {activeCategoryMeta && (
              <>
                <span aria-hidden="true">/</span>
                <button
                  type="button"
                  onClick={() => handleCategoryChange('all')}
                  className="hover:text-[#38bdf8] cursor-pointer"
                >
                  {isAr ? 'الأنشطة' : 'Activities'}
                </button>
              </>
            )}
            <span aria-hidden="true">/</span>
            <span className="text-[#38bdf8] font-semibold">
              {activeCategoryMeta
                ? isAr
                  ? CATEGORY_TITLES[activeCategoryMeta.id].ar
                  : CATEGORY_TITLES[activeCategoryMeta.id].en
                : isAr
                  ? 'الأنشطة'
                  : 'Activities'}
            </span>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-xl border border-sky-300/25 text-[#fb923c] flex items-center justify-center shadow-[0_6px_18px_rgba(2,19,39,0.5)]">
              <BannerIcon className="w-7 h-7" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                {bannerTitle}
              </h1>
              <p className="text-sm text-sky-100/90 mt-0.5 max-w-2xl">
                {bannerSubtitle}
              </p>
            </div>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#f97316] via-[#fb923c] to-[#38bdf8]" />
      </section>

      {/* Main Elevated Glass Container */}
      <div className="-mt-10 relative z-20 max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="rounded-3xl erth-glass p-6 sm:p-8 space-y-6">
          {/* Header Bar */}
          {selectedCategory === 'all' ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-sky-900/10 dark:border-sky-300/18">
              <div>
                <h2 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
                  {isAr ? 'مجالات الأنشطة في النادي' : 'Club Activity Tracks'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-sky-100/70 mt-0.5">
                  {isAr
                    ? 'اضغط على أي مجال لاستعراض الأنشطة الفرعية والتفاصيل والتسجيل'
                    : 'Click any track to view sub-activities, details, and registration'}
                </p>
              </div>
              <div className="relative w-full sm:w-72 shrink-0">
                <Search
                  className={`w-4 h-4 text-slate-400 dark:text-sky-200/60 absolute top-3 ${
                    isAr ? 'left-3.5' : 'right-3.5'
                  }`}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isAr ? 'ابحث عن أي نشاط...' : 'Search any activity...'}
                  className={`w-full h-10 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8] ${
                    isAr ? 'pr-4 pl-10' : 'pl-4 pr-10'
                  }`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                    className={`absolute top-2.5 p-1 rounded-full text-slate-400 hover:text-[#f97316] cursor-pointer ${
                      isAr ? 'left-9' : 'right-9'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => handleCategoryChange('all')}
                className="text-xs font-semibold text-slate-600 dark:text-sky-100/80 hover:text-[#0284c7] dark:hover:text-[#38bdf8] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isAr ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
                <span>{isAr ? 'جميع مجالات الأنشطة' : 'All Activity Tracks'}</span>
              </button>
              <span className="text-xs text-slate-500 dark:text-sky-100/70 tabular-nums">
                <OdometerCounter value={filteredActivities.length} />{' '}
                {isAr ? 'أنشطة متاحة' : 'available activities'}
              </span>
            </div>
          )}

          {/* Step 0: 9 Category Cards Directory */}
          {showCategoryDirectory ? (
            <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" staggerDelay={0.04}>
              {ACTIVITY_CATEGORIES.map((cat, idx) => {
                const IconComp = CATEGORY_ICONS[cat.id];
                const count = activities.filter((a) => a.category === cat.id).length;

                return (
                  <StaggerItem key={cat.id}>
                    <SpotlightSurface
                      asButton
                      onClick={() => handleCategoryChange(cat.id)}
                      spotlightColor={idx % 2 === 0 ? 'rgba(249, 115, 22, 0.28)' : 'rgba(56, 189, 248, 0.28)'}
                      className="w-full h-full group rounded-xl erth-glass-subtle hover:border-[#f97316] dark:hover:border-[#fb923c] hover:text-[#f97316] dark:hover:text-[#fb923c] text-slate-700 dark:text-sky-100 p-6 flex items-center justify-between gap-4 text-start transition-colors cursor-pointer"
                    >
                      <div className="relative z-10 flex items-start gap-4 min-w-0">
                        <div className="w-12 h-12 rounded-xl erth-glass-subtle flex items-center justify-center shrink-0 text-slate-700 dark:text-sky-100 group-hover:text-[#f97316] dark:group-hover:text-[#fb923c] group-hover:border-[#f97316]/60 dark:group-hover:border-[#fb923c]/60 transition-colors">
                          <IconComp className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display font-bold text-base sm:text-lg text-[#08203a] dark:text-white group-hover:text-[#f97316] dark:group-hover:text-[#fb923c] transition-colors">
                            {isAr ? CATEGORY_TITLES[cat.id].ar : CATEGORY_TITLES[cat.id].en}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-sky-50/75 mt-1 line-clamp-2 leading-relaxed">
                            {isAr ? cat.description.ar : cat.description.en}
                          </p>
                          <span className="inline-block text-[11px] font-semibold text-[#0284c7] dark:text-[#38bdf8] mt-2 tabular-nums">
                            {isAr ? `${count} أنشطة` : `${count} activities`}
                          </span>
                        </div>
                      </div>
                      <ChevronNav className="relative z-10 w-5 h-5 text-slate-400 dark:text-sky-200/70 group-hover:text-[#f97316] dark:group-hover:text-[#fb923c] shrink-0 transition-colors" />
                    </SpotlightSurface>
                  </StaggerItem>
                );
              })}
            </StaggerGrid>
          ) : filteredActivities.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-slate-600 dark:text-sky-100/80 text-sm mb-4">
                {isAr
                  ? 'لا توجد أنشطة مطابقة للبحث الحالي.'
                  : 'No activities match your current search.'}
              </p>
              <motion.button
                type="button"
                whileTap={tactileTap}
                onClick={() => {
                  handleCategoryChange('all');
                  setSearchQuery('');
                }}
                className="px-5 py-2 rounded-full bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold shadow-[0_6px_20px_rgba(249,115,22,0.4)] cursor-pointer"
              >
                {isAr ? 'إعادة ضبط البحث' : 'Reset Search'}
              </motion.button>
            </div>
          ) : (
            /* Step 1: Sub-Activity Glass Cards (4 columns) */
            <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 py-2" staggerDelay={0.045}>
              {filteredActivities.map((act, idx) => {
                const IconComp = act.iconName
                  ? ACTIVITY_ICONS[act.iconName]
                  : CATEGORY_ICONS[act.category] || BookOpen;
                const catInfo = ACTIVITY_CATEGORIES.find((c) => c.id === act.category);
                const isEnrolled = enrolledActivityIds.includes(act.id);

                return (
                  <StaggerItem key={act.id}>
                    <SpotlightSurface
                      asButton
                      onClick={() => openActivityDetail(act)}
                      spotlightColor={idx % 2 === 0 ? 'rgba(249, 115, 22, 0.28)' : 'rgba(56, 189, 248, 0.28)'}
                      className="w-full h-full group rounded-xl erth-glass-subtle hover:border-[#f97316] dark:hover:border-[#fb923c] hover:text-[#f97316] dark:hover:text-[#fb923c] text-slate-700 dark:text-sky-100 p-6 flex flex-col items-center justify-between text-center transition-colors cursor-pointer"
                    >
                      <div className="relative z-10 flex flex-col items-center">
                        <div className="mb-4 text-slate-700 dark:text-sky-100 group-hover:text-[#f97316] dark:group-hover:text-[#fb923c] transition-colors">
                          <IconComp className="w-12 h-12 stroke-[1.75]" />
                        </div>

                        <h2 className="font-display font-bold text-lg text-[#08203a] dark:text-white group-hover:text-[#f97316] dark:group-hover:text-[#fb923c] transition-colors">
                          {isAr ? act.title.ar : act.title.en}
                        </h2>

                        <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-50/75 mt-2 leading-relaxed line-clamp-3">
                          {act.tagline
                            ? isAr
                              ? act.tagline.ar
                              : act.tagline.en
                            : isAr
                              ? act.description.ar
                              : act.description.en}
                        </p>

                        {(selectedCategory === 'all' || isEnrolled) && (
                          <div className="mt-3 text-[11px] font-semibold text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center gap-1.5 flex-wrap">
                            {catInfo && <span>{isAr ? catInfo.name.ar : catInfo.name.en}</span>}
                            {isEnrolled && (
                              <span className="text-emerald-600 dark:text-emerald-300">
                                · {isAr ? 'مسجل' : 'Enrolled'}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="relative z-10 mt-5 text-slate-400 dark:text-sky-200/70 group-hover:text-[#f97316] dark:group-hover:text-[#fb923c] transition-colors">
                        <ChevronNav className="w-5 h-5" />
                      </div>
                    </SpotlightSurface>
                  </StaggerItem>
                );
              })}
            </StaggerGrid>
          )}
        </div>
      </div>
    </div>
  );
};
