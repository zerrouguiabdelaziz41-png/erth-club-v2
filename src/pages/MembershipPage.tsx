import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  BadgeCheck,
  Calendar,
  Camera,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  Heart,
  HeartHandshake,
  Home,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  Send,
  Star,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ACTIVITY_CATEGORIES, IMAGES } from '../data/clubData';
import { BilingualText, Language, PageId } from '../types';
import { ErthLogo } from '../components/ErthLogo';
import { SafeImage } from '../components/SafeImage';
import {
  GlassModal,
  NoticeBanner,
  RevealBlock,
  StaggerGrid,
  StaggerItem,
  tactileTap,
} from '../components/MotionPrimitives';
import {
  OrbitalLoader,
  SpotlightSurface,
  StrokeCheckmark,
  TideProgressBar,
} from '../components/UiMoments';

interface MembershipPageProps {
  language: Language;
  onNavigate: (page: PageId) => void;
  onOpenSignIn?: () => void;
  onSubmitMembershipApplication: (applicant: {
    fullName: string;
    email: string;
    password: string;
    phone: string;
    age: string;
    committee: BilingualText;
    bio?: string;
    avatarDataUrl?: string;
  }) => Promise<{
    ok: boolean;
    needsEmailConfirmation?: boolean;
    errorAr?: string;
    errorEn?: string;
  }> | {
    ok: boolean;
    needsEmailConfirmation?: boolean;
    errorAr?: string;
    errorEn?: string;
  };
}

const AGE_OPTIONS = Array.from({ length: 28 }, (_, i) => String(18 + i));

export const MembershipPage: React.FC<MembershipPageProps> = ({
  language,
  onNavigate,
  onOpenSignIn,
  onSubmitMembershipApplication,
}) => {
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [committee, setCommittee] = useState('');
  const [bio, setBio] = useState('');
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null);
  const [avatarFileName, setAvatarFileName] = useState<string>('');
  const [dragOver, setDragOver] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [joined, setJoined] = useState(false);
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isAr = language === 'ar';

  const checklist = [
    { ok: fullName.trim().length > 0, ar: 'الاسم الكامل', en: 'Full name' },
    { ok: phone.trim().length > 0, ar: 'الهاتف', en: 'Phone' },
    { ok: age.length > 0, ar: 'العمر', en: 'Age' },
    { ok: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()), ar: 'البريد', en: 'Email' },
    { ok: password.length >= 6 && password === confirmPassword, ar: 'كلمة المرور', en: 'Password' },
    { ok: acceptedTerms, ar: 'الشروط', en: 'Terms' },
  ];
  const completedCount = checklist.filter((c) => c.ok).length;

  const handleFileSelected = (file: File | undefined | null) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
      setError(
        isAr
          ? 'يرجى اختيار صورة بصيغة PNG أو JPG فقط.'
          : 'Please upload a PNG or JPG image only.'
      );
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError(
        isAr
          ? 'الحد الأقصى لحجم الصورة الشخصية هو 2MB.'
          : 'Maximum allowed image size is 2MB.'
      );
      return;
    }
    setError('');
    setAvatarFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !age || !phone.trim() || !email.trim() || !password) {
      setError(
        isAr
          ? 'يرجى تعبئة الحقول المطلوبة: الاسم الكامل، العمر، رقم الهاتف، البريد الإلكتروني، وكلمة المرور.'
          : 'Please fill in all required fields: full name, age, phone, email, and password.'
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(
        isAr
          ? 'يرجى إدخال بريد إلكتروني صحيح.'
          : 'Please enter a valid email address.'
      );
      return;
    }
    if (password.length < 6) {
      setError(
        isAr
          ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.'
          : 'Password must be at least 6 characters long.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setError(
        isAr
          ? 'كلمتا المرور غير متطابقتين.'
          : 'Password and confirmation do not match.'
      );
      return;
    }
    if (!acceptedTerms) {
      setError(
        isAr
          ? 'يرجى الموافقة على الشروط والأحكام وسياسة الخصوصية لإرسال الطلب.'
          : 'Please agree to the terms, conditions, and privacy policy to continue.'
      );
      return;
    }

    setError('');
    setSubmitting(true);
    const chosenCategory =
      ACTIVITY_CATEGORIES.find((c) => c.name.ar === committee || c.name.en === committee) ||
      ACTIVITY_CATEGORIES[0];

    const result = await onSubmitMembershipApplication({
      fullName: fullName.trim(),
      email: email.trim(),
      password,
      phone: phone.trim(),
      age,
      committee: {
        ar: `اللجنة ال${chosenCategory.name.ar}`,
        en: `${chosenCategory.name.en} Committee`,
      },
      bio: bio.trim() || undefined,
    });

    if (!result.ok) {
      setSubmitting(false);
      setError(
        isAr
          ? result.errorAr || 'تعذر إرسال طلب الانضمام.'
          : result.errorEn || 'Could not submit application.'
      );
      return;
    }

    setNeedsEmailConfirm(Boolean(result.needsEmailConfirmation));
    window.setTimeout(() => {
      setSubmitting(false);
      setJoined(true);
      setFullName('');
      setAge('');
      setPhone('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setCommittee('');
      setBio('');
      setAvatarDataUrl(null);
      setAvatarFileName('');
    }, 260);
  };

  const conditions = [
    {
      icon: GraduationCap,
      ar: 'الاهتمام بالمجالات الإبداعية والتطويرية',
      en: 'Interest in creative and developmental fields',
    },
    {
      icon: Heart,
      ar: 'الالتزام بقيم النادي وأهدافه',
      en: 'Commitment to club values and goals',
    },
    {
      icon: User,
      ar: 'أن يكون المتقدم من الفئة العمرية المستهدفة (18 - 45 سنة)',
      en: 'Applicant falls within target age group (18 - 45 years)',
    },
    {
      icon: FileText,
      ar: 'تقديم طلب الانضمام عبر الموقع الإلكتروني',
      en: 'Submit membership request via the website',
    },
  ];

  const benefits = [
    {
      icon: Calendar,
      ar: 'المشاركة في الفعاليات والأنشطة',
      en: 'Join events & activities',
    },
    {
      icon: Award,
      ar: 'الحصول على دورات وورش عمل',
      en: 'Access courses & workshops',
    },
    {
      icon: Users,
      ar: 'التواصل مع خبراء ومختصين',
      en: 'Connect with mentors',
    },
    {
      icon: HeartHandshake,
      ar: 'فرص التطوع والمبادرات',
      en: 'Volunteer & initiatives',
    },
    {
      icon: BadgeCheck,
      ar: 'شهادات معتمدة عند المشاركة',
      en: 'Verified certificates',
    },
  ];

  return (
    <div className="pb-12">
      {/* Subpage Hero Banner */}
      <section className="relative h-64 sm:h-72 pt-16 flex items-center overflow-hidden bg-[#03172e] border-b border-sky-400/25">
        <SafeImage
          src={IMAGES.heroSunset}
          alt={isAr ? 'العضوية والانضمام — نادي إرث' : 'Erth Club Membership'}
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
          <div className="flex items-center gap-2 text-xs text-sky-100/80 mb-3">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-[#38bdf8] inline-flex items-center gap-1 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{isAr ? 'الرئيسية' : 'Home'}</span>
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-[#38bdf8] font-semibold">
              {isAr ? 'العضوية والانضمام' : 'Membership & Joining'}
            </span>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-white/10 backdrop-blur-xl border border-sky-300/25 text-[#fb923c] flex items-center justify-center shrink-0 shadow-[0_6px_18px_rgba(2,18,38,0.45)]">
              <Users className="w-7 h-7" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-white">
                {isAr ? 'العضوية والانضمام' : 'Membership & Joining'}
              </h1>
              <p className="text-sm text-sky-100/90 mt-1">
                {isAr
                  ? 'كن جزءاً من مجتمعنا الإبداعي .. وانضم إلى نادي إرث'
                  : 'Become part of our creative community .. and join Erth Club'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Two-Column Membership Layout */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Right Column (RTL Start): Registration Form */}
          <div className="lg:col-span-6 rounded-3xl erth-glass p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-start gap-3 pb-4 border-b border-sky-900/10 dark:border-sky-300/18 mb-5">
                <div className="w-10 h-10 rounded-xl bg-orange-500/12 dark:bg-white/10 border border-orange-500/30 dark:border-sky-300/25 text-[#f97316] dark:text-[#fb923c] flex items-center justify-center shrink-0 mt-0.5">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display font-extrabold text-xl text-[#08203a] dark:text-white">
                    {isAr ? 'استمارة التسجيل' : 'Registration Form'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/75 mt-1">
                    {isAr
                      ? 'يرجى تعبئة البيانات التالية بدقة، وسيتم إرسال طلبك إلى إدارة النادي لمراجعته والموافقة عليه.'
                      : 'Please fill out your details accurately; your request will be reviewed by club management.'}
                  </p>
                </div>
              </div>

              <NoticeBanner show={joined} variant="success" className="mb-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span>
                    {needsEmailConfirm
                      ? isAr
                        ? 'تم إنشاء حسابك وإرسال طلب الانضمام بنجاح. يرجى فتح بريدك الإلكتروني وتأكيد الحساب عبر الرابط المرسل قبل تسجيل الدخول.'
                        : 'Account and application created! Please check your email and confirm your address using the link sent before signing in.'
                      : isAr
                        ? 'تم استلام طلب الانضمام بنجاح — طلبك قيد مراجعة إدارة النادي. لن يتم تفعيل لوحة العضو إلا بعد الموافقة.'
                        : 'Application received! Your request is pending club management review before Member Dashboard access is granted.'}
                  </span>
                  <button
                    type="button"
                    onClick={() => (onOpenSignIn ? onOpenSignIn() : onNavigate('account'))}
                    className="text-xs font-bold underline cursor-pointer whitespace-nowrap"
                  >
                    {isAr ? 'تسجيل الدخول لمتابعة حالة الطلب' : 'Sign in to check application status'}
                  </button>
                </div>
              </NoticeBanner>

              <NoticeBanner show={Boolean(error)} variant="error" className="mb-5">
                {error}
              </NoticeBanner>

              {/* Live Membership Readiness Meter */}
              <div className="mb-5 rounded-xl erth-glass-subtle p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-sky-100/80 tabular-nums">
                  <span>{isAr ? 'تقدم تعبئة الاستمارة' : 'Application readiness'}</span>
                  <span className="text-[#f97316] dark:text-[#fb923c] font-bold">
                    {completedCount}/{checklist.length}
                  </span>
                </div>
                <TideProgressBar value={completedCount} max={checklist.length} heightClass="h-1.5" />
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5">
                  {checklist.map((item) => (
                    <span
                      key={item.en}
                      className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-sky-100/80"
                    >
                      <StrokeCheckmark checked={item.ok} size={15} />
                      <span>{isAr ? item.ar : item.en}</span>
                    </span>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  {/* Right sub-column (RTL): Full Name, Phone, Interests */}
                  <div className="space-y-4">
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
                        <Phone className="w-3.5 h-3.5 text-[#f97316] dark:text-[#fb923c]" />
                        <span>{isAr ? 'رقم الهاتف *' : 'Phone Number *'}</span>
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={isAr ? 'أدخل رقم هاتفك' : 'Enter your phone number'}
                        className="w-full h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                      />
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                        <Star className="w-3.5 h-3.5 text-[#f97316] dark:text-[#fb923c]" />
                        <span>{isAr ? 'التخصصات / الاهتمامات' : 'Specialties / Interests'}</span>
                      </label>
                      <select
                        value={committee}
                        onChange={(e) => setCommittee(e.target.value)}
                        className="w-full h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                      >
                        <option value="">{isAr ? 'اختر اهتماماتك' : 'Select your interests'}</option>
                        {ACTIVITY_CATEGORIES.map((cat) => (
                          <option key={cat.id} value={isAr ? cat.name.ar : cat.name.en}>
                            {isAr ? cat.name.ar : cat.name.en}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Left sub-column (RTL): Age, Email, Personal Photo Upload */}
                  <div className="space-y-4">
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
                        <option value="">{isAr ? 'اختر عمرك' : 'Select your age'}</option>
                        {AGE_OPTIONS.map((yr) => (
                          <option key={yr} value={yr}>
                            {isAr ? `${yr} سنة` : `${yr} years`}
                          </option>
                        ))}
                      </select>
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
                        placeholder={isAr ? 'أدخل بريدك الإلكتروني' : 'Enter your email address'}
                        className="w-full h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                      />
                    </div>

                    <div>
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
                        className={`rounded-xl border border-dashed px-3 py-3 text-center transition-all cursor-pointer ${
                          dragOver
                            ? 'border-[#f97316] bg-orange-500/15 scale-[1.01]'
                            : 'border-sky-900/20 dark:border-sky-300/25 bg-white/60 dark:bg-[#021327]/45 hover:border-[#f97316] dark:hover:border-[#fb923c]'
                        }`}
                      >
                        {avatarDataUrl ? (
                          <div className="flex items-center justify-center gap-3">
                            <img
                              src={avatarDataUrl}
                              alt={avatarFileName || 'Preview'}
                              className="w-11 h-11 rounded-full object-cover border border-[#f97316]"
                            />
                            <div className="text-start min-w-0">
                              <div className="text-xs font-semibold text-[#08203a] dark:text-white truncate max-w-[140px]">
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
                          <div className="flex flex-col items-center gap-1">
                            <div className="w-9 h-9 rounded-full bg-sky-500/15 dark:bg-white/10 border border-sky-500/30 dark:border-sky-300/25 flex items-center justify-center text-[#0284c7] dark:text-[#38bdf8]">
                              <User className="w-4 h-4" />
                            </div>
                            <span className="text-xs font-semibold text-slate-700 dark:text-sky-50">
                              {isAr ? 'اضغط لرفع الصورة أو اسحبها هنا' : 'Click to upload or drag & drop'}
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-sky-100/60">
                              {isAr
                                ? 'الصيغ المقبولة: PNG, JPG | الحد الأقصى للحجم: 2MB'
                                : 'Accepted: PNG, JPG | Max size: 2MB'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Account Login Credentials for Status Tracking & Post-Approval Access */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#f97316] dark:text-[#fb923c]" />
                      <span>{isAr ? 'كلمة المرور (6 أحرف+) *' : 'Password (6+ chars) *'}</span>
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full h-11 px-4 pe-10 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute end-2.5 p-1 text-slate-500 dark:text-sky-200/70 hover:text-[#08203a] dark:hover:text-white cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#f97316] dark:text-[#fb923c]" />
                      <span>{isAr ? 'تأكيد كلمة المرور *' : 'Confirm Password *'}</span>
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full h-11 px-4 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                    />
                  </div>
                </div>

                {/* Short Bio (Optional) */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-[#f97316] dark:text-[#fb923c]" />
                    <span>{isAr ? 'نبذة مختصرة عنك (اختياري)' : 'Short Bio (Optional)'}</span>
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder={
                      isAr
                        ? 'اكتب نبذة قصيرة عن نفسك، مهاراتك أو أي معلومات إضافية ترغب بمشاركتها.'
                        : 'Write a brief note about yourself, your skills, or interests.'
                    }
                    className="w-full p-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                  />
                </div>

                {/* Terms Agreement */}
                <div className="flex items-center justify-end gap-2 text-xs text-slate-600 dark:text-sky-100/75">
                  <input
                    id="membership-terms"
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#f97316] cursor-pointer"
                  />
                  <label htmlFor="membership-terms" className="cursor-pointer">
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

                <motion.button
                  type="submit"
                  disabled={submitting}
                  whileTap={submitting ? undefined : tactileTap}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(249,115,22,0.4)] transition-all cursor-pointer disabled:opacity-80"
                >
                  {submitting ? (
                    <>
                      <OrbitalLoader size={17} />
                      <span>{isAr ? 'جارٍ إرسال الطلب...' : 'Submitting application...'}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>{isAr ? 'إرسال الطلب' : 'Submit Application'}</span>
                    </>
                  )}
                </motion.button>
              </form>
            </div>
          </div>

          {/* Left Column (RTL End): Conditions + Benefits + Promotional Banner */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            {/* Membership Conditions Card */}
            <RevealBlock className="rounded-3xl erth-glass p-6">
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-orange-500/12 dark:bg-white/10 border border-orange-500/30 dark:border-sky-300/25 text-[#f97316] dark:text-[#fb923c] flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display font-extrabold text-xl text-[#08203a] dark:text-white">
                    {isAr ? 'شروط الانضمام' : 'Membership Conditions'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/75 mt-0.5">
                    {isAr
                      ? 'للانضمام إلى نادي إرث، يرجى استيفاء الشروط التالية:'
                      : 'To join Erth Club, please meet the following requirements:'}
                  </p>
                </div>
              </div>

              <StaggerGrid className="grid grid-cols-2 sm:grid-cols-4 gap-3" staggerDelay={0.045}>
                {conditions.map((cond, idx) => {
                  const Icon = cond.icon;
                  return (
                    <StaggerItem key={idx}>
                      <SpotlightSurface
                        spotlightColor="rgba(249, 115, 22, 0.14)"
                        className="h-full rounded-2xl erth-glass-subtle erth-interactive-card px-3 py-4 flex flex-col items-center justify-center text-center gap-2.5"
                      >
                        <Icon className="relative z-10 w-6 h-6 text-[#f97316] dark:text-[#fb923c]" />
                        <p className="relative z-10 text-xs font-semibold text-slate-800 dark:text-sky-50 leading-relaxed">
                          {isAr ? cond.ar : cond.en}
                        </p>
                      </SpotlightSurface>
                    </StaggerItem>
                  );
                })}
              </StaggerGrid>
            </RevealBlock>

            {/* Membership Benefits + Bottom Promotional Banner Card */}
            <RevealBlock delay={0.08} className="rounded-3xl erth-glass p-6 flex-1 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/12 dark:bg-white/10 border border-orange-500/30 dark:border-sky-300/25 text-[#f97316] dark:text-[#fb923c] flex items-center justify-center shrink-0">
                    <Star className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display font-extrabold text-xl text-[#08203a] dark:text-white">
                      {isAr ? 'مميزات العضوية' : 'Membership Benefits'}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/75 mt-0.5">
                      {isAr
                        ? 'بعد انضمامك إلى النادي ستحصل على العديد من المميزات:'
                        : 'Once you join Erth Club, you gain access to key benefits:'}
                    </p>
                  </div>
                </div>

                <StaggerGrid className="grid grid-cols-2 sm:grid-cols-5 gap-2.5" staggerDelay={0.04}>
                  {benefits.map((benefit, idx) => {
                    const Icon = benefit.icon;
                    return (
                      <StaggerItem key={idx}>
                        <SpotlightSurface
                          spotlightColor="rgba(56, 189, 248, 0.14)"
                          className="h-full rounded-2xl erth-glass-subtle erth-interactive-card px-2.5 py-4 flex flex-col items-center justify-center text-center gap-2.5"
                        >
                          <div className="relative z-10 w-10 h-10 rounded-full border border-orange-500/40 dark:border-[#fb923c]/40 bg-orange-500/10 dark:bg-white/10 text-[#f97316] dark:text-[#fb923c] flex items-center justify-center shadow-[0_0_16px_rgba(249,115,22,0.2)]">
                            <Icon className="w-5 h-5" />
                          </div>
                          <p className="relative z-10 text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-sky-50 leading-snug">
                            {isAr ? benefit.ar : benefit.en}
                          </p>
                        </SpotlightSurface>
                      </StaggerItem>
                    );
                  })}
                </StaggerGrid>
              </div>

              {/* Bottom Promotional Banner */}
              <div className="relative rounded-2xl overflow-hidden border border-sky-900/15 dark:border-sky-300/25 h-36 sm:h-40 flex items-center px-6 bg-[#03172e]">
                <SafeImage
                  src={IMAGES.outdoorTeam}
                  alt={isAr ? 'معاً .. نصنع فرقاً' : 'Together .. Making a Difference'}
                  className="absolute inset-0 w-full h-full object-cover opacity-80"
                />
                <div
                  className={`absolute inset-0 ${
                    isAr
                      ? 'bg-gradient-to-l from-[#021327]/95 via-[#052344]/80 to-[#083562]/35'
                      : 'bg-gradient-to-r from-[#021327]/95 via-[#052344]/80 to-[#083562]/35'
                  }`}
                />
                <div className="relative z-10 flex items-center gap-4">
                  <ErthLogo size="md" className="shrink-0" />
                  <div>
                    <h3 className="font-display font-extrabold text-xl sm:text-2xl text-white">
                      {isAr ? 'معاً .. ' : 'Together .. '}
                      <span className="text-[#fb923c]">
                        {isAr ? 'نصنع فرقاً' : 'We Make a Difference'}
                      </span>
                    </h3>
                    <p className="text-xs sm:text-sm text-sky-100/90 mt-1">
                      {isAr
                        ? 'انضم إلينا وكن جزءاً من رحلة الإبداع والتغيير'
                        : 'Join us and be part of a journey of creativity and positive change'}
                    </p>
                  </div>
                </div>
              </div>
            </RevealBlock>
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
            ? 'يلتزم نادي إرث بحماية بيانات الأعضاء واستخدامها حصراً لأغراض التسجيل، التنسيق الإداري، وإصدار شهادات المشاركة المعتمدة. يشترط الالتزام بمدونة السلوك الشبابي واحترام قيم العمل التطوعي والتعاون داخل جميع أنشطة النادي.'
            : 'Erth Club safeguards member data strictly for registration, administrative coordination, and certified participation records. Members agree to uphold the youth code of conduct and collaborative values across all activities.'}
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
};
