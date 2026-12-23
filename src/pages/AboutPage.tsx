import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Home,
  Mail,
  MapPin,
  Phone,
  Play,
  Quote,
  Star,
  Target,
  Users,
  X,
} from 'lucide-react';
import { BOARD_MEMBERS, CLUB_CONTACT_INFO, IMAGES } from '../data/clubData';
import { BoardMember, ClubMemberRecord, Language, PageId, SiteContentConfig } from '../types';
import { AvatarIllustration, ErthLogo } from '../components/ErthLogo';
import { SafeImage } from '../components/SafeImage';
import {
  ERTH_EASE,
  GlassModal,
  RevealBlock,
  tactileTap,
} from '../components/MotionPrimitives';
import {
  CopyButton,
  OdometerCounter,
  ScrollProgressRibbon,
  SpotlightSurface,
} from '../components/UiMoments';

interface AboutPageProps {
  language: Language;
  members?: ClubMemberRecord[];
  activitiesCount?: number;
  siteContent?: SiteContentConfig;
  onNavigate: (page: PageId) => void;
}

const GALLERY_IMAGES = [
  { src: IMAGES.clubBuilding, ar: 'مقر نادي إرث', en: 'Erth Club Headquarters' },
  { src: IMAGES.workshopSeminar, ar: 'ورش العمل والاجتماعات', en: 'Workshops & Seminars' },
  { src: IMAGES.techAward, ar: 'تكريم الفائزين في المسابقات', en: 'Competition Awards' },
  { src: IMAGES.outdoorTeam, ar: 'لقاءات الحوار المفتوح', en: 'Outdoor Dialogue Sessions' },
];

export const AboutPage: React.FC<AboutPageProps> = ({
  language,
  members = [],
  activitiesCount = 0,
  siteContent,
  onNavigate,
}) => {
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showAllMembers, setShowAllMembers] = useState(false);
  const [selectedMember, setSelectedMember] = useState<BoardMember | null>(null);

  const isAr = language === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;
  const contactLocation = siteContent?.contactLocation || CLUB_CONTACT_INFO.location;
  const contactHours = siteContent?.contactHours || CLUB_CONTACT_INFO.hours;
  const contactPhone = siteContent?.contactPhone || CLUB_CONTACT_INFO.phone;
  const contactEmail = siteContent?.contactEmail || CLUB_CONTACT_INFO.email;

  const leadershipList: BoardMember[] = [
    ...BOARD_MEMBERS,
    ...members
      .filter((m) => m.role === 'admin' || m.role === 'supervisor')
      .map((m) => ({
        id: m.id,
        name: m.name,
        role:
          m.role === 'admin'
            ? { ar: 'إدارة النادي', en: 'Club Administration' }
            : { ar: `مشرف — ${m.committee.ar}`, en: `Supervisor — ${m.committee.en}` },
        gender: m.gender,
        bio: {
          ar: m.bio || m.committee.ar,
          en: m.bio || m.committee.en,
        },
      })),
  ];

  const aboutBannerSrc = siteContent?.media?.aboutBannerImage || IMAGES.heroSunset;
  const aboutShowcaseSrc = siteContent?.media?.aboutShowcaseImage || IMAGES.outdoorTeam;
  const galleryList = [
    { src: siteContent?.media?.contactBannerImage || IMAGES.clubBuilding, ar: 'مقر نادي إرث', en: 'Erth Club Headquarters' },
    GALLERY_IMAGES[1],
    GALLERY_IMAGES[2],
    { src: aboutShowcaseSrc, ar: 'لقاءات الحوار المفتوح', en: 'Outdoor Dialogue Sessions' },
  ];

  return (
    <div className="pb-10">
      <ScrollProgressRibbon />
      {/* Subpage Banner */}
      <section className="relative h-64 sm:h-72 pt-16 flex items-center overflow-hidden bg-[#03172e] border-b border-sky-400/25">
        <SafeImage
          src={aboutBannerSrc}
          alt={isAr ? 'عن نادي إرث' : 'About Erth Club'}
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
            <span className="text-[#38bdf8] font-semibold">{isAr ? 'عن النادي' : 'About Us'}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur-xl border border-sky-300/25 text-[#fb923c] flex items-center justify-center shadow-[0_6px_18px_rgba(2,19,39,0.5)]">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                {isAr ? 'عن النادي' : 'About Erth Club'}
              </h1>
              <p className="text-sm text-sky-100/90 mt-0.5">
                {isAr ? 'نادي إرث .. مساحة تصنع الفرق' : 'Erth Club .. A Space That Makes a Difference'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        {/* Top 3-Column Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Vision, Mission, Goals */}
          <RevealBlock delay={0.03} className="lg:col-span-4 space-y-4 flex flex-col">
            <SpotlightSurface
              spotlightColor="rgba(249, 115, 22, 0.14)"
              className="rounded-2xl erth-glass erth-interactive-card p-5 flex-1"
            >
              <div className="relative z-10 flex items-center gap-2.5 mb-2">
                <Eye className="w-5 h-5 text-[#f97316] dark:text-[#fb923c]" />
                <h2 className="font-display font-bold text-base text-[#08203a] dark:text-white">
                  {isAr ? 'الرؤية' : 'Vision'}
                </h2>
              </div>
              <p className="relative z-10 text-sm text-slate-600 dark:text-sky-50/85 leading-relaxed">
                {(isAr ? siteContent?.aboutVision.ar : siteContent?.aboutVision.en) ||
                  (isAr
                    ? 'أن نكون منارة شبابية رائدة في صناعة جيل مبدع وقادر على المساهمة في بناء مجتمع أكثر تميزاً.'
                    : 'To be a leading youth beacon shaping a creative generation capable of building a thriving society.')}
              </p>
            </SpotlightSurface>

            <SpotlightSurface
              spotlightColor="rgba(56, 189, 248, 0.14)"
              className="rounded-2xl erth-glass erth-interactive-card p-5 flex-1"
            >
              <div className="relative z-10 flex items-center gap-2.5 mb-2">
                <Target className="w-5 h-5 text-[#f97316] dark:text-[#fb923c]" />
                <h2 className="font-display font-bold text-base text-[#08203a] dark:text-white">
                  {isAr ? 'الرسالة' : 'Mission'}
                </h2>
              </div>
              <p className="relative z-10 text-sm text-slate-600 dark:text-sky-50/85 leading-relaxed">
                {(isAr ? siteContent?.aboutMission.ar : siteContent?.aboutMission.en) ||
                  (isAr
                    ? 'تمكين الشباب وتطوير مهاراتهم من خلال برامج ومبادرات نوعية في مجالات الإبداع والثقافة والابتكار.'
                    : 'Empowering youth and developing their capabilities through quality initiatives in creativity, culture, and innovation.')}
              </p>
            </SpotlightSurface>

            <SpotlightSurface
              spotlightColor="rgba(249, 115, 22, 0.14)"
              className="rounded-2xl erth-glass erth-interactive-card p-5 flex-1"
            >
              <div className="relative z-10 flex items-center gap-2.5 mb-2.5">
                <BarChart3 className="w-5 h-5 text-[#f97316] dark:text-[#fb923c]" />
                <h2 className="font-display font-bold text-base text-[#08203a] dark:text-white">
                  {isAr ? 'الأهداف' : 'Objectives'}
                </h2>
              </div>
              <ul className="relative z-10 space-y-1.5 text-sm text-slate-600 dark:text-sky-50/85">
                <li className="flex items-center gap-2">
                  <span className="text-[#f97316] dark:text-[#fb923c] font-bold">·</span>
                  <span>{isAr ? 'تنمية مهارات الشباب ورفع قدراتهم.' : 'Develop youth skills and leadership capacity.'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#f97316] dark:text-[#fb923c] font-bold">·</span>
                  <span>{isAr ? 'إتاحة فرص الإبداع والتميز.' : 'Provide opportunities for creativity and excellence.'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#f97316] dark:text-[#fb923c] font-bold">·</span>
                  <span>{isAr ? 'بناء شبكة علاقات وشراكات مجتمعية.' : 'Build meaningful community networks and partnerships.'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#f97316] dark:text-[#fb923c] font-bold">·</span>
                  <span>{isAr ? 'المساهمة في خدمة المجتمع.' : 'Contribute actively to community service.'}</span>
                </li>
              </ul>
            </SpotlightSurface>
          </RevealBlock>

          {/* Historical Overview & Quote */}
          <RevealBlock delay={0.08} className="lg:col-span-4 rounded-2xl erth-glass p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <FileText className="w-5 h-5 text-[#f97316] dark:text-[#fb923c]" />
                <h2 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
                  {isAr ? 'نبذة تاريخية عن النادي' : 'Historical Overview'}
                </h2>
              </div>

              <p className="text-sm text-slate-600 dark:text-sky-50/85 leading-loose">
                {(isAr ? siteContent?.aboutHistory?.ar : siteContent?.aboutHistory?.en) ||
                  (isAr
                    ? 'تأسس نادي إرث في عام 2026م، كمنصة شبابية تهدف إلى صقل المواهب وتنمية القدرات، وتعزيز قيم الإبداع والتواصل والبناء. ومنذ انطلاقته، سعى النادي إلى تقديم برامج نوعية ومبادرات مبتكرة أسهمت في تأهيل الشباب وتمكينهم ليكونوا عناصر فاعلة في مجتمعهم.'
                    : 'Erth Club was founded in 2026 as a youth platform dedicated to cultivating talent, strengthening skills, and fostering creativity, connection, and purposeful action across the community.')}
              </p>
            </div>

            <div className="mt-6 rounded-xl border border-orange-500/40 bg-orange-500/10 dark:bg-orange-400/10 backdrop-blur-md p-5 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
              <Quote className="w-6 h-6 text-[#f97316] dark:text-[#fb923c] mx-auto mb-2" />
              <p className="font-display font-bold text-base sm:text-lg text-[#9a3412] dark:text-orange-100 leading-relaxed">
                {(isAr ? siteContent?.aboutQuote?.ar : siteContent?.aboutQuote?.en) ||
                  (isAr
                    ? '«من فكرة صغيرة .. بدأ الحلم، ليصبح واقعاً يصنع الفرق»'
                    : '"From a small idea .. the dream began, becoming a reality that makes a difference"')}
              </p>
            </div>
          </RevealBlock>

          {/* Club HQ Showcase + Stats */}
          <RevealBlock delay={0.13} className="lg:col-span-4 rounded-2xl erth-glass p-5 flex flex-col justify-between">
            <div className="grid grid-cols-12 gap-3">
              {/* Main HQ Image with crossfade */}
              <div className="col-span-8 relative rounded-xl overflow-hidden h-52 bg-[#03172e] border border-sky-300/20">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activePhotoIdx}
                    initial={{ opacity: 0.3, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.2 }}
                    transition={{ duration: 0.35, ease: ERTH_EASE }}
                    className="w-full h-full"
                  >
                    <SafeImage
                      src={galleryList[activePhotoIdx].src}
                      alt={isAr ? galleryList[activePhotoIdx].ar : galleryList[activePhotoIdx].en}
                      className="w-full h-full object-cover"
                    />
                  </motion.div>
                </AnimatePresence>
                <div className="absolute inset-0 bg-gradient-to-t from-[#021327]/85 via-transparent to-[#021327]/45 pointer-events-none" />

                <div className="absolute top-2.5 right-2.5">
                  <ErthLogo size="sm" />
                </div>

                {/* Prev / Next arrows */}
                <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
                  <motion.button
                    type="button"
                    whileTap={tactileTap}
                    aria-label="Previous photo"
                    onClick={() =>
                      setActivePhotoIdx(
                        (prev) => (prev - 1 + GALLERY_IMAGES.length) % GALLERY_IMAGES.length
                      )
                    }
                    className="w-7 h-7 rounded-full bg-black/50 backdrop-blur-md text-white hover:bg-[#f97316] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={tactileTap}
                    aria-label="Next photo"
                    onClick={() =>
                      setActivePhotoIdx((prev) => (prev + 1) % GALLERY_IMAGES.length)
                    }
                    className="w-7 h-7 rounded-full bg-black/50 backdrop-blur-md text-white hover:bg-[#f97316] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </motion.button>
                </div>

                <motion.button
                  type="button"
                  whileTap={tactileTap}
                  onClick={() => setLightboxOpen(true)}
                  className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-[#f97316] hover:bg-[#fb923c] text-white text-xs font-bold shadow-[0_6px_18px_rgba(249,115,22,0.45)] cursor-pointer transition-colors"
                >
                  {isAr ? 'معرض الصور' : 'Photo Gallery'}
                </motion.button>
              </div>

              {/* 3 Side Thumbnails */}
              <div className="col-span-4 flex flex-col gap-2">
                {GALLERY_IMAGES.slice(1, 4).map((img, i) => {
                  const realIdx = i + 1;
                  return (
                    <motion.button
                      key={img.ar}
                      type="button"
                      whileTap={tactileTap}
                      onClick={() => setActivePhotoIdx(realIdx)}
                      className={`relative rounded-lg overflow-hidden flex-1 border transition-all cursor-pointer ${
                        activePhotoIdx === realIdx
                          ? 'border-[#f97316] ring-1 ring-[#f97316]'
                          : 'border-sky-900/15 dark:border-sky-300/20 opacity-85 hover:opacity-100'
                      }`}
                    >
                      <SafeImage
                        src={img.src}
                        alt={isAr ? img.ar : img.en}
                        className="w-full h-full object-cover"
                      />
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Club Metrics Strip */}
            <div className="grid grid-cols-3 gap-3 my-4 pt-4 border-t border-sky-900/10 dark:border-sky-300/18 text-center tabular-nums">
              <div className="flex flex-col items-center">
                <Star className="w-5 h-5 text-[#f97316] dark:text-[#fb923c] mb-1" />
                <div className="font-display font-extrabold text-lg text-[#08203a] dark:text-white">
                  <OdometerCounter value={2026} />
                </div>
                <div className="text-[11px] text-slate-500 dark:text-sky-100/65">
                  {isAr ? 'سنة التأسيس' : 'Founded Year'}
                </div>
              </div>
              <div className="flex flex-col items-center">
                <Calendar className="w-5 h-5 text-[#f97316] dark:text-[#fb923c] mb-1" />
                <div className="font-display font-extrabold text-lg text-[#08203a] dark:text-white">
                  <OdometerCounter value={activitiesCount} />
                </div>
                <div className="text-[11px] text-slate-500 dark:text-sky-100/65">
                  {isAr ? 'برنامج ونشاط' : 'Club Programs'}
                </div>
              </div>
              <div className="flex flex-col items-center">
                <Users className="w-5 h-5 text-[#0284c7] dark:text-[#38bdf8] mb-1" />
                <div className="font-display font-extrabold text-lg text-[#08203a] dark:text-white">
                  <OdometerCounter value={members.length} />
                </div>
                <div className="text-[11px] text-slate-500 dark:text-sky-100/65">
                  {isAr ? 'عضو مسجل' : 'Registered Members'}
                </div>
              </div>
            </div>

            <div>
              <motion.button
                type="button"
                whileTap={tactileTap}
                onClick={() => onNavigate('activities')}
                className="px-5 py-2 rounded-full border border-[#f97316]/70 dark:border-[#fb923c]/55 erth-glass-subtle text-[#08203a] dark:text-white hover:bg-[#f97316] hover:text-white hover:border-[#f97316] text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>{isAr ? 'اكتشف المزيد' : 'Discover More'}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </motion.button>
            </div>
          </RevealBlock>
        </div>

        {/* Bottom 2-Column Row: Board & Supervisors | Club Photos & Info */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Board & Supervisors */}
          <RevealBlock delay={0.05} className="lg:col-span-7 rounded-2xl erth-glass p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-[#f97316] dark:text-[#fb923c]" />
                <h2 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
                  {isAr ? 'أعضاء الإدارة والمشرفون' : 'Board & Supervisors'}
                </h2>
              </div>
              {leadershipList.length > 0 && (
                <motion.button
                  type="button"
                  whileTap={tactileTap}
                  onClick={() => setShowAllMembers((prev) => !prev)}
                  className="text-xs font-semibold text-slate-600 dark:text-sky-100/75 hover:text-[#0284c7] dark:hover:text-[#38bdf8] inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>
                    {showAllMembers
                      ? isAr
                        ? 'إخفاء التفاصيل'
                        : 'Compact View'
                      : isAr
                        ? 'عرض جميع الأعضاء'
                        : 'View All Members'}
                  </span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </motion.button>
              )}
            </div>

            {leadershipList.length === 0 ? (
              <div className="flex-1 rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 bg-white/45 dark:bg-[#041d38]/40 p-8 flex flex-col items-center justify-center text-center gap-3">
                <Users className="w-8 h-8 text-[#0284c7] dark:text-[#38bdf8]" />
                <p className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
                  {isAr
                    ? 'لم تُضف بيانات أعضاء الإدارة والمشرفين بعد.'
                    : 'No board or supervisor profiles have been added yet.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {leadershipList.map((member, idx) => (
                  <SpotlightSurface
                    key={member.id}
                    asButton
                    onClick={() => setSelectedMember(member)}
                    spotlightColor="rgba(249, 115, 22, 0.14)"
                    className="rounded-xl erth-glass-subtle hover:border-[#f97316] dark:hover:border-[#fb923c]/70 dark:hover:bg-[#083562]/55 p-4 flex flex-col items-center text-center transition-colors cursor-pointer"
                  >
                    <AvatarIllustration
                      name={isAr ? member.name.ar : member.name.en}
                      gender={member.gender}
                      variant={idx}
                      size="md"
                      className="relative z-10 mb-3"
                    />
                    <h3 className="relative z-10 font-display font-bold text-xs sm:text-sm text-[#08203a] dark:text-white leading-snug">
                      {isAr ? member.name.ar : member.name.en}
                    </h3>
                    <p className="relative z-10 text-[11px] font-semibold text-[#f97316] dark:text-[#fb923c] mt-1">
                      {isAr ? member.role.ar : member.role.en}
                    </p>
                    <AnimatePresence initial={false}>
                      {showAllMembers && (
                        <motion.p
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.22, ease: ERTH_EASE }}
                          className="relative z-10 text-[11px] text-slate-600 dark:text-sky-50/75 mt-2 pt-2 border-t border-sky-900/10 dark:border-sky-300/18"
                        >
                          {isAr ? member.bio.ar : member.bio.en}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </SpotlightSurface>
                ))}
              </div>
            )}
          </RevealBlock>

          {/* Club Photos & Contact Info */}
          <RevealBlock delay={0.1} className="lg:col-span-5 rounded-2xl erth-glass p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <Camera className="w-5 h-5 text-[#f97316] dark:text-[#fb923c]" />
              <h2 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
                {isAr ? 'صور ومعلومات عن النادي' : 'Club Media & Information'}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              {/* Media preview + thumbnails */}
              <div className="sm:col-span-7 space-y-2.5">
                <motion.button
                  type="button"
                  whileTap={tactileTap}
                  onClick={() => setLightboxOpen(true)}
                  className="relative w-full h-36 rounded-xl overflow-hidden block group cursor-pointer border border-sky-300/20"
                >
                  <SafeImage
                    src={aboutShowcaseSrc}
                    alt={isAr ? 'أنشطة نادي إرث' : 'Erth Club Activities'}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/30 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                    <span className="w-11 h-11 rounded-full bg-[#f97316] text-white flex items-center justify-center shadow-lg border border-white/25 group-hover:scale-110 transition-transform">
                      <Play className="w-5 h-5 fill-current" />
                    </span>
                  </div>
                </motion.button>
                <div className="grid grid-cols-4 gap-2">
                  {GALLERY_IMAGES.map((img, i) => (
                    <motion.button
                      key={img.ar}
                      type="button"
                      whileTap={tactileTap}
                      onClick={() => {
                        setActivePhotoIdx(i);
                        setLightboxOpen(true);
                      }}
                      className="h-12 rounded-lg overflow-hidden border border-sky-900/15 dark:border-sky-300/20 hover:border-[#f97316] dark:hover:border-[#fb923c] cursor-pointer transition-colors"
                    >
                      <SafeImage
                        src={img.src}
                        alt={isAr ? img.ar : img.en}
                        className="w-full h-full object-cover"
                      />
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Info Details */}
              <div className="sm:col-span-5 flex flex-col justify-between space-y-2 text-xs">
                <div className="rounded-xl erth-glass-subtle px-3 py-2 flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#f97316] dark:text-[#fb923c] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-[#08203a] dark:text-white">
                      {isAr ? 'مقر النادي' : 'Headquarters'}
                    </div>
                    <div className="text-slate-600 dark:text-sky-50/80">
                      {isAr ? contactLocation.ar : contactLocation.en}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl erth-glass-subtle px-3 py-2 flex items-start gap-2">
                  <Clock className="w-4 h-4 text-[#f97316] dark:text-[#fb923c] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-[#08203a] dark:text-white">
                      {isAr ? 'ساعات العمل' : 'Hours'}
                    </div>
                    <div className="text-slate-600 dark:text-sky-50/80 tabular-nums">
                      {isAr ? contactHours.ar : contactHours.en}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl erth-glass-subtle px-3 py-2 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <Phone className="w-4 h-4 text-[#f97316] dark:text-[#fb923c] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-bold text-[#08203a] dark:text-white">
                        {isAr ? 'التواصل' : 'Phone'}
                      </div>
                      <div className="text-slate-600 dark:text-sky-50/80 font-mono tabular-nums truncate" dir="ltr">
                        {contactPhone}
                      </div>
                    </div>
                  </div>
                  <CopyButton
                    value={contactPhone}
                    labelCopy={isAr ? 'نسخ' : 'Copy'}
                    labelCopied={isAr ? 'تم' : 'Copied'}
                    className="shrink-0"
                  />
                </div>

                <div className="rounded-xl erth-glass-subtle px-3 py-2 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <Mail className="w-4 h-4 text-[#f97316] dark:text-[#fb923c] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-bold text-[#08203a] dark:text-white">
                        {isAr ? 'البريد الإلكتروني' : 'Email'}
                      </div>
                      <div className="text-slate-600 dark:text-sky-50/80 font-mono truncate">
                        {contactEmail}
                      </div>
                    </div>
                  </div>
                  <CopyButton
                    value={contactEmail}
                    labelCopy={isAr ? 'نسخ' : 'Copy'}
                    labelCopied={isAr ? 'تم' : 'Copied'}
                    className="shrink-0"
                  />
                </div>

                <motion.button
                  type="button"
                  whileTap={tactileTap}
                  onClick={() => setLightboxOpen(true)}
                  className="w-full py-2 rounded-full bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white font-bold shadow-[0_6px_20px_rgba(249,115,22,0.4)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>{isAr ? 'كل الصور' : 'All Photos'}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </motion.button>
              </div>
            </div>
          </RevealBlock>
        </div>
      </div>

      {/* Unified Photo Lightbox GlassModal */}
      <GlassModal
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        maxWidthClass="max-w-3xl"
        panelClassName="rounded-2xl erth-glass overflow-hidden"
        ariaLabel={isAr ? 'معرض الصور' : 'Photo Gallery'}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-sky-900/10 dark:border-sky-300/18">
          <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white">
            {isAr
              ? GALLERY_IMAGES[activePhotoIdx].ar
              : GALLERY_IMAGES[activePhotoIdx].en}
          </h3>
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="p-1.5 rounded-lg hover:bg-sky-900/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="relative aspect-video bg-[#03172e] overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePhotoIdx}
              initial={{ opacity: 0.25, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.2 }}
              transition={{ duration: 0.28, ease: ERTH_EASE }}
              className="w-full h-full"
            >
              <SafeImage
                src={GALLERY_IMAGES[activePhotoIdx].src}
                alt={isAr ? GALLERY_IMAGES[activePhotoIdx].ar : GALLERY_IMAGES[activePhotoIdx].en}
                className="w-full h-full object-cover"
              />
            </motion.div>
          </AnimatePresence>

          <motion.button
            type="button"
            whileTap={tactileTap}
            aria-label={isAr ? 'الصورة السابقة' : 'Previous photo'}
            onClick={() =>
              setActivePhotoIdx(
                (prev) => (prev - 1 + GALLERY_IMAGES.length) % GALLERY_IMAGES.length
              )
            }
            className="absolute top-1/2 -translate-y-1/2 right-3 w-9 h-9 rounded-full bg-black/55 backdrop-blur-md text-white hover:bg-[#f97316] flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </motion.button>
          <motion.button
            type="button"
            whileTap={tactileTap}
            aria-label={isAr ? 'الصورة التالية' : 'Next photo'}
            onClick={() =>
              setActivePhotoIdx((prev) => (prev + 1) % GALLERY_IMAGES.length)
            }
            className="absolute top-1/2 -translate-y-1/2 left-3 w-9 h-9 rounded-full bg-black/55 backdrop-blur-md text-white hover:bg-[#f97316] flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </motion.button>
        </div>
        <div className="p-4 grid grid-cols-4 gap-3">
          {GALLERY_IMAGES.map((img, i) => (
            <motion.button
              key={img.ar}
              type="button"
              whileTap={tactileTap}
              onClick={() => setActivePhotoIdx(i)}
              className={`h-16 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                i === activePhotoIdx ? 'border-[#f97316]' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <SafeImage
                src={img.src}
                alt={isAr ? img.ar : img.en}
                className="w-full h-full object-cover"
              />
            </motion.button>
          ))}
        </div>
      </GlassModal>

      {/* Unified Board Member GlassModal */}
      <GlassModal
        isOpen={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        maxWidthClass="max-w-md"
        panelClassName="rounded-2xl erth-glass p-6 text-center"
        ariaLabel={
          selectedMember
            ? isAr
              ? selectedMember.name.ar
              : selectedMember.name.en
            : undefined
        }
      >
        {selectedMember && (
          <>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="p-1.5 rounded-lg hover:bg-sky-900/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <AvatarIllustration
              name={isAr ? selectedMember.name.ar : selectedMember.name.en}
              gender={selectedMember.gender}
              size="lg"
              className="mx-auto mb-4"
            />
            <h3 className="font-display font-bold text-xl text-[#08203a] dark:text-white">
              {isAr ? selectedMember.name.ar : selectedMember.name.en}
            </h3>
            <p className="text-sm font-semibold text-[#f97316] dark:text-[#fb923c] mt-1">
              {isAr ? selectedMember.role.ar : selectedMember.role.en}
            </p>
            <p className="text-sm text-slate-600 dark:text-sky-50/85 mt-4 leading-relaxed">
              {isAr ? selectedMember.bio.ar : selectedMember.bio.en}
            </p>
            <motion.button
              type="button"
              whileTap={tactileTap}
              onClick={() => {
                setSelectedMember(null);
                onNavigate('contact');
              }}
              className="mt-6 px-6 py-2 rounded-full bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold shadow-[0_6px_20px_rgba(249,115,22,0.4)] cursor-pointer"
            >
              {isAr ? 'التواصل مع الإدارة' : 'Contact Leadership'}
            </motion.button>
          </>
        )}
      </GlassModal>
    </div>
  );
};
