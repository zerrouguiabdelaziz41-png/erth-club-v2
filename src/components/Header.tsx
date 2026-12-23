import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  FlaskConical,
  LogIn,
  LogOut,
  Menu,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import {
  AccountRole,
  AuthAttemptResult,
  Language,
  MembershipApplicationStatus,
  PageId,
  PasswordRecoveryResult,
  SiteContentConfig,
  ThemeMode,
} from '../types';
import { ErthLogo } from './ErthLogo';
import { LoginModal } from './LoginModal';
import { ERTH_EASE, ERTH_SPRING, tactileTap } from './MotionPrimitives';

interface HeaderProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  language: Language;
  onToggleLanguage: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  activeRole: AccountRole;
  onSelectRole: (role: AccountRole) => void;
  isAuthenticated: boolean;
  membershipStatus?: MembershipApplicationStatus;
  isSandboxMode?: boolean;
  loginModalOpenExternal?: boolean;
  onLoginModalOpenChange?: (open: boolean) => void;
  onSignIn: (
    role: AccountRole,
    email?: string,
    password?: string
  ) => Promise<AuthAttemptResult | void> | AuthAttemptResult | void;
  onRequestPasswordRecovery?: (
    email: string
  ) => Promise<PasswordRecoveryResult> | PasswordRecoveryResult;
  onCompletePasswordRecovery?: (
    email: string,
    code: string,
    newPassword: string
  ) => Promise<{ ok: boolean; errorAr?: string; errorEn?: string }> | { ok: boolean; errorAr?: string; errorEn?: string };
  onUpdateRecoveredPassword?: (
    newPassword: string
  ) => Promise<{ ok: boolean; errorAr?: string; errorEn?: string }>;
  loginInitialViewMode?: 'signin' | 'recovery';
  loginInitialRecoveryStep?: 'email' | 'verify';
  onEnterSandboxPersona?: (personaId: string) => AuthAttemptResult | void;
  onPortalRevealTo?: (page: PageId) => void;
  onSignOut: () => void;
  siteContent?: SiteContentConfig;
}

const NAV_ITEMS: { id: PageId; ar: string; en: string }[] = [
  { id: 'home', ar: 'الرئيسية', en: 'Home' },
  { id: 'about', ar: 'عن النادي', en: 'About' },
  { id: 'activities', ar: 'الأنشطة', en: 'Activities' },
  { id: 'news', ar: 'الأخبار', en: 'News' },
  { id: 'events', ar: 'الفعاليات', en: 'Events' },
  { id: 'membership', ar: 'العضوية', en: 'Membership' },
  { id: 'contact', ar: 'تواصل معنا', en: 'Contact Us' },
];

export const Header: React.FC<HeaderProps> = ({
  currentPage,
  onNavigate,
  language,
  onToggleLanguage,
  activeRole,
  onSelectRole,
  isAuthenticated,
  membershipStatus = 'approved',
  isSandboxMode = false,
  loginModalOpenExternal,
  onLoginModalOpenChange,
  onSignIn,
  onRequestPasswordRecovery,
  onCompletePasswordRecovery,
  onUpdateRecoveredPassword,
  loginInitialViewMode,
  loginInitialRecoveryStep,
  onEnterSandboxPersona,
  onPortalRevealTo,
  onSignOut,
  siteContent,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [internalLoginOpen, setInternalLoginOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const loginModalOpen = loginModalOpenExternal ?? internalLoginOpen;
  const setLoginModalOpen = (next: boolean) => {
    setInternalLoginOpen(next);
    if (onLoginModalOpenChange) {
      onLoginModalOpenChange(next);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [mobileMenuOpen]);

  const isAr = language === 'ar';
  const isTransparentHero = currentPage !== 'account' && !isScrolled;

  const handleNavClick = (page: PageId) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const handleOpenLogin = () => {
    setMobileMenuOpen(false);
    setLoginModalOpen(true);
  };

  const clubTitle =
    (isAr ? siteContent?.branding?.clubName?.ar : siteContent?.branding?.clubName?.en) ||
    (isAr ? 'نادي إرث' : 'Erth Club');
  const clubSlogan =
    (isAr ? siteContent?.footerSlogan?.ar : siteContent?.footerSlogan?.en) ||
    (isAr
      ? 'نصنع الحاضر... ونترك إرث المستقبل'
      : 'Shaping the Present... Leaving Future Legacy');

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
          isTransparentHero
            ? 'bg-gradient-to-b from-[#021327]/55 via-[#021327]/20 to-transparent shadow-none'
            : 'bg-white/78 dark:bg-[#03172e]/74 backdrop-blur-2xl shadow-[0_8px_32px_rgba(2,19,39,0.08)] dark:shadow-[0_10px_36px_rgba(1,10,22,0.55)]'
        }`}
      >
        <div className="max-w-[1400px] mx-auto px-3 sm:px-5 lg:px-8 min-h-16 py-1.5 sm:py-0 sm:h-16 flex items-center justify-between gap-2 sm:gap-3 lg:gap-4">
          {/* Brand Identity Group: Erth Club Logo + Title + Slogan */}
          <motion.button
            type="button"
            whileTap={tactileTap}
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-1 sm:gap-1.5 text-start min-w-0 flex-1 lg:flex-none lg:shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316] rounded-xl py-0.5 ps-0.5 sm:ps-1 pe-1 sm:pe-2 lg:pe-4 cursor-pointer"
          >
            <ErthLogo
              size="sm"
              className="shrink-0 w-[46px] h-[31px] sm:w-[60px] sm:h-[40px] lg:w-[66px] lg:h-[44px] rtl:-me-1 sm:rtl:-me-1.5 ltr:-me-0.5 translate-y-[1px] sm:translate-y-[2px] group-hover:scale-105 transition-transform"
            />
            <div className="flex flex-col justify-center gap-0.5 sm:gap-1 leading-none min-w-0">
              <div
                className={`font-display font-extrabold text-[15px] sm:text-[18px] lg:text-[19px] leading-[1.12] tracking-tight whitespace-nowrap transition-colors ${
                  isTransparentHero ? 'text-white drop-shadow-sm' : 'text-[#08203a] dark:text-white'
                }`}
              >
                {clubTitle}
              </div>
              <div className="text-[9.5px] sm:text-[10px] lg:text-[10.5px] font-medium leading-[1.25] whitespace-normal lg:whitespace-nowrap break-words transition-colors text-[#f59b38]">
                {clubSlogan}
              </div>
            </div>
          </motion.button>

          {/* Center Navigation Links with shared layoutId active indicator */}
          <nav
            aria-label={isAr ? 'التنقل الرئيسي' : 'Main Navigation'}
            className="hidden lg:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item) => {
              const active = currentPage === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={tactileTap}
                  onClick={() => handleNavClick(item.id)}
                  className={`group relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316] rounded ${
                    active
                      ? isTransparentHero
                        ? 'text-[#fb923c] font-bold'
                        : 'text-[#f97316] dark:text-[#fb923c] font-bold'
                      : isTransparentHero
                        ? 'text-white/90 hover:text-white'
                        : 'text-slate-700 hover:text-[#08203a] dark:text-sky-50/85 dark:hover:text-white'
                  }`}
                >
                  {isAr ? item.ar : item.en}
                  {!active && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-current opacity-35 scale-x-0 group-hover:scale-x-100 transition-transform duration-200 origin-center"
                    />
                  )}
                  {active && (
                    <motion.span
                      layoutId="erth-header-nav-indicator"
                      transition={ERTH_SPRING}
                      className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#f97316] rounded-full shadow-[0_0_10px_rgba(249,115,22,0.7)]"
                    />
                  )}
                </motion.button>
              );
            })}
          </nav>

          {/* Utility Zone: Segmented Language Toggle + Frosted Sign In / Orange Join CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-2.5 shrink-0">
            {/* Segmented EN | AR Language Switcher (moved inside drawer below md to keep mobile header unclipped) */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={onToggleLanguage}
              title={isAr ? 'Switch to English' : 'التبديل إلى العربية'}
              aria-label={isAr ? 'تبديل اللغة' : 'Switch Language'}
              className={`hidden md:flex h-11 lg:h-9 p-1 rounded-full border backdrop-blur-md items-center gap-0.5 cursor-pointer transition-colors ${
                isTransparentHero
                  ? 'border-white/30 bg-white/10 hover:border-white/55'
                  : 'border-sky-900/15 dark:border-sky-300/25 bg-white/65 dark:bg-white/10 hover:border-[#f97316] dark:hover:border-sky-300/45'
              }`}
            >
              <span
                className={`relative px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide transition-colors ${
                  !isAr
                    ? 'text-white'
                    : isTransparentHero
                      ? 'text-white/85'
                      : 'text-slate-600 dark:text-sky-100/80'
                }`}
              >
                {!isAr && (
                  <motion.span
                    layoutId="erth-lang-active-bg"
                    transition={ERTH_SPRING}
                    className="absolute inset-0 rounded-full bg-[#f97316] shadow-sm"
                  />
                )}
                <span className="relative z-10">EN</span>
              </span>
              <span
                className={`relative px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide transition-colors ${
                  isAr
                    ? 'text-white'
                    : isTransparentHero
                      ? 'text-white/85'
                      : 'text-slate-600 dark:text-sky-100/80'
                }`}
              >
                {isAr && (
                  <motion.span
                    layoutId="erth-lang-active-bg"
                    transition={ERTH_SPRING}
                    className="absolute inset-0 rounded-full bg-[#f97316] shadow-sm"
                  />
                )}
                <span className="relative z-10">AR</span>
              </span>
            </motion.button>

            {/* Desktop Frosted Sign In & Vibrant Orange Join CTA (or Authenticated Account Menu) */}
            {!isAuthenticated ? (
              <div className="hidden sm:flex items-center gap-2">
                <motion.button
                  type="button"
                  whileTap={tactileTap}
                  onClick={handleOpenLogin}
                  className={`h-11 lg:h-9 px-3.5 lg:px-4 rounded-full border backdrop-blur-md text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    isTransparentHero
                      ? 'border-white/35 bg-white/10 hover:bg-white/20 text-white'
                      : 'border-sky-900/15 dark:border-sky-300/25 bg-white/65 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 text-[#08203a] dark:text-white'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تسجيل الدخول' : 'Sign In'}</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={tactileTap}
                  onClick={() => handleNavClick('membership')}
                  className="h-11 lg:h-9 px-3.5 lg:px-4 rounded-full bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold shadow-[0_6px_20px_rgba(249,115,22,0.38)] transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'انضم إلينا' : 'Join Now'}</span>
                </motion.button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <motion.button
                  type="button"
                  whileTap={tactileTap}
                  onClick={() => handleNavClick('account')}
                  aria-label={isAr ? 'حسابي' : 'My Account'}
                  title={isAr ? 'حسابي' : 'My Account'}
                  className={`h-11 w-11 sm:w-auto lg:h-9 sm:px-3.5 rounded-full border transition-all flex items-center justify-center gap-2 cursor-pointer text-xs font-bold whitespace-nowrap ${
                    currentPage === 'account'
                      ? 'border-[#f97316] bg-[#f97316] text-white shadow-[0_6px_22px_rgba(249,115,22,0.42)]'
                      : isTransparentHero
                        ? 'border-white/35 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white hover:border-[#f97316]'
                        : 'border-sky-900/15 dark:border-sky-300/25 bg-white/65 dark:bg-white/10 backdrop-blur-xl text-[#08203a] dark:text-white hover:border-[#f97316]'
                  }`}
                >
                  <User className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  <span className="hidden sm:inline">
                    {membershipStatus === 'pending' || membershipStatus === 'rejected'
                      ? isAr
                        ? 'حالة الطلب'
                        : 'App Status'
                      : isAr
                        ? 'حسابي'
                        : 'Account'}
                  </span>
                  {isSandboxMode && (
                    <span className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-extrabold">
                      <FlaskConical className="w-2.5 h-2.5" />
                      {isAr ? 'تجريبي' : 'TEST'}
                    </span>
                  )}
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={tactileTap}
                  onClick={() => {
                    onSignOut();
                    setMobileMenuOpen(false);
                    onNavigate('home');
                  }}
                  aria-label={isAr ? 'تسجيل الخروج' : 'Sign Out'}
                  title={isAr ? 'تسجيل الخروج' : 'Sign Out'}
                  className={`hidden sm:flex h-11 lg:h-9 px-3.5 rounded-full border backdrop-blur-md transition-colors items-center gap-1.5 cursor-pointer text-xs font-bold whitespace-nowrap ${
                    isTransparentHero
                      ? 'border-red-300/40 bg-red-500/15 hover:bg-red-500/30 text-white'
                      : 'border-red-500/25 dark:border-red-400/25 bg-red-50/75 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-red-600 dark:text-red-300'
                  }`}
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
                </motion.button>
              </div>
            )}

            {/* Mobile User Button (when signed out) */}
            {!isAuthenticated && (
              <motion.button
                type="button"
                whileTap={tactileTap}
                onClick={handleOpenLogin}
                aria-label={isAr ? 'تسجيل الدخول' : 'Sign In'}
                className={`sm:hidden h-11 w-11 min-w-[44px] min-h-[44px] rounded-full border backdrop-blur-md flex items-center justify-center cursor-pointer ${
                  isTransparentHero
                    ? 'border-white/35 bg-white/10 text-white'
                    : 'border-sky-900/15 dark:border-sky-300/25 bg-white/65 dark:bg-white/10 text-[#08203a] dark:text-white'
                }`}
              >
                <User className="w-4 h-4" />
              </motion.button>
            )}

            {/* Mobile Drawer Button */}
            <motion.button
              type="button"
              whileTap={tactileTap}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={isAr ? 'القائمة' : 'Menu'}
              className={`lg:hidden h-11 w-11 min-w-[44px] min-h-[44px] rounded-xl border backdrop-blur-md flex items-center justify-center cursor-pointer ${
                isTransparentHero
                  ? 'border-white/35 bg-white/10 text-white'
                  : 'border-sky-900/15 dark:border-sky-300/25 bg-white/65 dark:bg-white/10 text-[#08203a] dark:text-white'
              }`}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </motion.button>
          </div>
        </div>

        {/* Mobile Nav Drawer with AnimatePresence */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: ERTH_EASE }}
              className="lg:hidden border-t border-sky-900/10 dark:border-sky-300/18 bg-white/94 dark:bg-[#041d38]/96 backdrop-blur-2xl px-4 py-3 space-y-1 shadow-xl"
            >
              {NAV_ITEMS.map((item, idx) => {
                const active = currentPage === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    initial={{ opacity: 0, x: isAr ? 10 : -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, delay: idx * 0.03, ease: ERTH_EASE }}
                    whileTap={tactileTap}
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full min-h-[44px] text-start px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer flex items-center ${
                      active
                        ? 'bg-[#f97316] text-white'
                        : 'text-slate-700 dark:text-sky-50 hover:bg-sky-900/5 dark:hover:bg-white/10'
                    }`}
                  >
                    {isAr ? item.ar : item.en}
                  </motion.button>
                );
              })}

              {/* Language Switcher inside Mobile Drawer (visible when hidden in Header below md) */}
              <div className="md:hidden pt-2 mt-1 border-t border-sky-900/10 dark:border-sky-300/18 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-600 dark:text-sky-100/80 px-1">
                  {isAr ? 'اللغة' : 'Language'}
                </span>
                <button
                  type="button"
                  onClick={onToggleLanguage}
                  aria-label={isAr ? 'تبديل اللغة' : 'Switch Language'}
                  className="min-h-[44px] px-1.5 rounded-full border border-sky-900/15 dark:border-sky-300/25 bg-sky-900/5 dark:bg-white/10 flex items-center gap-1 cursor-pointer"
                >
                  <span
                    className={`px-3.5 py-2 rounded-full text-xs font-bold tracking-wide transition-colors ${
                      !isAr
                        ? 'bg-[#f97316] text-white shadow-sm'
                        : 'text-slate-600 dark:text-sky-100/80'
                    }`}
                  >
                    EN
                  </span>
                  <span
                    className={`px-3.5 py-2 rounded-full text-xs font-bold tracking-wide transition-colors ${
                      isAr
                        ? 'bg-[#f97316] text-white shadow-sm'
                        : 'text-slate-600 dark:text-sky-100/80'
                    }`}
                  >
                    AR
                  </span>
                </button>
              </div>

              {!isAuthenticated ? (
                <div className="pt-2 border-t border-sky-900/10 dark:border-sky-300/18 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleOpenLogin}
                    className="min-h-[44px] px-3 py-2.5 rounded-xl text-sm font-bold bg-[#f97316] hover:bg-[#fb923c] text-white shadow-[0_6px_20px_rgba(249,115,22,0.38)] text-center cursor-pointer"
                  >
                    {isAr ? 'تسجيل الدخول' : 'Sign In'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick('membership')}
                    className="min-h-[44px] px-3 py-2.5 rounded-xl text-sm font-bold border border-[#0284c7] dark:border-[#38bdf8] text-[#0284c7] dark:text-[#38bdf8] text-center cursor-pointer"
                  >
                    {isAr ? 'الانضمام' : 'Join Now'}
                  </button>
                </div>
              ) : (
                <div className="sm:hidden pt-2 border-t border-sky-900/10 dark:border-sky-300/18 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleNavClick('account')}
                    className="min-h-[44px] px-3 py-2.5 rounded-xl text-sm font-bold bg-[#f97316] hover:bg-[#fb923c] text-white shadow-[0_6px_20px_rgba(249,115,22,0.38)] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <User className="w-4 h-4" />
                    <span>
                      {membershipStatus === 'pending' || membershipStatus === 'rejected'
                        ? isAr
                          ? 'حالة الطلب'
                          : 'App Status'
                        : isAr
                          ? 'حسابي'
                          : 'Account'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSignOut();
                      setMobileMenuOpen(false);
                      onNavigate('home');
                    }}
                    className="min-h-[44px] px-3 py-2.5 rounded-xl text-sm font-bold border border-red-500/30 dark:border-red-400/30 bg-red-50/75 dark:bg-red-500/10 text-red-600 dark:text-red-300 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{isAr ? 'خروج' : 'Sign Out'}</span>
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Interactive Sign In Portal Modal */}
      <LoginModal
        isOpen={loginModalOpen}
        language={language}
        activeRole={activeRole}
        onSelectRole={onSelectRole}
        onSignIn={onSignIn}
        onRequestPasswordRecovery={onRequestPasswordRecovery}
        onCompletePasswordRecovery={onCompletePasswordRecovery}
        onUpdateRecoveredPassword={onUpdateRecoveredPassword}
        initialViewMode={loginInitialViewMode}
        initialRecoveryStep={loginInitialRecoveryStep}
        onEnterSandboxPersona={onEnterSandboxPersona}
        onNavigate={onNavigate}
        onPortalRevealTo={onPortalRevealTo}
        onClose={() => setLoginModalOpen(false)}
      />
    </>
  );
};
