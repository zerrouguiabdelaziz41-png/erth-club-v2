import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  FlaskConical,
  HelpCircle,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  UserPlus,
  X,
} from 'lucide-react';
import { ERTH_LOGO_PATH, IMAGES } from '../data/clubData';
import { SANDBOX_PERSONAS, SandboxPersona } from '../data/mockSandboxData';
import {
  AccountRole,
  AuthAttemptResult,
  Language,
  PageId,
  PasswordRecoveryResult,
} from '../types';
import { ERTH_EASE } from './MotionPrimitives';
import { OrbitalLoader, StrokeCheckmark } from './UiMoments';

interface LoginModalProps {
  isOpen: boolean;
  language: Language;
  activeRole: AccountRole;
  onSelectRole: (role: AccountRole) => void;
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
  initialViewMode?: 'signin' | 'recovery';
  initialRecoveryStep?: 'email' | 'verify';
  onEnterSandboxPersona?: (personaId: string) => AuthAttemptResult | void;
  onNavigate: (page: PageId) => void;
  onPortalRevealTo?: (page: PageId) => void;
  onClose: () => void;
}

type SubmitStatus = 'idle' | 'submitting' | 'success' | 'error';
type ModalViewMode = 'signin' | 'recovery';
type PortalStage =
  | 'idle'
  | 'confirming'
  | 'logo-expand'
  | 'logo-split'
  | 'portal-open'
  | 'reduced-exit';

interface LogoOriginTransform {
  dx: number;
  dy: number;
  scale0: number;
  centerScale: number;
  expandedScale: number;
  isMobile: boolean;
}

const REMEMBER_EMAIL_KEY = 'erth_remembered_email';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PORTAL_LOGO_BASE_PX = 300;

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  language,
  activeRole,
  onSelectRole,
  onSignIn,
  onRequestPasswordRecovery,
  onCompletePasswordRecovery,
  onUpdateRecoveredPassword,
  initialViewMode = 'signin',
  initialRecoveryStep = 'email',
  onEnterSandboxPersona,
  onNavigate,
  onPortalRevealTo,
  onClose,
}) => {
  const isAr = language === 'ar';

  const [viewMode, setViewMode] = useState<ModalViewMode>(initialViewMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberEmail, setRememberEmail] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showSandboxMenu, setShowSandboxMenu] = useState(false);

  // Password recovery state
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryStep, setRecoveryStep] = useState<'email' | 'link_sent' | 'verify'>(
    initialRecoveryStep
  );
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('');
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState('');
  const [recoveryFeedback, setRecoveryFeedback] = useState('');
  const [recoverySubmitting, setRecoverySubmitting] = useState(false);

  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [portalStage, setPortalStage] = useState<PortalStage>('idle');
  const [logoOrigin, setLogoOrigin] = useState<LogoOriginTransform | null>(null);
  const [logoCentered, setLogoCentered] = useState(false);
  const [splitSpread, setSplitSpread] = useState(false);
  const [errorField, setErrorField] = useState<'email' | 'password' | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  const bgImageRef = useRef<HTMLDivElement | null>(null);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const transitionLockRef = useRef<boolean>(false);
  const timersRef = useRef<number[]>([]);

  const clearPendingTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    if (!isOpen) {
      setVisible(false);
      setExiting(false);
      setViewMode('signin');
      setStatus('idle');
      setPortalStage('idle');
      setLogoOrigin(null);
      setLogoCentered(false);
      setSplitSpread(false);
      setErrorField(null);
      setErrorMessage('');
      setPassword('');
      setShowPassword(false);
      setShowSandboxMenu(false);
      setRecoveryStep('email');
      setRecoveryNewPassword('');
      setRecoveryConfirmPassword('');
      setRecoveryFeedback('');
      setRecoverySubmitting(false);
      setFocusedField(null);
      transitionLockRef.current = false;
      clearPendingTimers();
      return;
    }

    setViewMode(initialViewMode);
    setRecoveryStep(initialRecoveryStep);

    try {
      const savedEmail = window.localStorage.getItem(REMEMBER_EMAIL_KEY);
      if (savedEmail) {
        setEmail(savedEmail);
        setRecoveryEmail(savedEmail);
        setRememberEmail(true);
      }
    } catch {
      // Ignore storage access errors
    }

    const rafId = window.requestAnimationFrame(() => setVisible(true));
    const focusTimer = window.setTimeout(() => {
      if (initialViewMode === 'signin') {
        emailInputRef.current?.focus();
      }
    }, 180);
    timersRef.current.push(focusTimer);

    return () => {
      window.cancelAnimationFrame(rafId);
      clearPendingTimers();
    };
  }, [isOpen, initialViewMode, initialRecoveryStep]);

  useEffect(() => {
    if (!isOpen) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarseOrSmall =
      window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;

    if (reducedMotion || isCoarseOrSmall) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      targetX = ((e.clientX / Math.max(window.innerWidth, 1)) - 0.5) * -18;
      targetY = ((e.clientY / Math.max(window.innerHeight, 1)) - 0.5) * -14;
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      if (bgImageRef.current) {
        bgImageRef.current.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0) scale(1.06)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && status !== 'submitting' && status !== 'success') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, status]);

  if (!isOpen) return null;

  const isSubmitting = status === 'submitting';
  const isSuccess = status === 'success';
  const isPortalActive = portalStage !== 'idle';
  const isInteracting = focusedField !== null;
  const isEmailValid = EMAIL_REGEX.test(email.trim());
  const isPasswordValid = password.length >= 6;

  const startLogoPortalTransition = (targetPage: PageId, resolvedRole: AccountRole) => {
    if (transitionLockRef.current) return;
    transitionLockRef.current = true;

    onSelectRole(resolvedRole);

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setPortalStage('reduced-exit');
      setExiting(true);
      const t1 = window.setTimeout(() => {
        if (onPortalRevealTo) {
          onPortalRevealTo(targetPage);
        } else {
          onNavigate(targetPage);
        }
        onClose();
      }, 220);
      timersRef.current.push(t1);
      return;
    }

    const rect = logoImgRef.current?.getBoundingClientRect();
    const vw = Math.max(window.innerWidth, 320);
    const vh = Math.max(window.innerHeight, 320);
    const isMobile = vw < 640;

    const dx = rect ? rect.left + rect.width / 2 - vw / 2 : 0;
    const dy = rect ? rect.top + rect.height / 2 - vh / 2 : -130;
    const scale0 = rect ? Math.max(0.18, rect.width / PORTAL_LOGO_BASE_PX) : 0.24;
    const centerScale = isMobile ? 0.36 : 0.42;
    const expandedScale = isMobile ? 0.92 : 1.18;

    setLogoOrigin({ dx, dy, scale0, centerScale, expandedScale, isMobile });
    setLogoCentered(false);
    setSplitSpread(false);
    setPortalStage('confirming');

    const raf1 = window.requestAnimationFrame(() => {
      setLogoCentered(true);
    });
    timersRef.current.push(raf1 as unknown as number);

    const expandTimer = window.setTimeout(() => {
      setPortalStage('logo-expand');
    }, 360);

    const splitTimer = window.setTimeout(() => {
      setPortalStage('logo-split');
      const raf2 = window.requestAnimationFrame(() => {
        setSplitSpread(true);
      });
      timersRef.current.push(raf2 as unknown as number);
    }, 900);

    const openTimer = window.setTimeout(() => {
      if (onPortalRevealTo) {
        onPortalRevealTo(targetPage);
      } else {
        onNavigate(targetPage);
      }
      setPortalStage('portal-open');
    }, 1460);

    const doneTimer = window.setTimeout(() => {
      onClose();
    }, 1960);

    const safetyTimer = window.setTimeout(() => {
      onClose();
    }, 2400);

    timersRef.current.push(expandTimer, splitTimer, openTimer, doneTimer, safetyTimer);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isSuccess || transitionLockRef.current) return;

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setStatus('error');
      setErrorField('email');
      setErrorMessage(
        isAr ? 'يرجى إدخال البريد الإلكتروني للمتابعة.' : 'Please enter your email address.'
      );
      emailInputRef.current?.focus();
      return;
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      setStatus('error');
      setErrorField('email');
      setErrorMessage(
        isAr
          ? 'صيغة البريد الإلكتروني غير صحيحة، يرجى التحقق منها.'
          : 'Please enter a valid email address.'
      );
      emailInputRef.current?.focus();
      return;
    }

    if (!password) {
      setStatus('error');
      setErrorField('password');
      setErrorMessage(isAr ? 'يرجى إدخال كلمة المرور.' : 'Please enter your password.');
      passwordInputRef.current?.focus();
      return;
    }

    if (password.length < 6) {
      setStatus('error');
      setErrorField('password');
      setErrorMessage(
        isAr
          ? 'كلمة المرور قصيرة جداً، يجب أن تتكون من 6 أحرف على الأقل.'
          : 'Password must be at least 6 characters.'
      );
      passwordInputRef.current?.focus();
      return;
    }

    setErrorField(null);
    setErrorMessage('');
    setStatus('submitting');

    const verifyTimer = window.setTimeout(async () => {
      // Unified sign-in: never relies on UI role choice; server/service resolves role via RBAC
      const authResult = await onSignIn(activeRole, cleanEmail, password);

      if (authResult && !authResult.ok) {
        setStatus('error');
        setErrorField('email');
        setErrorMessage(
          isAr
            ? authResult.errorAr || 'تعذر التحقق من بيانات الدخول، يرجى المحاولة مجدداً.'
            : authResult.errorEn || 'Unable to verify credentials. Please try again.'
        );
        return;
      }

      try {
        if (rememberEmail) {
          window.localStorage.setItem(REMEMBER_EMAIL_KEY, cleanEmail);
        } else {
          window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }
      } catch {
        // Ignore storage restrictions
      }

      const resolvedRole = authResult?.role ?? 'member';
      const targetPage = authResult?.targetPage ?? 'account';

      setStatus('success');
      startLogoPortalTransition(targetPage, resolvedRole);
    }, 320);

    timersRef.current.push(verifyTimer);
  };

  const handleRecoveryRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (recoverySubmitting) return;
    setErrorMessage('');
    setRecoveryFeedback('');
    if (!onRequestPasswordRecovery) return;
    setRecoverySubmitting(true);
    const res = await onRequestPasswordRecovery(recoveryEmail);
    setRecoverySubmitting(false);
    if (!res.ok) {
      setStatus('error');
      setErrorMessage(
        isAr
          ? res.errorAr || 'تعذر إرسال رابط إعادة تعيين كلمة المرور.'
          : res.errorEn || 'Could not send reset link.'
      );
      return;
    }
    setStatus('idle');
    setRecoveryStep('link_sent');
  };

  const handleRecoveryResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (recoverySubmitting) return;
    setErrorMessage('');
    if (recoveryNewPassword.trim().length < 6) {
      setStatus('error');
      setErrorMessage(
        isAr
          ? 'يجب أن تتكون كلمة المرور الجديدة من 6 أحرف على الأقل.'
          : 'New password must be at least 6 characters.'
      );
      return;
    }
    if (recoveryNewPassword.trim() !== recoveryConfirmPassword.trim()) {
      setStatus('error');
      setErrorMessage(
        isAr ? 'كلمتا المرور غير متطابقتين.' : 'Passwords do not match.'
      );
      return;
    }
    setRecoverySubmitting(true);
    const res = onUpdateRecoveredPassword
      ? await onUpdateRecoveredPassword(recoveryNewPassword)
      : onCompletePasswordRecovery
        ? await onCompletePasswordRecovery(recoveryEmail, '', recoveryNewPassword)
        : { ok: false, errorAr: 'الخدمة غير متاحة حالياً.', errorEn: 'Service unavailable.' };
    setRecoverySubmitting(false);

    if (!res.ok) {
      setStatus('error');
      setErrorMessage(
        isAr
          ? res.errorAr || 'تعذر تحديث كلمة المرور.'
          : res.errorEn || 'Could not update password.'
      );
      return;
    }

    setStatus('idle');
    if (recoveryEmail.trim()) {
      setEmail(recoveryEmail.trim());
    }
    setViewMode('signin');
    setRecoveryStep('email');
    setRecoveryNewPassword('');
    setRecoveryConfirmPassword('');
    setRecoveryFeedback(
      isAr
        ? 'تم تحديث كلمة المرور بنجاح. يمكنك تسجيل الدخول الآن.'
        : 'Password updated successfully. You may sign in now.'
    );
  };

  const handleSandboxSelect = (persona: SandboxPersona) => {
    if (!onEnterSandboxPersona || isSubmitting || isSuccess || transitionLockRef.current) return;
    setErrorMessage('');
    setStatus('success');
    const authResult = onEnterSandboxPersona(persona.id);
    const resolvedRole = authResult?.role ?? 'member';
    const targetPage = authResult?.targetPage ?? 'account';
    startLogoPortalTransition(targetPage, resolvedRole);
  };

  const handleNavigateOut = (target: PageId) => {
    if (isSubmitting || isSuccess) return;
    onClose();
    onNavigate(target);
  };

  const splitShiftPx = logoOrigin?.isMobile ? 48 : 74;
  const openShiftPx = logoOrigin?.isMobile ? 260 : 480;
  const currentLogoScale = logoOrigin
    ? portalStage === 'logo-expand' || portalStage === 'logo-split' || portalStage === 'portal-open'
      ? logoOrigin.expandedScale
      : logoCentered
        ? logoOrigin.centerScale
        : logoOrigin.scale0
    : 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="erth-glass-login-title"
      className={`fixed inset-0 z-50 min-h-[100dvh] w-full overflow-y-auto overflow-x-hidden flex items-center justify-center p-4 sm:p-6 transition-opacity duration-[460ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        portalStage === 'portal-open'
          ? 'bg-transparent pointer-events-none opacity-100'
          : exiting
            ? 'bg-[#03172e] opacity-0 pointer-events-none'
            : 'bg-[#03172e] opacity-100'
      }`}
    >
      {/* Full-Screen Background with Parallax */}
      <div
        ref={bgImageRef}
        aria-hidden="true"
        className={`fixed inset-0 pointer-events-none scale-105 will-change-transform transition-opacity duration-[420ms] ${
          portalStage === 'portal-open' ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <img
          src={IMAGES.heroSunset}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
      </div>

      {/* Navy Translucent Layer + Gradients */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 pointer-events-none bg-[#03172e]/55 transition-opacity duration-[420ms] ${
          portalStage === 'portal-open' ? 'opacity-0' : 'opacity-100'
        }`}
      />
      <div
        aria-hidden="true"
        className={`fixed inset-0 pointer-events-none transition-opacity duration-[420ms] ${
          isAr
            ? 'bg-gradient-to-bl from-[#021327]/88 via-[#041e3c]/72 to-[#083562]/62'
            : 'bg-gradient-to-br from-[#021327]/88 via-[#041e3c]/72 to-[#083562]/62'
        } ${portalStage === 'portal-open' ? 'opacity-0' : 'opacity-100'}`}
      />
      <div
        aria-hidden="true"
        className={`fixed -top-24 right-[10%] w-[480px] h-[480px] rounded-full pointer-events-none bg-[#f97316]/16 blur-[140px] transition-opacity duration-[420ms] ${
          portalStage === 'portal-open' ? 'opacity-0' : 'opacity-100'
        }`}
      />
      <div
        aria-hidden="true"
        className={`fixed -bottom-24 left-[8%] w-[520px] h-[520px] rounded-full pointer-events-none bg-[#38bdf8]/14 blur-[150px] transition-opacity duration-[420ms] ${
          portalStage === 'portal-open' ? 'opacity-0' : 'opacity-100'
        }`}
      />

      <div
        aria-hidden="true"
        className={`fixed inset-0 pointer-events-none bg-gradient-to-br from-[#020c1a] via-[#03172e] to-[#05213f] transition-opacity duration-[420ms] ease-out ${
          isPortalActive && portalStage !== 'reduced-exit' && portalStage !== 'portal-open'
            ? 'opacity-95'
            : 'opacity-0'
        }`}
      />

      <div
        aria-hidden="true"
        onClick={() => {
          if (!isSubmitting && !isSuccess) onClose();
        }}
        className={`fixed inset-0 ${portalStage === 'portal-open' ? 'pointer-events-none' : ''}`}
      />

      {/* Close Button */}
      <button
        type="button"
        onClick={() => {
          if (!isSubmitting && !isSuccess) onClose();
        }}
        disabled={isSubmitting || isSuccess}
        aria-label={isAr ? 'إغلاق شاشة تسجيل الدخول' : 'Close sign in screen'}
        className={`fixed top-4 sm:top-6 ${
          isAr ? 'left-4 sm:left-6' : 'right-4 sm:right-6'
        } z-20 min-h-10 min-w-10 px-3.5 py-2 rounded-full border border-sky-300/25 bg-[#03172e]/65 hover:bg-[#052344]/85 hover:border-[#f97316]/65 backdrop-blur-xl text-xs font-semibold text-white/90 hover:text-white inline-flex items-center gap-1.5 transition-[opacity,colors] duration-250 cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316] ${
          isPortalActive ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <X className="w-4 h-4" />
        <span className="hidden sm:inline">{isAr ? 'إغلاق' : 'Close'}</span>
      </button>

      {/* Post-Authentication Centered ERTH Logo Split Transition Stage */}
      {isPortalActive && portalStage !== 'reduced-exit' && logoOrigin && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-30 pointer-events-none flex items-center justify-center overflow-hidden"
        >
          <div
            className={`absolute w-[560px] h-[560px] rounded-full transition-[opacity,transform] duration-[540ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
              portalStage === 'confirming'
                ? 'opacity-75 scale-90'
                : portalStage === 'logo-expand' || portalStage === 'logo-split'
                  ? 'opacity-100 scale-115'
                  : 'opacity-0 scale-150'
            }`}
            style={{
              background:
                'radial-gradient(circle, rgba(251,146,60,0.38) 0%, rgba(245,158,11,0.22) 30%, rgba(56,189,248,0.22) 56%, transparent 74%)',
            }}
          />

          {(portalStage === 'logo-expand' || portalStage === 'logo-split') && (
            <div
              className="erth-portal-halo-pulse absolute w-[320px] h-[320px] rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,237,213,0.36) 0%, rgba(249,115,22,0.42) 36%, rgba(56,189,248,0.18) 62%, transparent 76%)',
              }}
            />
          )}

          {(portalStage === 'logo-split' || portalStage === 'portal-open') && (
            <>
              <div
                className={`absolute w-[340px] h-[440px] rounded-full will-change-transform transition-[transform,opacity] duration-[460ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  portalStage === 'portal-open' ? 'opacity-0' : 'erth-split-seam-glow'
                }`}
                style={{
                  transform:
                    portalStage === 'portal-open' ? 'scaleX(4.4) scaleY(1.45)' : undefined,
                  background:
                    'radial-gradient(ellipse at center, rgba(255,247,237,0.72) 0%, rgba(251,146,60,0.46) 32%, rgba(245,158,11,0.24) 55%, rgba(56,189,248,0.16) 72%, transparent 84%)',
                }}
              />
              <div
                className={`absolute w-[3px] h-72 rounded-full bg-gradient-to-b from-transparent via-[#fde68a]/90 to-transparent will-change-transform transition-[transform,opacity] duration-[460ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  portalStage === 'portal-open'
                    ? 'scale-x-[36] scale-y-150 opacity-0'
                    : splitSpread
                      ? 'scale-x-[14] scale-y-110 opacity-70'
                      : 'scale-x-100 scale-y-75 opacity-95'
                }`}
              />
            </>
          )}

          {portalStage !== 'logo-split' && portalStage !== 'portal-open' && (
            <div
              className="w-[300px] h-[200px] flex items-center justify-center will-change-transform transition-transform duration-[520ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{
                transform: logoCentered
                  ? `translate3d(0, 0, 0) scale(${currentLogoScale.toFixed(3)})`
                  : `translate3d(${logoOrigin.dx.toFixed(1)}px, ${logoOrigin.dy.toFixed(1)}px, 0) scale(${logoOrigin.scale0.toFixed(3)})`,
              }}
            >
              <img
                src={ERTH_LOGO_PATH}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
          )}

          {(portalStage === 'logo-split' || portalStage === 'portal-open') && (
            <div
              className="relative w-[300px] h-[200px] flex items-center justify-center will-change-transform"
              style={{
                transform: `translate3d(0, 0, 0) scale(${logoOrigin.expandedScale.toFixed(3)})`,
              }}
            >
              <div
                className="absolute inset-0 will-change-transform transition-[transform,opacity] duration-[480ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  clipPath: 'inset(0 50% 0 0)',
                  transform:
                    portalStage === 'portal-open'
                      ? `translate3d(-${openShiftPx}px, 0, 0) scale(1.06)`
                      : splitSpread
                        ? `translate3d(-${splitShiftPx}px, 0, 0) scale(1.02)`
                        : 'translate3d(0, 0, 0) scale(1)',
                  opacity: portalStage === 'portal-open' ? 0 : 1,
                }}
              >
                <img
                  src={ERTH_LOGO_PATH}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>

              <div
                className="absolute inset-0 will-change-transform transition-[transform,opacity] duration-[480ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  clipPath: 'inset(0 0 0 50%)',
                  transform:
                    portalStage === 'portal-open'
                      ? `translate3d(${openShiftPx}px, 0, 0) scale(1.06)`
                      : splitSpread
                        ? `translate3d(${splitShiftPx}px, 0, 0) scale(1.02)`
                        : 'translate3d(0, 0, 0) scale(1)',
                  opacity: portalStage === 'portal-open' ? 0 : 1,
                }}
              >
                <img
                  src={ERTH_LOGO_PATH}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          )}

          <div
            className={`absolute top-1/2 mt-28 sm:mt-36 px-6 text-center transition-[opacity,transform] duration-[320ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
              portalStage === 'confirming' || portalStage === 'logo-expand'
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-2'
            }`}
          >
            <p className="font-display font-bold text-base sm:text-xl text-white drop-shadow-[0_2px_16px_rgba(2,12,28,0.9)]">
              {isAr ? 'مرحباً بك في عالم إرث' : 'Welcome to the World of Erth'}
            </p>
          </div>
        </div>
      )}

      {/* Centered Frosted Glassmorphism Unified Login Card */}
      <div
        className={`relative z-10 w-full max-w-[460px] my-auto rounded-3xl overflow-hidden border bg-[#041d38]/68 backdrop-blur-2xl p-6 sm:p-8 text-white transition-[opacity,transform,border-color,box-shadow] duration-[280ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isPortalActive && portalStage !== 'reduced-exit'
            ? 'opacity-0 scale-[0.96] pointer-events-none'
            : visible && !exiting
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-95 translate-y-3'
        } ${
          isSuccess
            ? 'border-[#f97316]/80 shadow-[0_26px_75px_rgba(2,12,28,0.82),0_0_45px_rgba(249,115,22,0.36)]'
            : 'border-sky-300/28 shadow-[0_26px_75px_rgba(2,12,28,0.8),0_0_38px_rgba(249,115,22,0.12),inset_0_1px_0_rgba(255,255,255,0.2)]'
        }`}
      >
        <div
          aria-hidden="true"
          className="erth-card-rim-sheen pointer-events-none absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#fb923c]/75 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 w-40 h-40 rounded-full bg-[#f97316]/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-16 w-44 h-44 rounded-full bg-[#38bdf8]/12 blur-3xl"
        />

        {/* Logo & Title */}
        <div className="relative flex flex-col items-center text-center">
          <div
            className={`w-24 h-16 sm:w-[108px] sm:h-[72px] rounded-2xl p-2 flex items-center justify-center border transition-[transform,box-shadow,border-color,opacity] duration-250 ${
              isPortalActive && portalStage !== 'reduced-exit'
                ? 'opacity-0 border-transparent'
                : isSuccess
                  ? 'scale-105 border-[#f97316]/80 bg-[#f97316]/15 shadow-[0_0_32px_rgba(249,115,22,0.45)]'
                  : isInteracting
                    ? 'border-[#38bdf8]/65 bg-[#03172e]/70 shadow-[0_0_24px_rgba(56,189,248,0.28)]'
                    : 'border-sky-300/25 bg-[#03172e]/60 shadow-[0_8px_24px_rgba(2,12,28,0.45)]'
            }`}
          >
            <img
              ref={logoImgRef}
              src={ERTH_LOGO_PATH}
              alt={isAr ? 'شعار نادي إرث' : 'Erth Club Logo'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>

          <h1
            id="erth-glass-login-title"
            className="mt-4 font-display font-extrabold text-xl sm:text-2xl text-white"
          >
            {viewMode === 'recovery'
              ? isAr
                ? 'استعادة كلمة المرور'
                : 'Reset Password'
              : isAr
                ? 'تسجيل الدخول الموحد — نادي إرث'
                : 'Unified Sign In — Erth Club'}
          </h1>

          <p className="mt-1.5 text-xs sm:text-sm text-sky-100/85 leading-relaxed">
            {viewMode === 'recovery'
              ? recoveryStep === 'verify'
                ? isAr
                  ? 'أدخل كلمة المرور الجديدة لتأمين حسابك والعودة لتسجيل الدخول.'
                  : 'Enter your new password to secure your account.'
                : isAr
                  ? 'أدخل بريدك الإلكتروني لإعادة تعيين كلمة المرور والوصول إلى حسابك.'
                  : 'Enter your email to reset your password and recover access.'
              : isAr
                ? 'أدخل بريدك الإلكتروني وكلمة المرور — سيتم توجيهك تلقائياً حسب صلاحيات حسابك.'
                : 'Enter your email and password — you will be routed automatically by role permissions.'}
          </p>
        </div>

        {/* Recovery Success Feedback */}
        <AnimatePresence>
          {recoveryFeedback && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="relative mt-4 rounded-xl border border-emerald-400/45 bg-emerald-500/18 px-3.5 py-2.5 text-xs text-emerald-100"
            >
              {recoveryFeedback}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Inline Error Alert */}
        <AnimatePresence>
          {status === 'error' && errorMessage && (
            <motion.div
              id="erth-glass-login-error"
              role="alert"
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.22, ease: ERTH_EASE }}
              className="relative mt-4 rounded-xl border border-rose-400/45 bg-rose-500/18 px-3.5 py-2.5 flex items-center gap-2.5 text-xs sm:text-sm text-rose-100"
            >
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
              <span>{errorMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {viewMode === 'recovery' ? (
          <div className="relative mt-6 space-y-4">
            {recoveryStep === 'email' ? (
              <form onSubmit={handleRecoveryRequestSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-sky-50 mb-1.5">
                    {isAr ? 'البريد الإلكتروني المرتبط بالحساب' : 'Account Email Address'}
                  </label>
                  <div className="relative flex items-center rounded-xl border border-sky-300/25 bg-[#021327]/72">
                    <Mail className={`w-4 h-4 shrink-0 text-sky-200/70 ${isAr ? 'mr-3.5' : 'ml-3.5'}`} />
                    <input
                      type="email"
                      dir="ltr"
                      value={recoveryEmail}
                      onChange={(e) => setRecoveryEmail(e.target.value)}
                      placeholder="name@example.com"
                      className={`w-full h-11 bg-transparent px-3 text-sm text-white placeholder:text-sky-100/40 focus:outline-none ${
                        isAr ? 'text-right placeholder:text-right' : 'text-left'
                      }`}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={recoverySubmitting}
                  className="w-full min-h-11 py-2.5 px-5 rounded-xl font-bold text-sm text-white bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                >
                  {recoverySubmitting ? <OrbitalLoader size={16} /> : <KeyRound className="w-4 h-4" />}
                  <span>
                    {recoverySubmitting
                      ? isAr
                        ? 'جارٍ الإرسال...'
                        : 'Sending...'
                      : isAr
                        ? 'إرسال رابط إعادة التعيين'
                        : 'Send Reset Link'}
                  </span>
                </button>
              </form>
            ) : recoveryStep === 'link_sent' ? (
              <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-4 text-xs sm:text-sm text-emerald-100 leading-relaxed space-y-2 text-center">
                <p className="font-bold text-white">
                  {isAr
                    ? 'تم إرسال رابط إعادة تعيين كلمة المرور'
                    : 'Password reset link sent'}
                </p>
                <p>
                  {isAr
                    ? 'تحقق من بريدك الإلكتروني واضغط على الرابط لفتح شاشة تعيين كلمة المرور الجديدة.'
                    : 'Check your email inbox and click the link to set your new password.'}
                </p>
              </div>
            ) : (
              <form onSubmit={handleRecoveryResetSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-sky-50 mb-1">
                    {isAr ? 'كلمة المرور الجديدة (6 أحرف+)' : 'New Password (6+ chars)'}
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={recoveryNewPassword}
                    onChange={(e) => setRecoveryNewPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full h-10 px-3 rounded-xl border border-sky-300/25 bg-[#021327]/72 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-sky-50 mb-1">
                    {isAr ? 'تأكيد كلمة المرور الجديدة' : 'Confirm New Password'}
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={recoveryConfirmPassword}
                    onChange={(e) => setRecoveryConfirmPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full h-10 px-3 rounded-xl border border-sky-300/25 bg-[#021327]/72 text-sm text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={recoverySubmitting}
                  className="w-full min-h-11 py-2.5 px-5 rounded-xl font-bold text-sm text-white bg-gradient-to-l from-[#f97316] to-[#ea580c] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                >
                  {recoverySubmitting ? <OrbitalLoader size={16} /> : <KeyRound className="w-4 h-4" />}
                  <span>
                    {recoverySubmitting
                      ? isAr
                        ? 'جارٍ الحفظ...'
                        : 'Saving...'
                      : isAr
                        ? 'حفظ كلمة المرور الجديدة'
                        : 'Save New Password'}
                  </span>
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => {
                setViewMode('signin');
                setStatus('idle');
                setErrorMessage('');
              }}
              className="w-full text-center text-xs text-sky-200 hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer pt-1"
            >
              {isAr ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
              <span>{isAr ? 'العودة إلى تسجيل الدخول' : 'Back to Sign In'}</span>
            </button>
          </div>
        ) : (
          /* Unified Sign-In Form (No UI role picker!) */
          <motion.form
            onSubmit={handleSubmit}
            noValidate
            animate={status === 'error' ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }}
            transition={{ duration: 0.32, ease: ERTH_EASE }}
            className="relative mt-5 space-y-4"
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="erth-glass-email" className="block text-xs font-bold text-sky-50">
                  {isAr ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <StrokeCheckmark checked={isEmailValid} size={16} />
              </div>
              <div
                className={`relative flex items-center rounded-xl border bg-[#021327]/68 transition-[border-color,box-shadow,background-color] duration-200 ${
                  errorField === 'email'
                    ? 'border-rose-400/80 shadow-[0_0_0_3px_rgba(251,113,133,0.18)]'
                    : focusedField === 'email'
                      ? 'border-[#38bdf8] bg-[#021327]/88 shadow-[0_0_0_3px_rgba(56,189,248,0.22)]'
                      : 'border-sky-300/25 hover:border-sky-300/45'
                }`}
              >
                <Mail
                  aria-hidden="true"
                  className={`w-4 h-4 shrink-0 ${isAr ? 'mr-3.5' : 'ml-3.5'} transition-colors ${
                    focusedField === 'email' ? 'text-[#38bdf8]' : 'text-sky-200/65'
                  }`}
                />
                <input
                  ref={emailInputRef}
                  id="erth-glass-email"
                  type="email"
                  autoComplete="email"
                  dir="ltr"
                  value={email}
                  disabled={isSubmitting || isSuccess}
                  aria-invalid={errorField === 'email'}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status === 'error') {
                      setStatus('idle');
                      setErrorField(null);
                      setErrorMessage('');
                    }
                  }}
                  placeholder={isAr ? 'example@erth.club' : 'name@example.com'}
                  className={`w-full h-11 bg-transparent px-3 text-sm text-white placeholder:text-sky-100/40 focus:outline-none disabled:opacity-60 ${
                    isAr ? 'text-right placeholder:text-right' : 'text-left'
                  }`}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="erth-glass-password" className="block text-xs font-bold text-sky-50">
                  {isAr ? 'كلمة المرور' : 'Password'}
                </label>
                <StrokeCheckmark checked={isPasswordValid} size={16} />
              </div>
              <div
                className={`relative flex items-center rounded-xl border bg-[#021327]/68 transition-[border-color,box-shadow,background-color] duration-200 ${
                  errorField === 'password'
                    ? 'border-rose-400/80 shadow-[0_0_0_3px_rgba(251,113,133,0.18)]'
                    : focusedField === 'password'
                      ? 'border-[#38bdf8] bg-[#021327]/88 shadow-[0_0_0_3px_rgba(56,189,248,0.22)]'
                      : 'border-sky-300/25 hover:border-sky-300/45'
                }`}
              >
                <Lock
                  aria-hidden="true"
                  className={`w-4 h-4 shrink-0 ${isAr ? 'mr-3.5' : 'ml-3.5'} transition-colors ${
                    focusedField === 'password' ? 'text-[#38bdf8]' : 'text-sky-200/65'
                  }`}
                />
                <input
                  ref={passwordInputRef}
                  id="erth-glass-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  disabled={isSubmitting || isSuccess}
                  aria-invalid={errorField === 'password'}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (status === 'error') {
                      setStatus('idle');
                      setErrorField(null);
                      setErrorMessage('');
                    }
                  }}
                  placeholder="••••••••"
                  className="w-full h-11 bg-transparent px-3 text-sm text-white placeholder:text-sky-100/40 focus:outline-none disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={isSubmitting || isSuccess}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className={`p-2 ${isAr ? 'ml-1.5' : 'mr-1.5'} rounded-lg text-sky-200/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer`}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
              <label className="inline-flex items-center gap-2 text-sky-100/85 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberEmail}
                  disabled={isSubmitting || isSuccess}
                  onChange={(e) => setRememberEmail(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#f97316] cursor-pointer"
                />
                <span>{isAr ? 'تذكرني' : 'Remember me'}</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setViewMode('recovery');
                  setRecoveryEmail(email);
                  setStatus('idle');
                  setErrorMessage('');
                }}
                disabled={isSubmitting || isSuccess}
                className="text-sky-300 hover:text-[#fb923c] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{isAr ? 'نسيت كلمة المرور؟' : 'Forgot password?'}</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || isSuccess}
              className={`w-full min-h-12 py-3 px-5 rounded-xl font-bold text-sm text-white transition-all duration-200 flex items-center justify-center gap-2.5 cursor-pointer active:scale-[0.98] disabled:cursor-not-allowed ${
                isSuccess
                  ? 'bg-gradient-to-l from-emerald-500 to-emerald-600 shadow-[0_10px_30px_rgba(16,185,129,0.42)]'
                  : 'bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] shadow-[0_10px_28px_rgba(249,115,22,0.44)]'
              }`}
            >
              {isSubmitting ? (
                <>
                  <OrbitalLoader size={17} />
                  <span>{isAr ? 'جارٍ التحقق من الصلاحيات...' : 'Verifying account...'}</span>
                </>
              ) : isSuccess ? (
                <>
                  <StrokeCheckmark checked size={18} className="bg-white/20 border-white/50 shadow-none" />
                  <span>{isAr ? 'تم التحقق بنجاح' : 'Verified'}</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span>{isAr ? 'دخول إلى حسابي' : 'Sign In'}</span>
                </>
              )}
            </button>

            {/* Membership Registration Link */}
            <div className="pt-3 border-t border-sky-300/18 text-center space-y-1">
              <div className="text-xs sm:text-sm text-sky-100/85">
                {isAr ? 'ليس لديك حساب؟' : "Don't have an account?"}{' '}
                <button
                  type="button"
                  onClick={() => handleNavigateOut('membership')}
                  disabled={isSubmitting || isSuccess}
                  className="font-bold text-[#fb923c] hover:text-orange-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تقديم طلب انضمام' : 'Apply for Membership'}</span>
                </button>
              </div>
              <p className="text-[11px] text-sky-200/65">
                {isAr
                  ? 'التسجيل يُنشئ طلب انضمام يراجع من قِبل إدارة النادي قبل تفعيل لوحة العضو.'
                  : 'Registration submits an application reviewed by club management before dashboard activation.'}
              </p>
            </div>

            {/* Explicit Isolated Test Sandbox Launcher */}
            {onEnterSandboxPersona && (
              <div className="pt-2 border-t border-sky-300/12">
                <button
                  type="button"
                  onClick={() => setShowSandboxMenu((prev) => !prev)}
                  className="w-full py-2 px-3 rounded-xl border border-amber-400/25 bg-amber-500/10 hover:bg-amber-500/18 text-[11px] font-bold text-amber-200 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <FlaskConical className="w-3.5 h-3.5 text-amber-300" />
                  <span>
                    {isAr
                      ? 'تجربة الحسابات والصلاحيات في بيئة الاختبار [تجريبي]'
                      : 'Test Roles & RBAC in Isolated Sandbox [TEST]'}
                  </span>
                </button>

                <AnimatePresence>
                  {showSandboxMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="mt-2.5 rounded-2xl border border-amber-400/30 bg-[#021327]/90 p-3 space-y-2"
                    >
                      <p className="text-[10px] text-amber-200/85 leading-relaxed">
                        {isAr
                          ? 'بيانات تجريبية معزولة تماماً لاختبار الصلاحيات ومسار القبول/الرفض قبل ربط Supabase.'
                          : 'Strictly isolated mock personas to verify RBAC routing & approval gates before Supabase.'}
                      </p>
                      <div className="grid grid-cols-1 gap-1.5">
                        {SANDBOX_PERSONAS.map((persona) => (
                          <button
                            key={persona.id}
                            type="button"
                            onClick={() => handleSandboxSelect(persona)}
                            className="w-full text-start px-3 py-2 rounded-xl border border-sky-300/18 bg-white/5 hover:border-[#fb923c]/60 hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white">
                                {isAr ? persona.labelAr : persona.labelEn}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-200 text-[10px] font-bold">
                                {isAr ? persona.badgeAr : persona.badgeEn}
                              </span>
                            </div>
                            <p className="text-[10px] text-sky-100/70 mt-0.5">
                              {isAr ? persona.descriptionAr : persona.descriptionEn}
                            </p>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </motion.form>
        )}
      </div>
    </div>
  );
};

