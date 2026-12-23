import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  Camera,
  Home,
  Megaphone,
  Newspaper,
  Search,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { IMAGES } from '../data/clubData';
import { Language, NewsArticle, NewsCategoryId, PageId } from '../types';
import { SafeImage } from '../components/SafeImage';
import { ERTH_EASE, ERTH_SPRING, tactileTap } from '../components/MotionPrimitives';
import {
  LikeBurstButton,
  ScrollProgressRibbon,
  SegmentedTabs,
} from '../components/UiMoments';

interface NewsPageProps {
  language: Language;
  news: NewsArticle[];
  selectedArticleId: string;
  onSelectArticle: (id: string) => void;
  onNavigate: (page: PageId) => void;
}

const NEWS_CATEGORIES: { id: NewsCategoryId; ar: string; en: string }[] = [
  { id: 'all', ar: 'الكل', en: 'All' },
  { id: 'competitions', ar: 'نتائج المسابقات', en: 'Competitions' },
  { id: 'gallery', ar: 'التغطيات المصورة', en: 'Photo Coverage' },
  { id: 'achievements', ar: 'إنجازات الأعضاء', en: 'Achievements' },
  { id: 'general', ar: 'أخبار عامة', en: 'General' },
];

export const NewsPage: React.FC<NewsPageProps> = ({
  language,
  news,
  selectedArticleId,
  onSelectArticle,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<NewsCategoryId>('all');
  const [activeGalleryImage, setActiveGalleryImage] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem('erth_liked_news_v1');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const isAr = language === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const toggleLikeArticle = (articleId: string) => {
    setLikedIds((prev) => {
      const next = prev.includes(articleId)
        ? prev.filter((id) => id !== articleId)
        : [...prev, articleId];
      try {
        window.localStorage.setItem('erth_liked_news_v1', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const filteredNews = useMemo(() => {
    return news.filter((article) => {
      const matchesCat = categoryFilter === 'all' || article.category === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return matchesCat;
      const title = (isAr ? article.title.ar : article.title.en).toLowerCase();
      const summary = (isAr ? article.summary.ar : article.summary.en).toLowerCase();
      return matchesCat && (title.includes(q) || summary.includes(q));
    });
  }, [news, categoryFilter, searchQuery, isAr]);

  const activeArticle = useMemo(() => {
    return (
      news.find((n) => n.id === selectedArticleId) ||
      filteredNews[0] ||
      news[0]
    );
  }, [news, filteredNews, selectedArticleId]);

  const displayedHeroImage = activeGalleryImage || activeArticle?.image;

  const getCategoryIcon = (cat: NewsArticle['category']) => {
    switch (cat) {
      case 'competitions':
        return Trophy;
      case 'gallery':
        return Camera;
      case 'achievements':
        return Award;
      default:
        return Megaphone;
    }
  };

  return (
    <div className="pb-10">
      <ScrollProgressRibbon />
      {/* Banner */}
      <section className="relative h-64 sm:h-72 pt-16 flex items-center overflow-hidden bg-[#03172e] border-b border-sky-400/25">
        <SafeImage
          src={IMAGES.heroSunset}
          alt={isAr ? 'أخبار نادي إرث' : 'Erth Club News'}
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
            <span className="text-[#38bdf8] font-semibold">{isAr ? 'الأخبار' : 'News'}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur-xl border border-sky-300/25 text-[#fb923c] flex items-center justify-center shadow-[0_6px_18px_rgba(2,19,39,0.5)]">
              <Newspaper className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                {isAr ? 'الأخبار' : 'News & Updates'}
              </h1>
              <p className="text-sm text-sky-100/90 mt-0.5">
                {isAr
                  ? 'كل ما هو جديد عن النادي من إنجازات، فعاليات، وتغطيات مميزة'
                  : 'All the latest club achievements, events, and photo coverage'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Master-Detail News Layout */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Right (RTL Start): News Filter & List */}
          <div className="lg:col-span-6 rounded-2xl erth-glass p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Newspaper className="w-5 h-5 text-[#f97316] dark:text-[#fb923c]" />
                <h2 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
                  {isAr ? 'أحدث الأخبار' : 'Latest News'}
                </h2>
              </div>

              <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as NewsCategoryId)}
                  aria-label={isAr ? 'تصفية حسب القسم' : 'Filter by category'}
                  className="h-9 px-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-xs font-medium text-slate-800 dark:text-sky-50 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8]"
                >
                  <option value="all">{isAr ? 'جميع الأقسام' : 'All Sections'}</option>
                  {NEWS_CATEGORIES.slice(1).map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {isAr ? cat.ar : cat.en}
                    </option>
                  ))}
                </select>

                <div className="relative flex-1 sm:w-44">
                  <Search className={`w-4 h-4 text-slate-400 dark:text-sky-200/60 absolute top-2.5 ${isAr ? 'left-3' : 'right-3'}`} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isAr ? 'ابحث في الأخبار...' : 'Search news...'}
                    className={`w-full h-9 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#0284c7] dark:focus:border-[#38bdf8] ${
                      isAr ? 'pr-3 pl-8' : 'pl-3 pr-8'
                    }`}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                      className={`absolute top-2 p-0.5 rounded-full text-slate-400 hover:text-[#f97316] cursor-pointer ${
                        isAr ? 'left-8' : 'right-8'
                      }`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Category Segmented Tabs with shared spring indicator */}
            <SegmentedTabs
              options={NEWS_CATEGORIES.map((c) => ({ id: c.id, label: isAr ? c.ar : c.en }))}
              value={categoryFilter}
              onChange={setCategoryFilter}
              layoutId="erth-news-cat-pill"
            />

            {/* News Cards List */}
            {filteredNews.length === 0 ? (
              <div className="py-12 rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 bg-white/45 dark:bg-[#041d38]/40 text-center text-sm text-slate-600 dark:text-sky-100/80">
                {news.length === 0
                  ? isAr
                    ? 'لا توجد أخبار منشورة حالياً.'
                    : 'No news articles have been published yet.'
                  : isAr
                    ? 'لا توجد أخبار مطابقة لبحثك حالياً.'
                    : 'No news articles match your current filter.'}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredNews.map((article) => {
                  const isSelected = activeArticle?.id === article.id;
                  const CatIcon = getCategoryIcon(article.category);
                  return (
                    <motion.button
                      key={article.id}
                      type="button"
                      whileHover={{ x: isAr ? -3 : 3 }}
                      whileTap={tactileTap}
                      onClick={() => {
                        onSelectArticle(article.id);
                        setActiveGalleryImage(null);
                      }}
                      className={`group w-full text-start rounded-xl border p-3.5 transition-all flex flex-col sm:flex-row gap-3.5 cursor-pointer ${
                        isSelected
                          ? 'border-[#f97316] dark:border-[#fb923c] bg-orange-500/10 dark:bg-[#083562]/70 shadow-[0_0_24px_rgba(249,115,22,0.18)]'
                          : 'erth-glass-subtle hover:border-[#f97316]/60 dark:hover:border-[#fb923c]/60'
                      }`}
                    >
                      <div className="w-full sm:w-36 h-28 rounded-lg overflow-hidden shrink-0">
                        <SafeImage
                          src={article.image}
                          alt={isAr ? article.title.ar : article.title.en}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f97316] dark:text-[#fb923c] mb-1">
                            <CatIcon className="w-3.5 h-3.5" />
                            <span>
                              {isAr ? article.categoryLabel.ar : article.categoryLabel.en}
                            </span>
                          </div>
                          <h3 className="font-display font-bold text-sm sm:text-base text-[#08203a] dark:text-white line-clamp-2">
                            {isAr ? article.title.ar : article.title.en}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-sky-50/75 mt-1 line-clamp-2">
                            {isAr ? article.summary.ar : article.summary.en}
                          </p>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-sky-100/60">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Calendar className="w-3.5 h-3.5" />
                            {isAr ? article.date.ar : article.date.en}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#0284c7] dark:text-[#38bdf8] font-semibold">
                            <span>{isAr ? 'اقرأ المزيد' : 'Read More'}</span>
                            <ArrowIcon className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Left (RTL End): Selected Article Detail with smooth crossfade */}
          {activeArticle ? (
            <AnimatePresence mode="wait">
              <motion.article
                key={activeArticle.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.28, ease: ERTH_EASE }}
                className="lg:col-span-6 rounded-2xl erth-glass p-6 space-y-5"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-sky-100/70">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span>{isAr ? 'الرئيسية' : 'Home'}</span>
                    <span>/</span>
                    <span>{isAr ? 'الأخبار' : 'News'}</span>
                    <span>/</span>
                    <span className="text-[#08203a] dark:text-white font-medium">
                      {isAr ? activeArticle.categoryLabel.ar : activeArticle.categoryLabel.en}
                    </span>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={tactileTap}
                    onClick={() => {
                      setCategoryFilter('all');
                      setSearchQuery('');
                    }}
                    className="inline-flex items-center gap-1 text-slate-600 dark:text-sky-100/80 hover:text-[#0284c7] dark:hover:text-[#38bdf8] cursor-pointer whitespace-nowrap"
                  >
                    <span>{isAr ? 'العودة إلى الأخبار' : 'Back to News'}</span>
                    <ArrowIcon className="w-3.5 h-3.5" />
                  </motion.button>
                </div>

                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#f97316] dark:text-[#fb923c] mb-1.5">
                    <Trophy className="w-3.5 h-3.5" />
                    <span>
                      {isAr ? activeArticle.categoryLabel.ar : activeArticle.categoryLabel.en}
                    </span>
                  </div>
                  <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#08203a] dark:text-white leading-snug">
                    {isAr ? activeArticle.title.ar : activeArticle.title.en}
                  </h2>
                  <div className="mt-2 flex items-center gap-4 text-xs text-slate-500 dark:text-sky-100/65 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#f97316] dark:text-[#fb923c]" />
                      {isAr ? activeArticle.date.ar : activeArticle.date.en}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-[#0284c7] dark:text-[#38bdf8]" />
                      {isAr ? activeArticle.author.ar : activeArticle.author.en}
                    </span>
                  </div>
                </div>

                {/* Hero Article Photo */}
                <div className="rounded-xl overflow-hidden border border-sky-900/15 dark:border-sky-300/20 aspect-video bg-[#03172e]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={displayedHeroImage}
                      initial={{ opacity: 0.3, scale: 1.02 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0.2 }}
                      transition={{ duration: 0.3, ease: ERTH_EASE }}
                      className="w-full h-full"
                    >
                      <SafeImage
                        src={displayedHeroImage}
                        alt={isAr ? activeArticle.title.ar : activeArticle.title.en}
                        className="w-full h-full object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Article Body */}
                <div className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-sky-50/90 leading-relaxed">
                  {activeArticle.body.map((para, i) => (
                    <p key={i}>{isAr ? para.ar : para.en}</p>
                  ))}
                </div>

                <div className="text-center py-2">
                  <p className="font-display font-bold text-base text-[#f97316] dark:text-[#fb923c]">
                    {isAr ? activeArticle.quote.ar : activeArticle.quote.en}
                  </p>
                </div>

                {/* Gallery Thumbnails with layoutId active ring */}
                <div className="grid grid-cols-4 gap-2.5">
                  {activeArticle.gallery.map((thumb, idx) => {
                    const selected = (activeGalleryImage || activeArticle.image) === thumb;
                    return (
                      <motion.button
                        key={`${thumb}-${idx}`}
                        type="button"
                        whileTap={tactileTap}
                        onClick={() => setActiveGalleryImage(thumb)}
                        className={`relative h-16 sm:h-20 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                          selected
                            ? 'border-transparent'
                            : 'border-sky-900/15 dark:border-sky-300/20 opacity-80 hover:opacity-100'
                        }`}
                      >
                        <SafeImage
                          src={thumb}
                          alt={`${isAr ? activeArticle.title.ar : activeArticle.title.en} ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        {selected && (
                          <motion.span
                            layoutId="erth-news-thumb-ring"
                            transition={ERTH_SPRING}
                            className="absolute inset-0 rounded-lg border-2 border-[#f97316] pointer-events-none"
                          />
                        )}
                      </motion.button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <LikeBurstButton
                    active={likedIds.includes(activeArticle.id)}
                    label={
                      likedIds.includes(activeArticle.id)
                        ? isAr
                          ? 'أعجبني الخبر'
                          : 'Appreciated'
                        : isAr
                          ? 'إعجاب بالخبر'
                          : 'Appreciate'
                    }
                    onToggle={() => toggleLikeArticle(activeArticle.id)}
                  />

                  <motion.button
                    type="button"
                    whileTap={tactileTap}
                    onClick={() => onNavigate('home')}
                    className="flex-1 min-w-[200px] py-3 px-5 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white font-bold text-sm shadow-[0_8px_24px_rgba(249,115,22,0.4)] inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <span>{isAr ? 'العودة إلى قائمة الأخبار' : 'Back to News & Home'}</span>
                    <ArrowIcon className="w-4 h-4" />
                  </motion.button>
                </div>
              </motion.article>
            </AnimatePresence>
          ) : (
            <div className="lg:col-span-6 rounded-2xl erth-glass p-10 flex flex-col items-center justify-center text-center gap-4">
              <Newspaper className="w-10 h-10 text-[#f97316] dark:text-[#fb923c]" />
              <div className="space-y-1">
                <h2 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
                  {isAr ? 'لا توجد أخبار لعرضها حالياً' : 'No News Selected'}
                </h2>
                <p className="text-sm text-slate-600 dark:text-sky-100/80">
                  {isAr
                    ? 'ستظهر تفاصيل الأخبار والتغطيات هنا فور نشرها من إدارة النادي.'
                    : 'Article details and photo coverage will appear here once published by the club.'}
                </p>
              </div>
              <motion.button
                type="button"
                whileTap={tactileTap}
                onClick={() => onNavigate('home')}
                className="px-6 py-2.5 rounded-full bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold shadow-[0_6px_22px_rgba(249,115,22,0.4)] inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{isAr ? 'العودة إلى الرئيسية' : 'Return Home'}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </motion.button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
