import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  Globe,
  History,
  Image as ImageIcon,
  Layers,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  DEFAULT_SITE_CONTENT,
  ERTH_LOGO_PATH,
  IMAGES,
} from '../data/clubData';
import {
  HeroSlide,
  HomeSectionId,
  Language,
  SiteBrandingConfig,
  SiteContentConfig,
  SiteFontPairId,
  SiteInterfaceRevision,
  SiteMediaConfig,
} from '../types';
import {
  evaluateImageDimensions,
  normalizeSiteContentConfig,
} from '../services/clubDomain';
import {
  SiteBrandingProvider,
  getFontPairCssValues,
} from './SiteBrandingContext';
import { ErthLogo } from './ErthLogo';
import { SafeImage } from './SafeImage';
import { GlassModal, tactileTap } from './MotionPrimitives';

type InterfaceTabId =
  | 'hero'
  | 'branding'
  | 'sections'
  | 'media'
  | 'content'
  | 'revisions';

type MediaTargetSlot =
  | 'branding.logoUrl'
  | 'branding.fallbackImageUrl'
  | 'media.aboutBannerImage'
  | 'media.activitiesBannerImage'
  | 'media.contactBannerImage'
  | 'media.aboutShowcaseImage'
  | `heroSlide.${number}`;

interface SiteInterfaceManagerPanelProps {
  language: Language;
  publishedContent: SiteContentConfig;
  draftContent: SiteContentConfig | null;
  revisionHistory: SiteInterfaceRevision[];
  onSaveDraft: (nextDraft: SiteContentConfig) => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onPublishDraft: (configToPublish: SiteContentConfig, note?: string) => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onDiscardDraft: () => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onRestoreRevision: (revisionId: string, publishImmediately?: boolean) => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  onResetDefaults: () => { ok: boolean; errorAr?: string; errorEn?: string } | void;
  showFeedback: (msg: string) => void;
}

const FONT_OPTIONS: { id: SiteFontPairId; ar: string; en: string; sample: string }[] = [
  {
    id: 'cairo_tajawal',
    ar: 'Cairo + Tajawal (الهوية الرسمية الافتراضية)',
    en: 'Cairo + Tajawal (Official Default)',
    sample: 'نصنع الحاضر ونترك إرث المستقبل',
  },
  {
    id: 'tajawal_cairo',
    ar: 'Tajawal + Cairo (عناوين ناعمة)',
    en: 'Tajawal + Cairo (Soft Display)',
    sample: 'من الفكرة إلى الريادة',
  },
  {
    id: 'ibm_plex_arabic',
    ar: 'IBM Plex Sans Arabic (عصري وهندسي)',
    en: 'IBM Plex Sans Arabic (Modern Geometric)',
    sample: 'بيئة شبابية للإبداع والقيادة',
  },
  {
    id: 'system_arabic',
    ar: 'خط النظام العربي السريع',
    en: 'System Arabic Sans',
    sample: 'نادي إرث الشبابي',
  },
];

const BRAND_PALETTE_PRESETS: {
  id: string;
  ar: string;
  en: string;
  colors: Pick<
    SiteBrandingConfig,
    'primaryColor' | 'secondaryColor' | 'surfaceBgColor' | 'textColor' | 'buttonTextColor'
  >;
}[] = [
  {
    id: 'erth_official',
    ar: 'أزرق محيطي وبرتقالي (الافتراضي)',
    en: 'Oceanic Navy & Orange (Default)',
    colors: {
      primaryColor: '#f97316',
      secondaryColor: '#38bdf8',
      surfaceBgColor: '#03172e',
      textColor: '#ffffff',
      buttonTextColor: '#ffffff',
    },
  },
  {
    id: 'emerald_gold',
    ar: 'زمردي وذهبي تراثي',
    en: 'Heritage Emerald & Gold',
    colors: {
      primaryColor: '#d97706',
      secondaryColor: '#10b981',
      surfaceBgColor: '#062c24',
      textColor: '#ffffff',
      buttonTextColor: '#ffffff',
    },
  },
  {
    id: 'royal_indigo',
    ar: 'نيلي ملكي وفيروزي',
    en: 'Royal Indigo & Cyan',
    colors: {
      primaryColor: '#6366f1',
      secondaryColor: '#06b6d4',
      surfaceBgColor: '#0f172a',
      textColor: '#ffffff',
      buttonTextColor: '#ffffff',
    },
  },
  {
    id: 'crimson_sand',
    ar: 'مرجاني وعاجي دافئ',
    en: 'Coral Crimson & Sky',
    colors: {
      primaryColor: '#e11d48',
      secondaryColor: '#fb923c',
      surfaceBgColor: '#1e1b2e',
      textColor: '#ffffff',
      buttonTextColor: '#ffffff',
    },
  },
];

const SECTION_LABELS: Record<HomeSectionId, { ar: string; en: string }> = {
  activities: { ar: 'قسم مجالات الأنشطة (9 مسارات)', en: 'Club Activities Grid' },
  events: { ar: 'قسم الفعاليات القادمة', en: 'Upcoming Events' },
  news: { ar: 'قسم أحدث الأخبار', en: 'Latest News' },
  membership: { ar: 'بطاقة دعوة الانضمام للعضوية', en: 'Membership Join CTA' },
};

const MEDIA_PRESETS: { labelAr: string; labelEn: string; url: string }[] = [
  { labelAr: 'المخيم الشبابي', labelEn: 'Youth Camp Event', url: IMAGES.campEvent },
  { labelAr: 'مبنى النادي', labelEn: 'Club Building', url: IMAGES.clubBuilding },
  { labelAr: 'قمة إبداع شبابية', labelEn: 'Youth Summit Sunset', url: IMAGES.heroSunset },
  { labelAr: 'ورشة عمل شبابية', labelEn: 'Workshop Seminar', url: IMAGES.workshopSeminar },
  { labelAr: 'حلقات القراءة الثقافية', labelEn: 'Cultural Reading Circles', url: IMAGES.readingCircle },
  { labelAr: 'تكريم الابتكار التقني', labelEn: 'Tech Innovation Award', url: IMAGES.techAward },
  { labelAr: 'لقاء خارجي للشباب', labelEn: 'Outdoor Team', url: IMAGES.outdoorTeam },
  { labelAr: 'شعار إرث الرسمي', labelEn: 'Official Erth Logo', url: ERTH_LOGO_PATH },
];

export const SiteInterfaceManagerPanel: React.FC<SiteInterfaceManagerPanelProps> = ({
  language,
  publishedContent,
  draftContent,
  revisionHistory,
  onSaveDraft,
  onPublishDraft,
  onDiscardDraft,
  onRestoreRevision,
  onResetDefaults,
  showFeedback,
}) => {
  const isAr = language === 'ar';
  const normalizedPublished = useMemo(
    () => normalizeSiteContentConfig(publishedContent),
    [publishedContent]
  );
  const initialWorkingCopy = useMemo(
    () => normalizeSiteContentConfig(draftContent || publishedContent),
    [draftContent, publishedContent]
  );

  const [activeTab, setActiveTab] = useState<InterfaceTabId>('hero');
  const [draft, setDraft] = useState<SiteContentConfig>(initialWorkingCopy);
  const [showEnglishFields, setShowEnglishFields] = useState(false);
  const [publishNote, setPublishNote] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewSlideIdx, setPreviewSlideIdx] = useState(0);

  // Media Studio state
  const [targetSlot, setTargetSlot] = useState<MediaTargetSlot>('media.aboutBannerImage');
  const [candidateImageUrl, setCandidateImageUrl] = useState<string>(
    initialWorkingCopy.media?.aboutBannerImage || IMAGES.heroSunset
  );
  const [candidateMeta, setCandidateMeta] = useState<{
    width: number;
    height: number;
    byteSize?: number;
    quality: 'high' | 'acceptable' | 'low';
    warningAr?: string;
    warningEn?: string;
  } | null>(null);
  const [mediaCheckError, setMediaCheckError] = useState('');
  const mediaFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(normalizeSiteContentConfig(draftContent || publishedContent));
  }, [draftContent, publishedContent]);

  const hasUnsavedLocalEdits = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(normalizedPublished),
    [draft, normalizedPublished]
  );
  const hasStoredDraft = Boolean(draftContent);

  const draftBranding = draft.branding!;
  const draftMedia = draft.media!;
  const draftSlides = draft.heroSlides || [];
  const draftSectionOrder = draft.sectionOrder || ['activities', 'events', 'news', 'membership'];
  const draftSectionMeta = draft.sectionMeta!;

  const inspectImageSource = (src: string, byteSize?: number) => {
    setCandidateImageUrl(src);
    setMediaCheckError('');
    setCandidateMeta(null);
    if (!src.trim()) return;

    if (typeof window === 'undefined' || typeof window.Image === 'undefined') {
      return;
    }

    const img = new window.Image();
    img.onload = () => {
      const check = evaluateImageDimensions(img.naturalWidth, img.naturalHeight, byteSize);
      setCandidateMeta({
        width: img.naturalWidth,
        height: img.naturalHeight,
        byteSize,
        ...check,
      });
    };
    img.onerror = () => {
      setMediaCheckError(
        isAr
          ? 'تعذر تحميل الصورة من هذا المصدر؛ تأكد من سلامة الرابط أو الملف.'
          : 'Could not load image from this source.'
      );
    };
    img.src = src;
  };

  const handleUploadLocalImage = (file?: File | null) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setMediaCheckError(
        isAr
          ? 'يرجى رفع صورة بصيغة PNG أو JPG أو WEBP فقط.'
          : 'Only PNG, JPG, or WEBP images are supported.'
      );
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setMediaCheckError(
        isAr
          ? 'حجم الملف يتجاوز 3MB؛ يرجى ضغط الصورة قبل الرفع لضمان استقرار التخزين المحلي.'
          : 'Image exceeds 3MB; please compress before uploading.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        inspectImageSource(reader.result, file.size);
      }
    };
    reader.readAsDataURL(file);
  };

  const applyCandidateImageToSlot = () => {
    const cleanUrl = candidateImageUrl.trim();
    if (!cleanUrl) return;

    if (targetSlot === 'branding.logoUrl') {
      setDraft((prev) => ({
        ...prev,
        branding: { ...prev.branding!, logoUrl: cleanUrl },
      }));
    } else if (targetSlot === 'branding.fallbackImageUrl') {
      setDraft((prev) => ({
        ...prev,
        branding: { ...prev.branding!, fallbackImageUrl: cleanUrl },
      }));
    } else if (targetSlot.startsWith('media.')) {
      const key = targetSlot.replace('media.', '') as keyof SiteMediaConfig;
      setDraft((prev) => ({
        ...prev,
        media: { ...prev.media!, [key]: cleanUrl },
      }));
    } else if (targetSlot.startsWith('heroSlide.')) {
      const idx = Number(targetSlot.replace('heroSlide.', ''));
      setDraft((prev) => ({
        ...prev,
        heroSlides: (prev.heroSlides || []).map((s, i) =>
          i === idx ? { ...s, image: cleanUrl } : s
        ),
      }));
    }

    showFeedback(
      isAr
        ? 'تم تطبيق الصورة في المسودة الحالية — يمكنك المعاينة أو الحفظ الآن.'
        : 'Image applied to current draft.'
    );
  };

  const handleMoveSection = (sectionId: HomeSectionId, direction: -1 | 1) => {
    const idx = draftSectionOrder.indexOf(sectionId);
    const nextIdx = idx + direction;
    if (idx < 0 || nextIdx < 0 || nextIdx >= draftSectionOrder.length) return;
    const copy = [...draftSectionOrder];
    const [removed] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, removed);
    setDraft((prev) => ({ ...prev, sectionOrder: copy }));
  };

  const handleAddHeroSlide = () => {
    const nextIdx = draftSlides.length + 1;
    const created: HeroSlide = {
      id: `slide-custom-${Date.now()}`,
      image: IMAGES.heroSunset,
      eyebrow: { ar: `شريحة مميزة #${nextIdx}`, en: `Featured Slide #${nextIdx}` },
      titlePart1: { ar: 'معاً نصنع', en: 'Together Shaping' },
      titleHighlight: { ar: 'أثراً مستداماً', en: 'Lasting Impact' },
      subtitle: {
        ar: 'نفتح الآفاق أمام الشباب لإطلاق مبادرات نوعية تخدم المجتمع.',
        en: 'Empowering young leaders to launch meaningful community initiatives.',
      },
    };
    setDraft((prev) => ({
      ...prev,
      heroSlides: [...(prev.heroSlides || []), created],
    }));
  };

  const handleMoveSlide = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draftSlides.length) return;
    const copy = [...draftSlides];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setDraft((prev) => ({ ...prev, heroSlides: copy }));
  };

  const handleRemoveSlide = (index: number) => {
    if (draftSlides.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      heroSlides: (prev.heroSlides || []).filter((_, i) => i !== index),
    }));
  };

  const handleSaveDraftClick = () => {
    const res = onSaveDraft(draft);
    if (res && !res.ok) {
      showFeedback(isAr ? res.errorAr || 'تعذر حفظ المسودة.' : res.errorEn || 'Save failed.');
      return;
    }
    showFeedback(
      isAr
        ? 'تم حفظ المسودة في المتصفح دون التأثير على واجهة الزوار بعد.'
        : 'Draft saved locally without affecting live visitors yet.'
    );
  };

  const handlePublishClick = () => {
    const res = onPublishDraft(draft, publishNote);
    if (res && !res.ok) {
      showFeedback(isAr ? res.errorAr || 'تعذر نشر التعديلات.' : res.errorEn || 'Publish failed.');
      return;
    }
    setPublishNote('');
    showFeedback(
      isAr
        ? 'تم اعتماد ونشر واجهة الموقع بنجاح وحفظ النسخة السابقة في سجل الإصدارات.'
        : 'Site interface published cleanly and previous version archived.'
    );
  };

  const handleDiscardClick = () => {
    const res = onDiscardDraft();
    if (res && !res.ok) {
      showFeedback(isAr ? res.errorAr || 'تعذر إلغاء المسودة.' : res.errorEn || 'Discard failed.');
      return;
    }
    setDraft(normalizedPublished);
    showFeedback(
      isAr
        ? 'تم التراجع عن التغييرات غير المنشورة والعودة للنسخة المعتمدة.'
        : 'Unpublished changes discarded.'
    );
  };

  const handleResetDefaultsClick = () => {
    const res = onResetDefaults();
    if (res && !res.ok) {
      showFeedback(isAr ? res.errorAr || 'تعذر الاستعادة.' : res.errorEn || 'Reset failed.');
      return;
    }
    setDraft(normalizeSiteContentConfig(DEFAULT_SITE_CONTENT));
    showFeedback(
      isAr
        ? 'تمت استعادة الإعدادات الافتراضية لنادي إرث.'
        : 'Restored default Erth Club site interface settings.'
    );
  };

  const previewFonts = getFontPairCssValues(draftBranding.fontPair);
  const previewSlide = draftSlides[previewSlideIdx % Math.max(1, draftSlides.length)] || draftSlides[0];

  const subTabs: { id: InterfaceTabId; ar: string; en: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'hero', ar: 'الواجهة الرئيسية', en: 'Hero Banner', icon: Sparkles },
    { id: 'branding', ar: 'الهوية والألوان والخطوط', en: 'Branding & Theme', icon: Palette },
    { id: 'sections', ar: 'ترتيب وإظهار الأقسام', en: 'Page Sections', icon: Layers },
    { id: 'media', ar: 'استوديو الصور والوسائط', en: 'Media Studio', icon: ImageIcon },
    { id: 'content', ar: 'النصوص والتواصل والتذييل', en: 'Copy & Contact', icon: Type },
    { id: 'revisions', ar: `سجل النسخ (${revisionHistory.length})`, en: `History (${revisionHistory.length})`, icon: History },
  ];

  return (
    <div className="space-y-5" dir={isAr ? 'rtl' : 'ltr'}>
      {/* Header Control Bar */}
      <div className="rounded-2xl erth-glass p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sky-900/10 dark:border-sky-300/18 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <Globe className="w-5 h-5 text-[#38bdf8]" />
              <h2 className="font-display font-extrabold text-xl text-[#08203a] dark:text-white">
                {isAr ? 'إدارة واجهة الموقع' : 'Site Interface Management'}
              </h2>
              {hasUnsavedLocalEdits || hasStoredDraft ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-600 dark:text-amber-300 text-[11px] font-bold">
                  <FileText className="w-3 h-3" />
                  {isAr ? 'مسودة غير منشورة' : 'Unpublished Draft'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  {isAr ? 'متطابق مع المنشور للزوار' : 'Synced With Live Site'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 dark:text-sky-100/75 max-w-3xl leading-relaxed">
              {isAr
                ? 'تحكم في الواجهة الرئيسية، الهوية البصرية، الألوان، الخطوط، ترتيب الأقسام، والصور مع معاينة حية قبل اعتماد النشر.'
                : 'Customize the hero, branding, colors, typography, section order, and media with live pre-publish preview.'}
            </p>
          </div>

          {/* Primary Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              type="button"
              whileTap={tactileTap}
              onClick={() => setPreviewOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-sky-500/35 bg-sky-500/10 text-[#0284c7] dark:text-[#38bdf8] hover:bg-sky-500/20 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{isAr ? 'معاينة قبل النشر' : 'Preview'}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={tactileTap}
              onClick={handleSaveDraftClick}
              className="px-3.5 py-2 rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isAr ? 'حفظ كمسودة' : 'Save Draft'}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={tactileTap}
              onClick={handlePublishClick}
              className="px-4 py-2 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_6px_18px_rgba(249,115,22,0.38)] cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isAr ? 'اعتماد ونشر للزوار' : 'Publish Live'}</span>
            </motion.button>

            {(hasUnsavedLocalEdits || hasStoredDraft) && (
              <button
                type="button"
                onClick={handleDiscardClick}
                className="px-3 py-2 rounded-xl border border-red-500/30 text-red-600 dark:text-red-300 hover:bg-red-500/10 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{isAr ? 'إلغاء المسودة' : 'Discard Draft'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleResetDefaultsClick}
              className="px-3 py-2 rounded-xl border border-sky-900/15 dark:border-sky-300/25 text-slate-600 dark:text-sky-100/80 hover:border-[#f97316] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isAr ? 'الافتراضي' : 'Defaults'}</span>
            </button>
          </div>
        </div>

        {/* Transparency & Security Guardrail Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-[11px]">
          <div className="rounded-xl border border-sky-500/25 bg-sky-500/8 px-3.5 py-2.5 flex items-start gap-2.5 text-sky-900 dark:text-sky-100/90">
            <AlertTriangle className="w-4 h-4 text-[#0284c7] dark:text-[#38bdf8] shrink-0 mt-0.5" />
            <span>
              {isAr
                ? 'نطاق التخزين الحالي: يتم حفظ الإعدادات والصور محلياً في المتصفح (localStorage). الحفظ الدائم المشترك عبر جميع الأجهزة يتطلب ربط قاعدة بيانات وتخزين ملفات (Supabase) لاحقاً.'
                : 'Current storage scope: Settings & uploaded images persist locally in browser storage (localStorage). Cross-device server persistence requires Supabase DB + Storage later.'}
            </span>
          </div>
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3.5 py-2.5 flex items-start gap-2.5 text-emerald-900 dark:text-emerald-100/90">
            <ShieldAlert className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0 mt-0.5" />
            <span>
              {isAr
                ? 'حماية الحسابات والأدوار: هذا القسم مخصص للمحتوى والمظهر فقط، ولا يسمح بتعديل تسجيل الدخول أو الصلاحيات أو حسابات الأعضاء والمنظمين.'
                : 'Security boundary: This workspace edits visual presentation & copy only; login, roles, and permissions remain protected.'}
            </span>
          </div>
        </div>

        {/* Sub-Module Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {subTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#f97316] text-white shadow-[0_6px_16px_rgba(249,115,22,0.34)]'
                      : 'erth-glass-subtle text-slate-700 dark:text-sky-100/85 hover:border-[#f97316]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{isAr ? tab.ar : tab.en}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowEnglishFields((prev) => !prev)}
            className="px-3 py-1.5 rounded-lg border border-sky-900/15 dark:border-sky-300/20 text-[11px] font-bold text-slate-600 dark:text-sky-100/80 hover:border-[#38bdf8] cursor-pointer"
          >
            {showEnglishFields
              ? isAr
                ? 'إخفاء الحقول الإنجليزية'
                : 'Hide EN Fields'
              : isAr
                ? 'تحرير النسخة الإنجليزية أيضاً (اختياري)'
                : 'Edit English Fields'}
          </button>
        </div>
      </div>

      {/* TAB 1: HERO BANNER & SLIDES */}
      {activeTab === 'hero' && (
        <div className="rounded-2xl erth-glass p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white">
                {isAr ? 'نصوص الواجهة الرئيسية والأزرار' : 'Main Hero Headline & CTAs'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-sky-100/70">
                {isAr
                  ? 'تحديث العنوان الرئيسي والتمهيد والأزرار التفاعلية في واجهة الصفحة الرئيسية.'
                  : 'Update the primary hero copy and CTA labels.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'العبارة التمهيدية (Eyebrow)' : 'Hero Eyebrow (AR)'}
              </label>
              <input
                type="text"
                value={draft.heroEyebrow.ar}
                onChange={(e) =>
                  setDraft({ ...draft, heroEyebrow: { ...draft.heroEyebrow, ar: e.target.value } })
                }
                className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'العنوان الرئيسي — الجزء الأول' : 'Hero Headline Part 1 (AR)'}
              </label>
              <input
                type="text"
                value={draft.heroTitlePart1?.ar || ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    heroTitlePart1: { ar: e.target.value, en: draft.heroTitlePart1?.en || '' },
                  })
                }
                className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'العنوان المميّز باللون الأساسي' : 'Hero Highlighted Word (AR)'}
              </label>
              <input
                type="text"
                value={draft.heroTitleHighlight?.ar || ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    heroTitleHighlight: {
                      ar: e.target.value,
                      en: draft.heroTitleHighlight?.en || '',
                    },
                  })
                }
                className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'نص الزر الأساسي (CTA)' : 'Primary CTA Label (AR)'}
              </label>
              <input
                type="text"
                value={draft.heroPrimaryCtaLabel?.ar || ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    heroPrimaryCtaLabel: {
                      ar: e.target.value,
                      en: draft.heroPrimaryCtaLabel?.en || 'Explore Activities',
                    },
                  })
                }
                className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div className="md:col-span-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'نص الزر الثانوي (الفيديو)' : 'Secondary CTA Label (AR)'}
              </label>
              <input
                type="text"
                value={draft.heroSecondaryCtaLabel?.ar || ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    heroSecondaryCtaLabel: {
                      ar: e.target.value,
                      en: draft.heroSecondaryCtaLabel?.en || 'Watch Video',
                    },
                  })
                }
                className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div className="md:col-span-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'الوصف التعريفي أسفل العنوان' : 'Hero Subtitle (AR)'}
              </label>
              <input
                type="text"
                value={draft.heroSubtitle.ar}
                onChange={(e) =>
                  setDraft({ ...draft, heroSubtitle: { ...draft.heroSubtitle, ar: e.target.value } })
                }
                className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {showEnglishFields && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl border border-sky-500/20 bg-sky-500/5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                  Hero Eyebrow (EN)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={draft.heroEyebrow.en}
                  onChange={(e) =>
                    setDraft({ ...draft, heroEyebrow: { ...draft.heroEyebrow, en: e.target.value } })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                  Headline Part 1 + Highlight (EN)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={draft.heroTitlePart1?.en || ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        heroTitlePart1: { ar: draft.heroTitlePart1?.ar || '', en: e.target.value },
                      })
                    }
                    className="h-9 px-2.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={draft.heroTitleHighlight?.en || ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        heroTitleHighlight: {
                          ar: draft.heroTitleHighlight?.ar || '',
                          en: e.target.value,
                        },
                      })
                    }
                    className="h-9 px-2.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1">
                  Hero Subtitle (EN)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={draft.heroSubtitle.en}
                  onChange={(e) =>
                    setDraft({ ...draft, heroSubtitle: { ...draft.heroSubtitle, en: e.target.value } })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>
          )}

          {/* Hero Slides Management */}
          <div className="pt-4 border-t border-sky-900/10 dark:border-sky-300/18 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-display font-bold text-sm text-[#08203a] dark:text-white">
                  {isAr ? `شرائح العرض الترويجي (${draftSlides.length})` : `Hero Slides (${draftSlides.length})`}
                </h4>
                <p className="text-xs text-slate-500 dark:text-sky-100/70">
                  {isAr
                    ? 'الشريحة الأولى تستهلك النصوص الأساسية أعلاه عند التفعيل، ويمكنك إضافة وتعديل وترتيب الشرائح الإضافية.'
                    : 'Add, reorder, edit copy, or swap background photos for each hero slide.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddHeroSlide}
                className="px-3.5 py-2 rounded-xl bg-sky-500/15 border border-sky-500/35 text-[#0284c7] dark:text-[#38bdf8] hover:bg-sky-500/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'إضافة شريحة جديدة' : 'Add Hero Slide'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {draftSlides.map((slide, idx) => (
                <div
                  key={slide.id}
                  className="rounded-xl erth-glass-subtle p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center"
                >
                  <div className="lg:col-span-3 space-y-2">
                    <div className="relative h-28 rounded-xl overflow-hidden border border-sky-300/20 bg-[#03172e]">
                      <SafeImage
                        src={slide.image}
                        alt={slide.eyebrow.ar}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-bold">
                        #{idx + 1}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setTargetSlot(`heroSlide.${idx}`);
                        inspectImageSource(slide.image);
                        setActiveTab('media');
                      }}
                      className="w-full py-1.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 text-[11px] font-bold text-[#0284c7] dark:text-[#38bdf8] hover:border-[#f97316] cursor-pointer"
                    >
                      {isAr ? 'تغيير صورة الشريحة من الاستوديو' : 'Swap Photo in Media Studio'}
                    </button>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-sky-100/75 mb-1">
                        {isAr ? 'تمهيد الشريحة (عربي)' : 'Slide Eyebrow (AR)'}
                      </label>
                      <input
                        type="text"
                        value={slide.eyebrow.ar}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraft((prev) => ({
                            ...prev,
                            heroSlides: (prev.heroSlides || []).map((s, i) =>
                              i === idx ? { ...s, eyebrow: { ...s.eyebrow, ar: val } } : s
                            ),
                          }));
                        }}
                        className="w-full h-9 px-3 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-sky-100/75 mb-1">
                        {isAr ? 'عنوان الشريحة + التمييز (عربي)' : 'Title + Highlight (AR)'}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={slide.titlePart1.ar}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraft((prev) => ({
                              ...prev,
                              heroSlides: (prev.heroSlides || []).map((s, i) =>
                                i === idx ? { ...s, titlePart1: { ...s.titlePart1, ar: val } } : s
                              ),
                            }));
                          }}
                          className="h-9 px-2.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          value={slide.titleHighlight.ar}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraft((prev) => ({
                              ...prev,
                              heroSlides: (prev.heroSlides || []).map((s, i) =>
                                i === idx
                                  ? { ...s, titleHighlight: { ...s.titleHighlight, ar: val } }
                                  : s
                              ),
                            }));
                          }}
                          className="h-9 px-2.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-sky-100/75 mb-1">
                        {isAr ? 'النص الفرعي للشريحة' : 'Slide Subtitle (AR)'}
                      </label>
                      <input
                        type="text"
                        value={slide.subtitle.ar}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraft((prev) => ({
                            ...prev,
                            heroSlides: (prev.heroSlides || []).map((s, i) =>
                              i === idx ? { ...s, subtitle: { ...s.subtitle, ar: val } } : s
                            ),
                          }));
                        }}
                        className="w-full h-9 px-3 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="lg:col-span-2 flex lg:flex-col items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveSlide(idx, -1)}
                      aria-label={isAr ? 'تحريك لأعلى' : 'Move up'}
                      className="p-2 rounded-lg border border-sky-900/15 dark:border-sky-300/25 disabled:opacity-35 hover:border-[#38bdf8] cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === draftSlides.length - 1}
                      onClick={() => handleMoveSlide(idx, 1)}
                      aria-label={isAr ? 'تحريك لأسفل' : 'Move down'}
                      className="p-2 rounded-lg border border-sky-900/15 dark:border-sky-300/25 disabled:opacity-35 hover:border-[#38bdf8] cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={draftSlides.length <= 1}
                      onClick={() => handleRemoveSlide(idx)}
                      aria-label={isAr ? 'حذف الشريحة' : 'Delete slide'}
                      className="p-2 rounded-lg border border-red-500/30 text-red-500 disabled:opacity-30 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BRANDING, COLORS, FONTS & LOGO */}
      {activeTab === 'branding' && (
        <div className="rounded-2xl erth-glass p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white">
                {isAr ? 'إدارة الهوية البصرية والألوان والخطوط' : 'Visual Identity, Colors & Typography'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-sky-100/70">
                {isAr
                  ? 'اختر لوحة ألوان جاهزة أو خصص الألوان الأساسية والخطوط واسم وشعار النادي.'
                  : 'Apply preset palettes or fine-tune brand colors, Arabic fonts, club name, and logo.'}
              </p>
            </div>
          </div>

          {/* Preset Palettes */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700 dark:text-sky-50">
              {isAr ? 'قوالب ألوان مقترحة' : 'Preset Color Palettes'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {BRAND_PALETTE_PRESETS.map((preset) => {
                const isSelected =
                  draftBranding.primaryColor.toLowerCase() ===
                    preset.colors.primaryColor.toLowerCase() &&
                  draftBranding.secondaryColor.toLowerCase() ===
                    preset.colors.secondaryColor.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        branding: { ...prev.branding!, ...preset.colors },
                      }))
                    }
                    className={`rounded-xl p-3 text-start border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#f97316] bg-orange-500/10'
                        : 'erth-glass-subtle hover:border-[#38bdf8]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-2">
                      <span
                        className="w-5 h-5 rounded-full border border-white/30"
                        style={{ backgroundColor: preset.colors.primaryColor }}
                      />
                      <span
                        className="w-5 h-5 rounded-full border border-white/30"
                        style={{ backgroundColor: preset.colors.secondaryColor }}
                      />
                      <span
                        className="w-5 h-5 rounded-full border border-white/30"
                        style={{ backgroundColor: preset.colors.surfaceBgColor }}
                      />
                    </div>
                    <div className="text-xs font-bold text-[#08203a] dark:text-white">
                      {isAr ? preset.ar : preset.en}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Pickers */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {(
              [
                { key: 'primaryColor' as const, ar: 'اللون الأساسي (الأزرار والتمييز)', en: 'Primary Accent' },
                { key: 'secondaryColor' as const, ar: 'اللون الثانوي', en: 'Secondary Accent' },
                { key: 'surfaceBgColor' as const, ar: 'لون خلفية الواجهات', en: 'Hero Surface' },
                { key: 'textColor' as const, ar: 'لون نص الواجهة', en: 'Hero Text Color' },
                { key: 'buttonTextColor' as const, ar: 'لون نص الأزرار', en: 'Button Text' },
              ] as const
            ).map((item) => (
              <div key={item.key} className="rounded-xl erth-glass-subtle p-3 space-y-2">
                <label className="block text-[11px] font-bold text-slate-700 dark:text-sky-50">
                  {isAr ? item.ar : item.en}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={draftBranding[item.key]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        branding: { ...prev.branding!, [item.key]: e.target.value },
                      }))
                    }
                    className="w-9 h-9 rounded-lg border-0 bg-transparent cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={draftBranding[item.key]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        branding: { ...prev.branding!, [item.key]: e.target.value },
                      }))
                    }
                    className="w-full h-8 px-2 rounded-lg border border-sky-900/15 dark:border-sky-300/20 bg-white/75 dark:bg-[#021327]/55 font-mono text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Font Selector & Club Name */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50">
                {isAr ? 'خطوط الموقع المعتمدة' : 'Site Typography Pair'}
              </label>
              <div className="space-y-2">
                {FONT_OPTIONS.map((font) => {
                  const active = draftBranding.fontPair === font.id;
                  const cssVals = getFontPairCssValues(font.id);
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          branding: { ...prev.branding!, fontPair: font.id },
                        }))
                      }
                      className={`w-full rounded-xl p-3 text-start border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        active
                          ? 'border-[#f97316] bg-orange-500/10'
                          : 'erth-glass-subtle hover:border-[#38bdf8]'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-[#08203a] dark:text-white">
                          {isAr ? font.ar : font.en}
                        </div>
                        <div
                          className="text-xs text-slate-500 dark:text-sky-100/75 mt-0.5"
                          style={{ fontFamily: cssVals.display }}
                        >
                          {font.sample}
                        </div>
                      </div>
                      {active && <Check className="w-4 h-4 text-[#f97316] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                  {isAr ? 'اسم النادي الظاهر في الرأس والتذييل (عربي)' : 'Club Brand Name (AR)'}
                </label>
                <input
                  type="text"
                  value={draftBranding.clubName.ar}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      branding: {
                        ...prev.branding!,
                        clubName: { ...prev.branding!.clubName, ar: e.target.value },
                      },
                    }))
                  }
                  className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
                />
              </div>
              {showEnglishFields && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                    Club Brand Name (EN)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={draftBranding.clubName.en}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        branding: {
                          ...prev.branding!,
                          clubName: { ...prev.branding!.clubName, en: e.target.value },
                        },
                      }))
                    }
                    className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              )}

              {/* Live Logo & Fallback Quick Preview */}
              <div className="rounded-xl erth-glass-subtle p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <SiteBrandingProvider branding={draftBranding}>
                      <ErthLogo size="md" />
                    </SiteBrandingProvider>
                    <div>
                      <div className="text-xs font-bold text-[#08203a] dark:text-white">
                        {isAr ? 'الشعار المعتمد حالياً' : 'Active Club Logo'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-sky-100/70 truncate max-w-[200px]" dir="ltr">
                        {draftBranding.logoUrl || ERTH_LOGO_PATH}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTargetSlot('branding.logoUrl');
                      inspectImageSource(draftBranding.logoUrl);
                      setActiveTab('media');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-sky-500/35 text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] hover:bg-sky-500/10 cursor-pointer"
                  >
                    {isAr ? 'تغيير الشعار' : 'Change Logo'}
                  </button>
                </div>

                {/* Live Theme Preview Strip */}
                <div
                  className="rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 border border-white/15"
                  style={{
                    backgroundColor: draftBranding.surfaceBgColor,
                    color: draftBranding.textColor,
                    fontFamily: previewFonts.display,
                  }}
                >
                  <div>
                    <div className="text-[11px] font-bold" style={{ color: draftBranding.secondaryColor }}>
                      {draft.heroEyebrow.ar}
                    </div>
                    <div className="text-sm font-extrabold">
                      {draft.heroTitlePart1?.ar}{' '}
                      <span style={{ color: draftBranding.primaryColor }}>
                        {draft.heroTitleHighlight?.ar}
                      </span>
                    </div>
                  </div>
                  <span
                    className="px-3.5 py-1.5 rounded-full text-xs font-bold shadow"
                    style={{
                      backgroundColor: draftBranding.primaryColor,
                      color: draftBranding.buttonTextColor,
                    }}
                  >
                    {draft.heroPrimaryCtaLabel?.ar || 'اكتشف أنشطتنا'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: HOMEPAGE SECTIONS ORDER & VISIBILITY */}
      {activeTab === 'sections' && (
        <div className="rounded-2xl erth-glass p-6 space-y-5">
          <div>
            <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white">
              {isAr ? 'إدارة أقسام الصفحة الرئيسية وترتيبها' : 'Homepage Sections Ordering & Content'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-sky-100/70">
              {isAr
                ? 'أعد ترتيب الأقسام الرئيسية، أو أخفِ قسماً مؤقتاً، أو خصص عنوانه ووصفه ونص الزر الخاص به.'
                : 'Reorder homepage sections, toggle visibility, or customize section titles and descriptions.'}
            </p>
          </div>

          <div className="space-y-3">
            {draftSectionOrder.map((secId, index) => {
              const visible = draft.visibleSections[secId];
              const meta = draftSectionMeta[secId];
              const label = SECTION_LABELS[secId];
              return (
                <div
                  key={secId}
                  className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                    visible
                      ? 'erth-glass-subtle border-sky-500/25'
                      : 'border-dashed border-slate-400/35 opacity-75'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-lg bg-[#08203a] dark:bg-white/10 text-white text-xs font-bold flex items-center justify-center tabular-nums">
                        {index + 1}
                      </span>
                      <div>
                        <div className="font-display font-bold text-sm text-[#08203a] dark:text-white">
                          {isAr ? label.ar : label.en}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-sky-100/65">
                          {visible
                            ? isAr
                              ? 'ظاهر للزوار في الصفحة الرئيسية'
                              : 'Visible on Homepage'
                            : isAr
                              ? 'مخفي حالياً من الصفحة الرئيسية'
                              : 'Hidden from Homepage'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-sky-900/15 dark:border-sky-300/25 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={visible}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              visibleSections: {
                                ...prev.visibleSections,
                                [secId]: e.target.checked,
                              },
                            }))
                          }
                          className="accent-[#f97316]"
                        />
                        <span>{visible ? (isAr ? 'مفعّل' : 'Shown') : (isAr ? 'مخفي' : 'Hidden')}</span>
                      </label>

                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMoveSection(secId, -1)}
                        aria-label={isAr ? 'نقل للأعلى' : 'Move Up'}
                        className="p-2 rounded-lg border border-sky-900/15 dark:border-sky-300/25 disabled:opacity-35 hover:border-[#38bdf8] cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === draftSectionOrder.length - 1}
                        onClick={() => handleMoveSection(secId, 1)}
                        aria-label={isAr ? 'نقل للأسفل' : 'Move Down'}
                        className="p-2 rounded-lg border border-sky-900/15 dark:border-sky-300/25 disabled:opacity-35 hover:border-[#38bdf8] cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-sky-900/10 dark:border-sky-300/15">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-sky-100/75 mb-1">
                        {isAr ? 'عنوان القسم (عربي)' : 'Section Title (AR)'}
                      </label>
                      <input
                        type="text"
                        value={meta.title.ar}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraft((prev) => ({
                            ...prev,
                            sectionMeta: {
                              ...prev.sectionMeta!,
                              [secId]: { ...meta, title: { ...meta.title, ar: val } },
                            },
                          }));
                        }}
                        className="w-full h-9 px-3 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-sky-100/75 mb-1">
                        {isAr ? 'الوصف أو السطر المميز (عربي)' : 'Section Subtitle (AR)'}
                      </label>
                      <input
                        type="text"
                        value={meta.description.ar}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraft((prev) => ({
                            ...prev,
                            sectionMeta: {
                              ...prev.sectionMeta!,
                              [secId]: {
                                ...meta,
                                description: { ...meta.description, ar: val },
                              },
                            },
                          }));
                        }}
                        className="w-full h-9 px-3 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-sky-100/75 mb-1">
                        {isAr ? 'نص الزر / الرابط' : 'CTA Label (AR)'}
                      </label>
                      <input
                        type="text"
                        value={meta.ctaLabel.ar}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraft((prev) => ({
                            ...prev,
                            sectionMeta: {
                              ...prev.sectionMeta!,
                              [secId]: { ...meta, ctaLabel: { ...meta.ctaLabel, ar: val } },
                            },
                          }));
                        }}
                        className="w-full h-9 px-3 rounded-lg border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: MEDIA STUDIO (UPLOAD, QUALITY VALIDATION, SLOT ASSIGNMENT) */}
      {activeTab === 'media' && (
        <div className="rounded-2xl erth-glass p-6 space-y-6">
          <div>
            <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white">
              {isAr ? 'استوديو الصور والوسائط وفحص الجودة' : 'Media Studio & Quality Inspector'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-sky-100/70">
              {isAr
                ? 'ارفع صورة من جهازك أو أدخل رابطاً أو اختر من مكتبة النادي، ثم عاين الدقة والأبعاد قبل تطبيقها على أي موضع.'
                : 'Upload local images or pick presets, inspect dimensions & resolution, and apply them to site banners or logo slots.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left/Right in RTL: Slot selector + Upload / URL input */}
            <div className="lg:col-span-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                  {isAr ? 'اختر الموضع المستهدف في الموقع' : 'Target Image Slot'}
                </label>
                <select
                  value={targetSlot}
                  onChange={(e) => {
                    const nextSlot = e.target.value as MediaTargetSlot;
                    setTargetSlot(nextSlot);
                    if (nextSlot === 'branding.logoUrl') {
                      inspectImageSource(draftBranding.logoUrl);
                    } else if (nextSlot === 'branding.fallbackImageUrl') {
                      inspectImageSource(draftBranding.fallbackImageUrl);
                    } else if (nextSlot.startsWith('media.')) {
                      const k = nextSlot.replace('media.', '') as keyof SiteMediaConfig;
                      inspectImageSource(draftMedia[k]);
                    } else if (nextSlot.startsWith('heroSlide.')) {
                      const idx = Number(nextSlot.replace('heroSlide.', ''));
                      inspectImageSource(draftSlides[idx]?.image || '');
                    }
                  }}
                  className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-sm text-slate-900 dark:text-white"
                >
                  <option value="media.aboutBannerImage">
                    {isAr ? 'بنر صفحة عن النادي' : 'About Page Banner'}
                  </option>
                  <option value="media.aboutShowcaseImage">
                    {isAr ? 'صورة المعرض في صفحة عن النادي' : 'About Showcase Card Photo'}
                  </option>
                  <option value="media.activitiesBannerImage">
                    {isAr ? 'بنر صفحة الأنشطة' : 'Activities Page Banner'}
                  </option>
                  <option value="media.contactBannerImage">
                    {isAr ? 'بنر وصورة مقر النادي (تواصل معنا)' : 'Contact Page Banner & HQ'}
                  </option>
                  <option value="branding.logoUrl">
                    {isAr ? 'شعار النادي (Logo)' : 'Club Logo'}
                  </option>
                  <option value="branding.fallbackImageUrl">
                    {isAr ? 'الصورة الاحتياطية عند تعطل أي صورة (Fallback)' : 'Global Fallback Image'}
                  </option>
                  {draftSlides.map((s, idx) => (
                    <option key={s.id} value={`heroSlide.${idx}`}>
                      {isAr ? `خلفية شريحة الرئيسية #${idx + 1} (${s.eyebrow.ar})` : `Hero Slide #${idx + 1}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                  {isAr ? 'رفع صورة من جهازك (PNG / JPG / WEBP)' : 'Upload Local Image'}
                </label>
                <input
                  ref={mediaFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => handleUploadLocalImage(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => mediaFileInputRef.current?.click()}
                  className="w-full py-3.5 px-4 rounded-xl border border-dashed border-sky-500/40 bg-sky-500/5 hover:border-[#f97316] text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isAr ? 'اختيار ملف صورة من الجهاز للمعاينة والفحص' : 'Select Image File'}</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                  {isAr ? 'أو أدخل مسار / رابط الصورة مباشرة' : 'Or Image Path / URL'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={candidateImageUrl}
                    onChange={(e) => inspectImageSource(e.target.value)}
                    placeholder="/images/... or https://..."
                    className="flex-1 h-10 px-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 font-mono text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={applyCandidateImageToSlot}
                    disabled={!candidateImageUrl.trim()}
                    className="px-4 h-10 rounded-xl bg-[#f97316] hover:bg-[#fb923c] disabled:opacity-40 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    {isAr ? 'تطبيق على الموضع' : 'Apply to Slot'}
                  </button>
                </div>
              </div>

              {/* Quick Preset Gallery */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 dark:text-sky-50">
                  {isAr ? 'مكتبة الصور المدمجة في النادي' : 'Built-in Club Image Library'}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {MEDIA_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => inspectImageSource(preset.url)}
                      className={`rounded-xl overflow-hidden border text-start transition-all cursor-pointer ${
                        candidateImageUrl === preset.url
                          ? 'border-[#f97316] ring-1 ring-[#f97316]'
                          : 'border-sky-900/15 dark:border-sky-300/20 hover:border-[#38bdf8]'
                      }`}
                    >
                      <div className="h-14 bg-[#03172e]">
                        <SafeImage
                          src={preset.url}
                          alt={isAr ? preset.labelAr : preset.labelEn}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-1.5 text-[10px] font-bold text-[#08203a] dark:text-white truncate">
                        {isAr ? preset.labelAr : preset.labelEn}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Image Quality Inspector Preview */}
            <div className="lg:col-span-6 rounded-2xl erth-glass-subtle p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-[#08203a] dark:text-white">
                <span>{isAr ? 'معاينة الصورة قبل التطبيق' : 'Pre-Apply Image Preview'}</span>
                {candidateMeta && (
                  <span className="font-mono text-[11px] text-[#0284c7] dark:text-[#38bdf8] tabular-nums">
                    {candidateMeta.width} × {candidateMeta.height} px
                  </span>
                )}
              </div>

              <div className="relative h-56 rounded-xl overflow-hidden bg-[#03172e] border border-sky-300/20">
                <SafeImage
                  src={candidateImageUrl}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              </div>

              {mediaCheckError && (
                <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300 font-semibold">
                  {mediaCheckError}
                </div>
              )}

              {candidateMeta && (candidateMeta.warningAr || candidateMeta.warningEn) ? (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/12 px-3 py-2 text-xs text-amber-700 dark:text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{isAr ? candidateMeta.warningAr : candidateMeta.warningEn}</span>
                </div>
              ) : candidateMeta ? (
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {isAr
                      ? `جودة مناسبة (${candidateMeta.quality === 'high' ? 'دقة عالية' : 'مقبولة'}) للعرض في الواجهة.`
                      : `Good resolution (${candidateMeta.quality}) for live site slots.`}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: COPY, ABOUT, CONTACT & FOOTER */}
      {activeTab === 'content' && (
        <div className="rounded-2xl erth-glass p-6 space-y-5">
          <div>
            <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white">
              {isAr ? 'نصوص عن النادي والتواصل والتذييل' : 'About, Contact & Footer Copy'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-sky-100/70">
              {isAr
                ? 'تحرير الرؤية، الرسالة، النبذة التاريخية، العبارة المقتبسة، بيانات التواصل، وشعار وحقوق التذييل.'
                : 'Edit About page texts, club contact channels, and footer copyright/slogan.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'رؤية النادي (صفحة عن النادي)' : 'Club Vision (AR)'}
              </label>
              <textarea
                rows={3}
                value={draft.aboutVision.ar}
                onChange={(e) =>
                  setDraft({ ...draft, aboutVision: { ...draft.aboutVision, ar: e.target.value } })
                }
                className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'رسالة النادي (صفحة عن النادي)' : 'Club Mission (AR)'}
              </label>
              <textarea
                rows={3}
                value={draft.aboutMission.ar}
                onChange={(e) =>
                  setDraft({ ...draft, aboutMission: { ...draft.aboutMission, ar: e.target.value } })
                }
                className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'النبذة التاريخية (عن النادي)' : 'Historical Overview (AR)'}
              </label>
              <textarea
                rows={3}
                value={draft.aboutHistory?.ar || ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    aboutHistory: { ar: e.target.value, en: draft.aboutHistory?.en || '' },
                  })
                }
                className="w-full p-3 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                  {isAr ? 'الاقتباس التعريفي (عن النادي)' : 'Club Quote (AR)'}
                </label>
                <input
                  type="text"
                  value={draft.aboutQuote?.ar || ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      aboutQuote: { ar: e.target.value, en: draft.aboutQuote?.en || '' },
                    })
                  }
                  className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                  {isAr ? 'شعار الرأس والتذييل (عربي)' : 'Header & Footer Slogan (AR)'}
                </label>
                <input
                  type="text"
                  value={draft.footerSlogan.ar}
                  onChange={(e) =>
                    setDraft({ ...draft, footerSlogan: { ...draft.footerSlogan, ar: e.target.value } })
                  }
                  className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'مقر النادي' : 'Club Location (AR)'}
              </label>
              <input
                type="text"
                value={draft.contactLocation.ar}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    contactLocation: { ...draft.contactLocation, ar: e.target.value },
                  })
                }
                className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'ساعات العمل' : 'Working Hours (AR)'}
              </label>
              <input
                type="text"
                value={draft.contactHours.ar}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    contactHours: { ...draft.contactHours, ar: e.target.value },
                  })
                }
                className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'هاتف التواصل' : 'Contact Phone'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={draft.contactPhone}
                onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })}
                className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'البريد الرسمي' : 'Official Email'}
              </label>
              <input
                type="email"
                dir="ltr"
                value={draft.contactEmail}
                onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })}
                className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'نص حقوق التذييل (عربي)' : 'Footer Copyright (AR)'}
              </label>
              <input
                type="text"
                value={draft.footerCopyright?.ar || ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    footerCopyright: {
                      ar: e.target.value,
                      en: draft.footerCopyright?.en || 'All rights reserved to Erth Club © 2026',
                    },
                  })
                }
                className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-sky-50 mb-1.5">
                {isAr ? 'ملاحظة التحديث للسجل (اختياري قبل النشر)' : 'Publish Note (Optional)'}
              </label>
              <input
                type="text"
                value={publishNote}
                onChange={(e) => setPublishNote(e.target.value)}
                placeholder={isAr ? 'مثال: تحديث شعار الموسم الصيفي' : 'e.g., Summer season theme update'}
                className="w-full h-10 px-3.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 bg-white/75 dark:bg-[#021327]/55 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: VERSION HISTORY & ROLLBACK */}
      {activeTab === 'revisions' && (
        <div className="rounded-2xl erth-glass p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-base text-[#08203a] dark:text-white">
                {isAr ? 'سجل النسخ المنشورة والاستعادة' : 'Published Revisions & Rollback'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-sky-100/70">
                {isAr
                  ? 'كل عملية نشر جديدة تحفظ النسخة السابقة تلقائياً لتتمكن من استعادتها كمسودة أو نشرها فوراً.'
                  : 'Every publish archives the previous version for safe one-click rollback.'}
              </p>
            </div>
          </div>

          {revisionHistory.length === 0 ? (
            <div className="py-10 rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 text-center text-xs text-slate-500 dark:text-sky-100/70">
              {isAr
                ? 'لا توجد نسخ مؤرشفة بعد. عند نشر أي تعديل لأول مرة سيتم حفظ النسخة السابقة هنا.'
                : 'No archived revisions yet.'}
            </div>
          ) : (
            <div className="space-y-3">
              {revisionHistory.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl erth-glass-subtle p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#08203a] dark:text-white">
                      <History className="w-4 h-4 text-[#f97316]" />
                      <span>{rev.note}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-sky-100/70 tabular-nums">
                      {rev.savedAt} · {rev.savedBy}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreRevision(rev.id, false);
                        showFeedback(
                          isAr
                            ? 'تم تحميل النسخة السابقة داخل المسودة — راجعها ثم انشرها عند الجاهزية.'
                            : 'Revision loaded into draft.'
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg border border-sky-500/35 text-xs font-bold text-[#0284c7] dark:text-[#38bdf8] hover:bg-sky-500/10 cursor-pointer"
                    >
                      {isAr ? 'تحميل في المسودة' : 'Load as Draft'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreRevision(rev.id, true);
                        showFeedback(
                          isAr
                            ? 'تمت استعادة ونشر النسخة السابقة على الموقع.'
                            : 'Previous revision restored and published.'
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#f97316] hover:bg-[#fb923c] text-white text-xs font-bold cursor-pointer"
                    >
                      {isAr ? 'استعادة ونشر' : 'Restore & Publish'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* LIVE PRE-PUBLISH VISUAL PREVIEW MODAL */}
      <GlassModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        maxWidthClass="max-w-5xl"
        panelClassName="rounded-3xl erth-glass overflow-hidden max-h-[90vh] flex flex-col"
        ariaLabel={isAr ? 'معاينة واجهة الموقع قبل النشر' : 'Live Pre-Publish Interface Preview'}
      >
        <div className="px-5 py-3.5 border-b border-sky-900/10 dark:border-sky-300/18 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Eye className="w-4 h-4 text-[#f97316]" />
            <h3 className="font-display font-bold text-sm sm:text-base text-[#08203a] dark:text-white">
              {isAr ? 'معاينة حية قبل النشر (النسخة المسودة)' : 'Live Draft Preview'}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewViewport('desktop')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                previewViewport === 'desktop'
                  ? 'bg-[#f97316] text-white'
                  : 'border border-sky-900/15 dark:border-sky-300/25'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>{isAr ? 'حاسوب' : 'Desktop'}</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewViewport('mobile')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                previewViewport === 'mobile'
                  ? 'bg-[#f97316] text-white'
                  : 'border border-sky-900/15 dark:border-sky-300/25'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{isAr ? 'جوال' : 'Mobile'}</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="p-1.5 rounded-lg hover:bg-sky-900/10 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-900/40">
          <SiteBrandingProvider branding={draftBranding}>
            <div
              className={`mx-auto rounded-2xl overflow-hidden border border-sky-300/25 shadow-2xl transition-all ${
                previewViewport === 'mobile' ? 'max-w-[390px]' : 'w-full'
              }`}
              style={{
                backgroundColor: draftBranding.surfaceBgColor,
                color: draftBranding.textColor,
                fontFamily: previewFonts.body,
              }}
            >
              {/* Mocked Live Header */}
              <div className="px-4 py-3 flex items-center justify-between border-b border-white/10 bg-black/25">
                <div className="flex items-center gap-2.5">
                  <ErthLogo size="sm" className="w-[54px] h-9" />
                  <div>
                    <div
                      className="text-sm font-bold"
                      style={{ fontFamily: previewFonts.display }}
                    >
                      {draftBranding.clubName.ar}
                    </div>
                    <div
                      className="text-[10px]"
                      style={{ color: draftBranding.secondaryColor }}
                    >
                      {draft.footerSlogan.ar}
                    </div>
                  </div>
                </div>
                <span
                  className="px-3 py-1 rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: draftBranding.primaryColor,
                    color: draftBranding.buttonTextColor,
                  }}
                >
                  {isAr ? 'انضم إلينا' : 'Join Now'}
                </span>
              </div>

              {/* Live Hero Preview */}
              {previewSlide && (
                <div className="relative min-h-[300px] p-6 sm:p-8 flex flex-col justify-between overflow-hidden">
                  <SafeImage
                    src={previewSlide.image}
                    alt={previewSlide.eyebrow.ar}
                    className="absolute inset-0 w-full h-full object-cover opacity-65"
                  />
                  <div className="relative z-10 max-w-lg space-y-2.5">
                    <div
                      className="text-xs font-bold"
                      style={{ color: draftBranding.secondaryColor }}
                    >
                      {previewSlideIdx === 0 ? draft.heroEyebrow.ar : previewSlide.eyebrow.ar}
                    </div>
                    <h4
                      className="text-2xl sm:text-3xl font-extrabold leading-tight"
                      style={{ fontFamily: previewFonts.display }}
                    >
                      {previewSlideIdx === 0
                        ? draft.heroTitlePart1?.ar || previewSlide.titlePart1.ar
                        : previewSlide.titlePart1.ar}{' '}
                      <span style={{ color: draftBranding.primaryColor }}>
                        {previewSlideIdx === 0
                          ? draft.heroTitleHighlight?.ar || previewSlide.titleHighlight.ar
                          : previewSlide.titleHighlight.ar}
                      </span>
                    </h4>
                    <p className="text-xs sm:text-sm opacity-90">
                      {previewSlideIdx === 0 ? draft.heroSubtitle.ar : previewSlide.subtitle.ar}
                    </p>
                    <div className="pt-2 flex flex-wrap items-center gap-2">
                      <span
                        className="px-4 py-1.5 rounded-full text-xs font-bold"
                        style={{
                          backgroundColor: draftBranding.primaryColor,
                          color: draftBranding.buttonTextColor,
                        }}
                      >
                        {draft.heroPrimaryCtaLabel?.ar || 'اكتشف أنشطتنا'}
                      </span>
                      <span className="px-4 py-1.5 rounded-full text-xs font-semibold border border-white/30 bg-black/30">
                        {draft.heroSecondaryCtaLabel?.ar || 'شاهد الفيديو'}
                      </span>
                    </div>
                  </div>
                  <div className="relative z-10 flex items-center gap-1.5 pt-4">
                    {draftSlides.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setPreviewSlideIdx(idx)}
                        className="h-2 rounded-full transition-all cursor-pointer"
                        style={{
                          width: idx === previewSlideIdx ? 22 : 8,
                          backgroundColor:
                            idx === previewSlideIdx
                              ? draftBranding.primaryColor
                              : 'rgba(255,255,255,0.45)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Live Reordered Visible Sections Preview */}
              <div className="p-5 space-y-3 bg-white/5">
                {draftSectionOrder
                  .filter((id) => draft.visibleSections[id])
                  .map((secId) => {
                    const meta = draftSectionMeta[secId];
                    return (
                      <div
                        key={secId}
                        className="rounded-xl border border-white/15 bg-black/25 p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <div
                            className="text-sm font-bold"
                            style={{ fontFamily: previewFonts.display }}
                          >
                            {meta.title.ar}
                          </div>
                          <div className="text-xs opacity-75">{meta.description.ar}</div>
                          {secId === 'activities' && (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {ACTIVITY_CATEGORIES.slice(0, 5).map((c) => (
                                <span
                                  key={c.id}
                                  className="px-2 py-0.5 rounded-md bg-white/10 text-[10px]"
                                >
                                  {c.name.ar}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <span
                          className="px-3 py-1 rounded-full text-[11px] font-bold"
                          style={{
                            borderColor: draftBranding.secondaryColor,
                            color: draftBranding.secondaryColor,
                            borderWidth: 1,
                          }}
                        >
                          {meta.ctaLabel.ar}
                        </span>
                      </div>
                    );
                  })}
              </div>

              {/* Live Footer Preview */}
              <div className="px-5 py-3.5 border-t border-white/10 bg-black/35 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="font-bold">
                  {draftBranding.clubName.ar} —{' '}
                  <span style={{ color: draftBranding.primaryColor }}>
                    {draft.footerSlogan.ar}
                  </span>
                </div>
                <div className="opacity-75">
                  {draft.footerCopyright?.ar || 'جميع الحقوق محفوظة لنادي إرث © 2026'}
                </div>
              </div>
            </div>
          </SiteBrandingProvider>
        </div>

        <div className="px-5 py-3.5 border-t border-sky-900/10 dark:border-sky-300/18 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-600 dark:text-sky-100/75">
            {isAr
              ? 'هذه المعاينة تعرض مسودتك الحالية فقط ولا يراها الزوار حتى تضغط "اعتماد ونشر".'
              : 'Preview reflects your current draft only until published.'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                handleSaveDraftClick();
                setPreviewOpen(false);
              }}
              className="px-4 py-2 rounded-xl border border-amber-500/35 text-xs font-bold text-amber-600 dark:text-amber-300 cursor-pointer"
            >
              {isAr ? 'حفظ كمسودة وإغلاق' : 'Save Draft & Close'}
            </button>
            <button
              type="button"
              onClick={() => {
                handlePublishClick();
                setPreviewOpen(false);
              }}
              className="px-4 py-2 rounded-xl bg-[#f97316] text-white text-xs font-bold cursor-pointer"
            >
              {isAr ? 'اعتماد ونشر الآن' : 'Publish Now'}
            </button>
          </div>
        </div>
      </GlassModal>
    </div>
  );
};
