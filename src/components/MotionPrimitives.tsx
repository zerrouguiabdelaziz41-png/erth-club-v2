import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, type HTMLMotionProps } from 'motion/react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export const ERTH_EASE = [0.16, 1, 0.3, 1] as const;

export const ERTH_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.85,
};

export const ERTH_VIEWPORT = {
  once: true,
  amount: 0.12,
} as const;

export const tactileTap = { scale: 0.97 };
export const subtleCardHover = { y: -3 };

interface RevealBlockProps extends HTMLMotionProps<'div'> {
  delay?: number;
  yOffset?: number;
}

export const RevealBlock: React.FC<RevealBlockProps> = ({
  children,
  delay = 0,
  yOffset = 14,
  className = '',
  ...rest
}) => (
  <motion.div
    initial={{ opacity: 0, y: yOffset }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={ERTH_VIEWPORT}
    transition={{ duration: 0.48, delay, ease: ERTH_EASE }}
    className={className}
    {...rest}
  >
    {children}
  </motion.div>
);

interface StaggerGridProps extends HTMLMotionProps<'div'> {
  staggerDelay?: number;
}

export const StaggerGrid: React.FC<StaggerGridProps> = ({
  children,
  staggerDelay = 0.055,
  className = '',
  ...rest
}) => (
  <motion.div
    initial="hidden"
    whileInView="visible"
    viewport={ERTH_VIEWPORT}
    variants={{
      hidden: {},
      visible: {
        transition: {
          staggerChildren: staggerDelay,
        },
      },
    }}
    className={className}
    {...rest}
  >
    {children}
  </motion.div>
);

export const StaggerItem: React.FC<HTMLMotionProps<'div'>> = ({
  children,
  className = '',
  ...rest
}) => (
  <motion.div
    variants={{
      hidden: { opacity: 0, y: 14 },
      visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.44, ease: ERTH_EASE },
      },
    }}
    className={className}
    {...rest}
  >
    {children}
  </motion.div>
);

interface GlassModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  panelClassName?: string;
  zIndexClass?: string;
  ariaLabel?: string;
}

export const GlassModal: React.FC<GlassModalProps> = ({
  isOpen,
  onClose,
  children,
  maxWidthClass = 'max-w-lg',
  panelClassName = 'rounded-2xl erth-glass p-6',
  zIndexClass = 'z-[90]',
  ariaLabel,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const modalMarkup = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: ERTH_EASE }}
          onClick={onClose}
          className={`fixed inset-0 ${zIndexClass} overflow-y-auto flex items-start sm:items-center justify-center p-4 sm:p-6 bg-[#021226]/78 backdrop-blur-md`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.28, ease: ERTH_EASE }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full my-auto ${maxWidthClass} ${panelClassName}`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalMarkup, document.body);
  }

  return modalMarkup;
};

interface NoticeBannerProps {
  show: boolean;
  variant?: 'success' | 'error' | 'info';
  children: React.ReactNode;
  className?: string;
}

export const NoticeBanner: React.FC<NoticeBannerProps> = ({
  show,
  variant = 'success',
  children,
  className = '',
}) => {
  const palette =
    variant === 'error'
      ? 'bg-red-500/12 border-red-400/35 text-red-700 dark:text-red-200'
      : variant === 'info'
        ? 'bg-sky-500/12 border-sky-400/35 text-[#08203a] dark:text-sky-100'
        : 'bg-emerald-500/12 border-emerald-400/35 text-emerald-800 dark:text-emerald-200';

  const IconComp =
    variant === 'error' ? AlertCircle : variant === 'info' ? Info : CheckCircle2;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          role={variant === 'error' ? 'alert' : 'status'}
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.26, ease: ERTH_EASE }}
          className={`rounded-2xl border px-4 py-3.5 text-sm font-medium flex items-center gap-3 ${palette} ${className}`}
        >
          <IconComp className="w-5 h-5 shrink-0" />
          <div className="flex-1 min-w-0">{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
