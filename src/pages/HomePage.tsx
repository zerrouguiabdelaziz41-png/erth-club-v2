import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Heart,
  Laptop,
  Leaf,
  MapPin,
  Megaphone,
  Palette,
  Play,
  BookOpen,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { ACTIVITY_CATEGORIES } from '../data/clubData';
import {
  ActivityCategoryId,
  ClubEvent,
  HomeSectionId,
  Language,
  NewsArticle,
  PageId,
  SiteContentConfig,
} from '../types';
import { normalizeSiteContentConfig } from '../services/clubDomain';
import { ErthLogo } from '../components/ErthLogo';
import { SafeImage } from '../components/SafeImage';
import {
  ERTH_EASE,
  ERTH_SPRING,
  GlassModal,
  RevealBlock,
  StaggerGrid,
  StaggerItem,
  tactileTap,
} from '../components/MotionPrimitives';
import {
  OdometerCounter,
  SpotlightSurface,
  TideProgressBar,
} from '../components/UiMoments';

interface HomePageProps {
  language: Language;
  news: NewsArticle[];
  events: ClubEvent[];
  siteContent?: SiteContentConfig;
  onNavigate: (page: PageId) => void;
  onSelectCategory: (category: ActivityCategoryId) => void;
  onOpenNewsArticle: (articleId: string) => void;
  onRegisterEvent: (eventId: string) => void;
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

export const HomePage: React.FC<HomePageProps> = ({
  language,
  news,
  events,
  siteContent,
  onNavigate,
  onSelectCategory,
  onOpenNewsArticle,
  onRegisterEvent,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [videoModalOpen, setVideoModalOpen] = useState(false);

  const isAr = language === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;
  const ChevronNav = isAr ? ChevronLeft : ChevronRight;

  const normalized = useMemo(
    () => normalizeSiteContentConfig(siteContent),
    [siteContent]
  );

  const heroSlides = normalized.heroSlides || [];
  const branding = normalized.branding!;
  const sectionMeta = normalized.sectionMeta!;
  const sectionOrder = normalized.sectionOrder || ['activities', 'events', 'news', 'membership'];

  useEffect(() => {
    if (activeSlide >= heroSlides.length) {
      setActiveSlide(0);
    }
  }, [activeSlide, heroSlides.length]);

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [heroSlides.length]);

  const safeSlideIndex = heroSlides.length > 0 ? activeSlide % heroSlides.length : 0;
  const currentSlide = heroSlides[safeSlideIndex] || heroSlides[0];
  const isFirstSlide = safeSlideIndex === 0;

  const heroEyebrowText = isFirstSlide
    ? isAr
      ? normalized.heroEyebrow.ar
      : normalized.heroEyebrow.en
    : isAr
      ? currentSlide.eyebrow.ar
      : currentSlide.eyebrow.en;

  const heroTitlePart1Text = isFirstSlide
    ? isAr
      ? normalized.heroTitlePart1?.ar || currentSlide.titlePart1.ar
      : normalized.heroTitlePart1?.en || currentSlide.titlePart1.en
    : isAr
      ? currentSlide.titlePart1.ar
      : currentSlide.titlePart1.en;

  const heroTitleHighlightText = isFirstSlide
    ? isAr
      ? normalized.heroTitleHighlight?.ar || currentSlide.titleHighlight.ar
      : normalized.heroTitleHighlight?.en || currentSlide.titleHighlight.en
    : isAr
      ? currentSlide.titleHighlight.ar
      : currentSlide.titleHighlight.en;

  const heroSubtitleText = isFirstSlide
    ? isAr
      ? normalized.heroSubtitle.ar
      : normalized.heroSubtitle.en
    : isAr
      ? currentSlide.subtitle.ar
      : currentSlide.subtitle.en;

  const primaryCtaText = isAr
    ? normalized.heroPrimaryCtaLabel?.ar || 'اكتشف أنشطتنا'
    : normalized.heroPrimaryCtaLabel?.en || 'Explore Activities';

  const secondaryCtaText = isAr
    ? normalized.heroSecondaryCtaLabel?.ar || 'شاهد الفيديو'
    : normalized.heroSecondaryCtaLabel?.en || 'Watch Video';

  const customPrimaryUsed = branding.primaryColor.toLowerCase() !== '#f97316';
  const customSecondaryUsed = branding.secondaryColor.toLowerCase() !== '#38bdf8';
  const customSurfaceUsed = branding.surfaceBgColor.toLowerCase() !== '#03172e';

  const showActivitiesSection = normalized.visibleSections.activities;
  const showEventsSection = normalized.visibleSections.events;
  const showNewsSection = normalized.visibleSections.news;
  const showMembershipSection = normalized.visibleSections.membership;

  const visibleOrderedBentoIds: HomeSectionId[] = sectionOrder.filter(
    (id) =>
      id !== 'activities' &&
      ((id === 'events' && showEventsSection) ||
        (id === 'news' && showNewsSection) ||
        (id === 'membership' && showMembershipSection))
  );

  const bottomVisibleCount = visibleOrderedBentoIds.length;
  const bottomColSpanClass =
    bottomVisibleCount === 1
      ? 'lg:col-span-12'
      : bottomVisibleCount === 2
        ? 'lg:col-span-6'
        : 'lg:col-span-4';

  const featuredEvent = events[0];
  const topRowCategories = ACTIVITY_CATEGORIES.slice(0, 5);
  const bottomRowCategories = ACTIVITY_CATEGORIES.slice(5, 9);

  const firstVisibleId = sectionOrder.find((id) => normalized.visibleSections[id]);
  const bentoAppearsFirst = firstVisibleId !== 'activities' && bottomVisibleCount > 0;
  const activitiesPosition = sectionOrder.indexOf('activities');
  const firstBentoPosition = visibleOrderedBentoIds.length
    ? Math.min(...visibleOrderedBentoIds.map((id) => sectionOrder.indexOf(id)))
    : 999;

  const activitiesCard = showActivitiesSection ? (
    <RevealBlock
      key="section-activities"
      className={`${
        firstVisibleId === 'activities' ? '-mt-16 relative z-20' : 'pt-0'
      } rounded-3xl erth-glass p-6 sm:p-8`}
    >
      <div className="text-center mb-6">
        <h2 className="font-display font-bold text-xl sm:text-2xl text-[#08203a] dark:text-white">
          {isAr ? sectionMeta.activities.title.ar : sectionMeta.activities.title.en}
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/75 mt-1">
          {isAr ? sectionMeta.activities.description.ar : sectionMeta.activities.description.en}
        </p>
      </div>

      {/* Top 5 Categories */}
      <StaggerGrid className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4" staggerDelay={0.045}>
        {topRowCategories.map((cat, idx) => {
          const Icon = CATEGORY_ICONS[cat.id];
          return (
            <StaggerItem key={cat.id}>
              <SpotlightSurface
                asButton
                onClick={() => onSelectCategory(cat.id)}
                spotlightColor={idx % 2 === 0 ? 'rgba(249, 115, 22, 0.28)' : 'rgba(56, 189, 248, 0.28)'}
                className="w-full h-full rounded-xl erth-glass-subtle hover:border-[#f97316] dark:hover:border-[#fb923c] hover:text-[#f97316] dark:hover:text-[#fb923c] text-slate-700 dark:text-sky-100 px-4 py-5 flex flex-col items-center justify-center gap-2.5 transition-colors cursor-pointer"
              >
                <Icon className="w-7 h-7 relative z-10" />
                <span className="relative z-10 font-display font-semibold text-sm whitespace-nowrap">
                  {isAr ? cat.name.ar : cat.name.en}
                </span>
              </SpotlightSurface>
            </StaggerItem>
          );
        })}
      </StaggerGrid>

      {/* Bottom 4 Categories Centered */}
      <StaggerGrid className="mt-3 sm:mt-4 max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4" staggerDelay={0.045}>
        {bottomRowCategories.map((cat, idx) => {
          const Icon = CATEGORY_ICONS[cat.id];
          return (
            <StaggerItem key={cat.id}>
              <SpotlightSurface
                asButton
                onClick={() => onSelectCategory(cat.id)}
                spotlightColor={(idx + topRowCategories.length) % 2 === 0 ? 'rgba(249, 115, 22, 0.28)' : 'rgba(56, 189, 248, 0.28)'}
                className="w-full h-full rounded-xl erth-glass-subtle hover:border-[#f97316] dark:hover:border-[#fb923c] hover:text-[#f97316] dark:hover:text-[#fb923c] text-slate-700 dark:text-sky-100 px-4 py-5 flex flex-col items-center justify-center gap-2.5 transition-colors cursor-pointer"
              >
                <Icon className="w-7 h-7 relative z-10" />
                <span className="relative z-10 font-display font-semibold text-sm whitespace-nowrap">
                  {isAr ? cat.name.ar : cat.name.en}
                </span>
              </SpotlightSurface>
            </StaggerItem>
          );
        })}
      </StaggerGrid>
    </RevealBlock>
  ) : null;

  const renderBentoCard = (secId: HomeSectionId) => {
    if (secId === 'events') {
      return (
        <RevealBlock key="section-events" delay={0.04} className={`${bottomColSpanClass} rounded-3xl erth-glass p-5 flex flex-col justify-between`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar
                className="w-5 h-5 text-[#f97316] dark:text-[#fb923c]"
                style={customPrimaryUsed ? { color: branding.primaryColor } : undefined}
              />
              <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
                {isAr ? sectionMeta.events.title.ar : sectionMeta.events.title.en}
              </h3>
            </div>
            <motion.button
              type="button"
              whileTap={tactileTap}
              onClick={() => onNavigate('events')}
              className="text-xs font-semibold text-slate-600 dark:text-sky-100/75 hover:text-[#0284c7] dark:hover:text-[#38bdf8] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>{isAr ? sectionMeta.events.ctaLabel.ar : sectionMeta.events.ctaLabel.en}</span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </motion.button>
          </div>

          {featuredEvent ? (
            <SpotlightSurface
              spotlightColor="rgba(249, 115, 22, 0.16)"
              className="group relative rounded-2xl overflow-hidden flex-1 min-h-[220px] flex flex-col justify-end border border-sky-300/20"
            >
              <SafeImage
                src={featuredEvent.image}
                alt={isAr ? featuredEvent.title.ar : featuredEvent.title.en}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#021327]/95 via-[#041d38]/55 to-transparent" />

              {/* Date block */}
              <div
                className={`absolute top-3 ${
                  isAr ? 'left-3' : 'right-3'
                } rounded-xl bg-[#f97316] text-white px-3 py-2 text-center shadow-lg border border-white/20 tabular-nums`}
                style={
                  customPrimaryUsed
                    ? { backgroundColor: branding.primaryColor, color: branding.buttonTextColor }
                    : undefined
                }
              >
                <div className="text-lg font-extrabold leading-none">{featuredEvent.day}</div>
                <div className="text-[11px] font-semibold mt-0.5">
                  {isAr ? featuredEvent.month.ar : featuredEvent.month.en}
                </div>
                <div className="text-[10px] opacity-90">{featuredEvent.year}</div>
              </div>

              <div className="relative z-10 p-4">
                <h4 className="font-display font-bold text-base text-white">
                  {isAr ? featuredEvent.title.ar : featuredEvent.title.en}
                </h4>
                <div className="flex items-center gap-1.5 text-xs text-sky-100/90 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                  <span>
                    {isAr ? featuredEvent.location.ar : featuredEvent.location.en}
                  </span>
                </div>
                <p className="text-xs text-sky-50/80 mt-1.5 line-clamp-2">
                  {isAr ? featuredEvent.description.ar : featuredEvent.description.en}
                </p>

                {/* Seat availability meter */}
                <div className="mt-2.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-sky-100/80 tabular-nums">
                    <span>{isAr ? 'المقاعد المتبقية' : 'Seats remaining'}</span>
                    <span className="font-bold text-[#fb923c]">{featuredEvent.seatsLeft}</span>
                  </div>
                  <TideProgressBar
                    value={Math.max(5, 50 - featuredEvent.seatsLeft)}
                    max={50}
                    heightClass="h-1"
                    className="bg-white/15"
                  />
                </div>

                <div className="mt-3">
                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={tactileTap}
                    onClick={() => onRegisterEvent(featuredEvent.id)}
                    style={
                      customPrimaryUsed
                        ? {
                            background: branding.primaryColor,
                            color: branding.buttonTextColor,
                          }
                        : undefined
                    }
                    className="px-4 py-1.5 rounded-full bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold shadow-[0_6px_20px_rgba(249,115,22,0.4)] inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>{isAr ? 'سجل الآن' : 'Register Now'}</span>
                    <ArrowIcon className="w-3.5 h-3.5" />
                  </motion.button>
                </div>
              </div>
            </SpotlightSurface>
          ) : (
            <div className="flex-1 min-h-[220px] rounded-2xl border border-dashed border-sky-900/20 dark:border-sky-300/25 bg-white/45 dark:bg-[#041d38]/40 p-6 flex flex-col items-center justify-center text-center gap-3">
              <Calendar className="w-8 h-8 text-[#f97316] dark:text-[#fb923c]" />
              <p className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
                {isAr
                  ? 'لا توجد فعاليات قادمة معلنة حالياً'
                  : 'No upcoming events scheduled at the moment'}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('activities')}
                className="px-4 py-1.5 rounded-full border border-[#f97316]/70 dark:border-[#fb923c]/60 text-xs font-bold text-[#f97316] dark:text-[#fb923c] hover:bg-[#f97316] hover:text-white transition-colors cursor-pointer"
              >
                {isAr ? 'تصفح الأنشطة' : 'Browse Activities'}
              </button>
            </div>
          )}
        </RevealBlock>
      );
    }

    if (secId === 'news') {
      return (
        <RevealBlock key="section-news" delay={0.1} className={`${bottomColSpanClass} rounded-3xl erth-glass p-5 flex flex-col`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Megaphone
                className="w-5 h-5 text-[#f97316] dark:text-[#fb923c]"
                style={customPrimaryUsed ? { color: branding.primaryColor } : undefined}
              />
              <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
                {isAr ? sectionMeta.news.title.ar : sectionMeta.news.title.en}
              </h3>
            </div>
            <motion.button
              type="button"
              whileTap={tactileTap}
              onClick={() => onNavigate('news')}
              className="text-xs font-semibold text-slate-600 dark:text-sky-100/75 hover:text-[#0284c7] dark:hover:text-[#38bdf8] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>{isAr ? sectionMeta.news.ctaLabel.ar : sectionMeta.news.ctaLabel.en}</span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </motion.button>
          </div>

          <div className="flex-1 flex flex-col">
            {news.length === 0 ? (
              <div className="flex-1 min-h-[220px] rounded-2xl border border-dashed border-sky-900/20 dark:border-sky-300/25 bg-white/45 dark:bg-[#041d38]/40 p-6 flex flex-col items-center justify-center text-center gap-3">
                <Megaphone className="w-8 h-8 text-[#0284c7] dark:text-[#38bdf8]" />
                <p className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
                  {isAr
                    ? 'لا توجد أخبار منشورة حالياً'
                    : 'No news articles published yet'}
                </p>
              </div>
            ) : (
              <div className="flex-1 divide-y divide-sky-900/10 dark:divide-sky-300/15">
                {news.slice(0, 3).map((item) => (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileHover={{ x: isAr ? -3 : 3 }}
                    whileTap={tactileTap}
                    onClick={() => onOpenNewsArticle(item.id)}
                    className="w-full py-3 first:pt-0 last:pb-0 flex items-center gap-3 text-start group cursor-pointer"
                  >
                    <SafeImage
                      src={item.image}
                      alt={isAr ? item.title.ar : item.title.en}
                      className="w-24 h-16 rounded-xl object-cover shrink-0 border border-sky-900/10 dark:border-sky-300/20"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-display font-semibold text-sm text-[#08203a] dark:text-white group-hover:text-[#f97316] dark:group-hover:text-[#fb923c] transition-colors line-clamp-2">
                        {isAr ? item.title.ar : item.title.en}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-sky-100/60 mt-1 tabular-nums">
                        {isAr ? item.date.ar : item.date.en}
                      </p>
                    </div>
                    <ChevronNav className="w-4 h-4 text-slate-400 dark:text-sky-200/60 group-hover:text-[#f97316] dark:group-hover:text-[#fb923c] shrink-0 transition-colors" />
                  </motion.button>
                ))}
              </div>
            )}
          </div>
        </RevealBlock>
      );
    }

    return (
      <RevealBlock key="section-membership" delay={0.16} className={`${bottomColSpanClass} rounded-3xl erth-glass flex flex-col justify-between relative overflow-hidden`}>
        <SpotlightSurface
          spotlightColor="rgba(56, 189, 248, 0.14)"
          className="p-6 flex-1 flex flex-col justify-between"
        >
          <div className="relative z-10">
            <div className="w-11 h-11 rounded-xl bg-orange-500/12 dark:bg-white/10 border border-orange-500/30 dark:border-sky-300/25 text-[#f97316] dark:text-[#fb923c] flex items-center justify-center mb-4">
              <Users
                className="w-6 h-6"
                style={customPrimaryUsed ? { color: branding.primaryColor } : undefined}
              />
            </div>

            <h3 className="font-display font-extrabold text-xl sm:text-2xl leading-snug text-[#08203a] dark:text-white">
              {isAr ? sectionMeta.membership.title.ar : sectionMeta.membership.title.en}
              <span
                className="block text-[#f97316] dark:text-[#fb923c]"
                style={customPrimaryUsed ? { color: branding.primaryColor } : undefined}
              >
                {isAr
                  ? sectionMeta.membership.highlight?.ar || 'نصنع جيلاً مبدعاً ومؤثراً'
                  : sectionMeta.membership.highlight?.en || 'Building an Inspiring Generation'}
              </span>
            </h3>

            <p className="text-sm text-slate-600 dark:text-sky-100/80 mt-3 leading-relaxed">
              {isAr
                ? sectionMeta.membership.description.ar
                : sectionMeta.membership.description.en}
            </p>

            <div className="mt-4 pt-3 border-t border-sky-900/10 dark:border-sky-300/15 flex items-center gap-3 text-xs text-slate-600 dark:text-sky-100/75 tabular-nums">
              <span>
                <strong className="text-[#08203a] dark:text-white font-display">
                  <OdometerCounter value={ACTIVITY_CATEGORIES.length} />
                </strong>{' '}
                {isAr ? 'مجالات شبابية' : 'Youth Tracks'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isAr ? 'تأسيس' : 'Est.'}{' '}
                <strong
                  className="text-[#f97316] dark:text-[#fb923c] font-display"
                  style={customPrimaryUsed ? { color: branding.primaryColor } : undefined}
                >
                  <OdometerCounter value={2026} />
                </strong>
              </span>
            </div>
          </div>

          <div className="relative z-10 mt-6 flex items-center justify-between gap-4">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={tactileTap}
              onClick={() => onNavigate('membership')}
              style={
                customPrimaryUsed
                  ? {
                      background: branding.primaryColor,
                      color: branding.buttonTextColor,
                    }
                  : undefined
              }
              className="px-6 py-2.5 rounded-full bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-sm font-bold inline-flex items-center gap-2 shadow-[0_8px_24px_rgba(249,115,22,0.38)] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>{isAr ? sectionMeta.membership.ctaLabel.ar : sectionMeta.membership.ctaLabel.en}</span>
              <ArrowIcon className="w-4 h-4" />
            </motion.button>
            <ErthLogo size="md" />
          </div>
        </SpotlightSurface>
      </RevealBlock>
    );
  };

  const bentoGridSection =
    bottomVisibleCount > 0 ? (
      <section
        key="section-bento-grid"
        className={`grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch ${
          bentoAppearsFirst ? '-mt-16 relative z-20' : !showActivitiesSection ? 'pt-6' : ''
        }`}
      >
        {visibleOrderedBentoIds.map((id) => renderBentoCard(id))}
      </section>
    ) : null;

  return (
    <div className="pb-6">
      {/* Full-bleed Hero Section with seamless alpha bottom fade matching the page background */}
      <section className="relative min-h-[520px] sm:min-h-[580px] flex items-center overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundColor: customSurfaceUsed ? branding.surfaceBgColor : '#03172e',
            WebkitMaskImage:
              'linear-gradient(to bottom, #000 0%, #000 72%, rgba(0, 0, 0, 0.45) 88%, transparent 100%)',
            maskImage:
              'linear-gradient(to bottom, #000 0%, #000 72%, rgba(0, 0, 0, 0.45) 88%, transparent 100%)',
          }}
        >
          {currentSlide && (
            <AnimatePresence mode="sync">
              <motion.div
                key={currentSlide.id}
                role="img"
                aria-label={heroEyebrowText}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.75, ease: ERTH_EASE }}
                className="absolute inset-0 erth-hero-bg"
                style={{ backgroundImage: `url("${currentSlide.image}")` }}
              />
            </AnimatePresence>
          )}

          {/* Directional dark-navy CSS gradient preserving text contrast on text side and full clarity on opposite side */}
          <div
            className={`absolute inset-0 ${
              isAr ? 'erth-hero-overlay-rtl' : 'erth-hero-overlay-ltr'
            }`}
          />
        </div>

        {/* Hero Copy */}
        <div className="relative z-10 max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-28">
          <div className="max-w-xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide?.id || 'slide-0'}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: ERTH_EASE }}
              >
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.38, delay: 0.04, ease: ERTH_EASE }}
                  className="text-xs sm:text-sm font-semibold text-[#38bdf8] tracking-wide mb-2"
                  style={customSecondaryUsed ? { color: branding.secondaryColor } : undefined}
                >
                  {heroEyebrowText}
                </motion.p>

                <motion.h1
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.44, delay: 0.1, ease: ERTH_EASE }}
                  className="font-display font-extrabold text-4xl sm:text-5xl lg:text-[56px] leading-[1.14] text-white mb-4"
                  style={
                    branding.textColor.toLowerCase() !== '#ffffff'
                      ? { color: branding.textColor }
                      : undefined
                  }
                >
                  {heroTitlePart1Text}{' '}
                  <span
                    className="text-[#fb923c] block sm:inline"
                    style={customPrimaryUsed ? { color: branding.primaryColor } : undefined}
                  >
                    {heroTitleHighlightText}
                  </span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.44, delay: 0.16, ease: ERTH_EASE }}
                  className="text-base sm:text-lg text-sky-50/90 leading-relaxed mb-7 max-w-md"
                >
                  {heroSubtitleText}
                </motion.p>
              </motion.div>
            </AnimatePresence>

            <div className="flex flex-wrap items-center gap-3">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={tactileTap}
                onClick={() => onNavigate('activities')}
                style={
                  customPrimaryUsed
                    ? {
                        background: branding.primaryColor,
                        color: branding.buttonTextColor,
                      }
                    : undefined
                }
                className="px-7 py-3 rounded-full bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white font-bold text-sm sm:text-base transition-all inline-flex items-center gap-2.5 shadow-[0_10px_28px_rgba(249,115,22,0.45)] hover:shadow-[0_12px_32px_rgba(249,115,22,0.58)] cursor-pointer whitespace-nowrap"
              >
                <span>{primaryCtaText}</span>
                <ArrowIcon className="w-4 h-4" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={tactileTap}
                onClick={() => setVideoModalOpen(true)}
                className="px-5 py-2.5 rounded-full bg-[#03172e]/45 hover:bg-[#052344]/65 border border-sky-300/35 text-white font-semibold text-sm sm:text-base transition-all inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
              >
                <span className="w-7 h-7 rounded-full bg-orange-500/25 border border-orange-400/45 flex items-center justify-center">
                  <Play
                    className="w-3.5 h-3.5 fill-current text-[#fb923c]"
                    style={customPrimaryUsed ? { color: branding.primaryColor } : undefined}
                  />
                </span>
                <span>{secondaryCtaText}</span>
              </motion.button>
            </div>
          </div>

          {/* Slide Indicators with shared spring pill */}
          <div className="mt-10 flex items-center justify-center gap-2">
            {heroSlides.map((slide, idx) => {
              const isCurrent = idx === safeSlideIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setActiveSlide(idx)}
                  className={`relative h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    isCurrent ? 'w-7' : 'w-2 bg-white/40 hover:bg-white/75'
                  }`}
                >
                  {isCurrent && (
                    <motion.span
                      layoutId="erth-hero-slide-active"
                      transition={ERTH_SPRING}
                      style={customPrimaryUsed ? { backgroundColor: branding.primaryColor } : undefined}
                      className="absolute inset-0 rounded-full bg-[#f97316] shadow-[0_0_10px_rgba(249,115,22,0.75)]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Dynamic Ordered Content Container */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {activitiesPosition <= firstBentoPosition ? (
          <>
            {activitiesCard}
            {bentoGridSection}
          </>
        ) : (
          <>
            {bentoGridSection}
            {activitiesCard}
          </>
        )}
      </div>

      {/* Unified GlassModal Showcase Video */}
      <GlassModal
        isOpen={videoModalOpen}
        onClose={() => setVideoModalOpen(false)}
        maxWidthClass="max-w-2xl"
        panelClassName="rounded-2xl erth-glass overflow-hidden"
        ariaLabel={isAr ? 'الفيلم التعريفي — نادي إرث' : 'Erth Club Showcase Film'}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-sky-900/10 dark:border-sky-300/18">
          <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white">
            {isAr ? 'الفيلم التعريفي — نادي إرث' : 'Erth Club Showcase Film'}
          </h3>
          <button
            type="button"
            onClick={() => setVideoModalOpen(false)}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="p-1.5 rounded-lg hover:bg-sky-900/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="relative aspect-video bg-[#03172e]">
          <SafeImage
            src={currentSlide?.image}
            alt="Erth Club Video Showcase"
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#021327] via-transparent to-transparent flex flex-col justify-end p-6">
            <div className="flex items-center gap-3 mb-2">
              <ErthLogo size="sm" />
              <span className="text-white font-display font-bold text-lg">
                {isAr ? branding.clubName.ar : branding.clubName.en} —{' '}
                {isAr ? normalized.footerSlogan.ar : normalized.footerSlogan.en}
              </span>
            </div>
            <p className="text-sm text-sky-50/85">
              {isAr
                ? 'نادي شبابي متكامل يجمع بين الإبداع الثقافي والفني والتقني والعمل التطوعي.'
                : 'An integrated youth club uniting cultural, artistic, technical creativity, and volunteering.'}
            </p>
          </div>
        </div>
        <div className="px-5 py-4 flex items-center justify-between gap-3">
          <motion.button
            type="button"
            whileTap={tactileTap}
            onClick={() => {
              setVideoModalOpen(false);
              onNavigate('about');
            }}
            className="px-4 py-2 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold shadow-[0_6px_20px_rgba(249,115,22,0.38)] cursor-pointer"
          >
            {isAr ? 'تعرّف أكثر عن النادي' : 'Learn More About Us'}
          </motion.button>
          <motion.button
            type="button"
            whileTap={tactileTap}
            onClick={() => setVideoModalOpen(false)}
            className="px-4 py-2 rounded-xl border border-sky-900/15 dark:border-sky-300/25 text-xs font-semibold cursor-pointer"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </motion.button>
        </div>
      </GlassModal>
    </div>
  );
};
