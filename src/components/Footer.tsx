import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Facebook, Instagram, Youtube, X } from 'lucide-react';
import { Language, PageId, SiteContentConfig } from '../types';
import { ErthLogo } from './ErthLogo';
import { GlassModal, tactileTap } from './MotionPrimitives';
import { SpotlightSurface } from './UiMoments';

interface FooterProps {
  language: Language;
  siteContent?: SiteContentConfig;
  onNavigate: (page: PageId) => void;
}

export const Footer: React.FC<FooterProps> = ({ language, siteContent, onNavigate }) => {
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);
  const isAr = language === 'ar';
  const clubTitle =
    (isAr ? siteContent?.branding?.clubName?.ar : siteContent?.branding?.clubName?.en) ||
    (isAr ? 'نادي إرث' : 'Erth Club');
  const sloganText =
    (isAr ? siteContent?.footerSlogan.ar : siteContent?.footerSlogan.en) ||
    (isAr ? 'نصنع الحاضر... ونترك إرث المستقبل' : 'Shaping the Present... Leaving Future Legacy');
  const copyrightText =
    (isAr ? siteContent?.footerCopyright?.ar : siteContent?.footerCopyright?.en) ||
    (isAr
      ? 'جميع الحقوق محفوظة لنادي إرث © 2026'
      : 'All rights reserved to Erth Club © 2026');

  return (
    <footer className="relative z-10 border-t border-sky-900/10 dark:border-sky-300/18 bg-white/72 dark:bg-[#03172e]/75 backdrop-blur-2xl text-slate-600 dark:text-sky-100/80 mt-12">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Right: Erth Logo + Copyright */}
        <div className="flex items-center gap-3">
          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={tactileTap}
            onClick={() => onNavigate('home')}
            className="shrink-0 cursor-pointer rounded-xl"
          >
            <ErthLogo size="sm" />
          </motion.button>
          <div className="text-xs sm:text-sm leading-relaxed">
            <div className="font-display font-bold text-[#08203a] dark:text-white">
              {clubTitle}{' '}
              <span className="text-[#f97316] dark:text-[#fb923c] font-medium mx-1 text-[13px]">
                {sloganText}
              </span>
            </div>
            <div className="text-xs text-slate-500 dark:text-sky-100/60 tabular-nums">
              {copyrightText}
            </div>
          </div>
        </div>

        {/* Center: Social Links */}
        <div className="flex items-center gap-3">
          <SpotlightSurface
            asButton
            onClick={() => onNavigate('contact')}
            ariaLabel="YouTube"
            spotlightColor="rgba(249, 115, 22, 0.28)"
            className="w-9 h-9 rounded-xl erth-glass-subtle hover:border-[#f97316] dark:hover:border-[#fb923c] hover:text-[#f97316] dark:hover:text-[#fb923c] text-slate-700 dark:text-sky-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Youtube className="w-4 h-4 relative z-10" />
          </SpotlightSurface>
          <SpotlightSurface
            asButton
            onClick={() => onNavigate('contact')}
            ariaLabel="Instagram"
            spotlightColor="rgba(249, 115, 22, 0.28)"
            className="w-9 h-9 rounded-xl erth-glass-subtle hover:border-[#f97316] dark:hover:border-[#fb923c] hover:text-[#f97316] dark:hover:text-[#fb923c] text-slate-700 dark:text-sky-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Instagram className="w-4 h-4 relative z-10" />
          </SpotlightSurface>
          <SpotlightSurface
            asButton
            onClick={() => onNavigate('contact')}
            ariaLabel="X"
            spotlightColor="rgba(56, 189, 248, 0.28)"
            className="w-9 h-9 rounded-xl erth-glass-subtle hover:border-[#f97316] dark:hover:border-[#fb923c] hover:text-[#f97316] dark:hover:text-[#fb923c] text-slate-700 dark:text-sky-100 flex items-center justify-center transition-colors cursor-pointer font-bold text-xs"
          >
            <span className="relative z-10">𝕏</span>
          </SpotlightSurface>
          <SpotlightSurface
            asButton
            onClick={() => onNavigate('contact')}
            ariaLabel="Facebook"
            spotlightColor="rgba(56, 189, 248, 0.28)"
            className="w-9 h-9 rounded-xl erth-glass-subtle hover:border-[#f97316] dark:hover:border-[#fb923c] hover:text-[#f97316] dark:hover:text-[#fb923c] text-slate-700 dark:text-sky-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Facebook className="w-4 h-4 relative z-10" />
          </SpotlightSurface>
        </div>

        {/* Left: Legal Links */}
        <div className="flex items-center gap-3 text-xs font-medium">
          <button
            type="button"
            onClick={() => setLegalModal('privacy')}
            className="hover:text-[#0284c7] dark:hover:text-[#38bdf8] transition-colors cursor-pointer whitespace-nowrap"
          >
            {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
          </button>
          <span className="text-slate-400 dark:text-sky-200/35" aria-hidden="true">
            |
          </span>
          <button
            type="button"
            onClick={() => setLegalModal('terms')}
            className="hover:text-[#0284c7] dark:hover:text-[#38bdf8] transition-colors cursor-pointer whitespace-nowrap"
          >
            {isAr ? 'شروط الاستخدام' : 'Terms of Use'}
          </button>
        </div>
      </div>

      {/* Unified Legal Glass Modal */}
      <GlassModal
        isOpen={Boolean(legalModal)}
        onClose={() => setLegalModal(null)}
        maxWidthClass="max-w-lg"
        ariaLabel={
          legalModal === 'privacy'
            ? isAr
              ? 'سياسة الخصوصية — نادي إرث'
              : 'Privacy Policy — Erth Club'
            : isAr
              ? 'شروط الاستخدام — نادي إرث'
              : 'Terms of Use — Erth Club'
        }
      >
        <div className="flex items-center justify-between border-b border-sky-900/10 dark:border-sky-300/18 pb-3 mb-4">
          <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
            {legalModal === 'privacy'
              ? isAr
                ? 'سياسة الخصوصية — نادي إرث'
                : 'Privacy Policy — Erth Club'
              : isAr
                ? 'شروط الاستخدام — نادي إرث'
                : 'Terms of Use — Erth Club'}
          </h3>
          <button
            type="button"
            onClick={() => setLegalModal(null)}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="p-1.5 rounded-lg hover:bg-sky-900/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-sky-50/85">
          {legalModal === 'privacy'
            ? isAr
              ? 'يلتزم نادي إرث بحماية بيانات الأعضاء والمشاركين واستخدامها حصرياً لتنسيق الأنشطة والفعاليات والتواصل الرسمي ضمن لوائح النادي المعتمدة.'
              : 'Erth Club is committed to safeguarding member and participant information, using submitted details strictly for coordinating club activities, events, and official communications.'
            : isAr
              ? 'يخضع التسجيل والمشاركة في برامج وأنشطة نادي إرث للوائح التنظيمية وقيم العمل الجماعي والاحترام المتبادل بين جميع الأعضاء والمشرفين.'
              : 'Participation in Erth Club programs and events is governed by club guidelines, mutual respect, and collaborative community standards.'}
        </p>
        <div className="mt-6 flex justify-end">
          <motion.button
            type="button"
            whileTap={tactileTap}
            onClick={() => setLegalModal(null)}
            className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-sm font-semibold shadow-[0_6px_20px_rgba(249,115,22,0.35)] cursor-pointer"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </motion.button>
        </div>
      </GlassModal>
    </footer>
  );
};
