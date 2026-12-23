import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'motion/react';
import { Check, Copy, Heart } from 'lucide-react';
import { ERTH_EASE, ERTH_SPRING, tactileTap } from './MotionPrimitives';

/* ============================================================================
 * 1. SpotlightSurface (UI Moments: Magnet Grid / Ripple Pad inspiration)
 * GPU-composited cursor radial illumination & subtle lift inside glass cards.
 * Disabled automatically on touch devices and prefers-reduced-motion.
 * ========================================================================== */
interface SpotlightSurfaceProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  asButton?: boolean;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  ariaLabel?: string;
}

export const SpotlightSurface: React.FC<SpotlightSurfaceProps> = ({
  children,
  className = '',
  spotlightColor = 'rgba(249, 115, 22, 0.14)',
  asButton = false,
  onClick,
  type = 'button',
  ariaLabel,
}) => {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | HTMLButtonElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const [canHoverPointer, setCanHoverPointer] = useState(false);

  useEffect(() => {
    if (prefersReduced) {
      setCanHoverPointer(false);
      return;
    }
    const mq = window.matchMedia?.('(hover: hover) and (pointer: fine)');
    setCanHoverPointer(Boolean(mq?.matches));
  }, [prefersReduced]);

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!canHoverPointer || !containerRef.current || !glowRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    glowRef.current.style.opacity = '1';
    glowRef.current.style.background = `radial-gradient(280px circle at ${x}px ${y}px, ${spotlightColor}, transparent 72%)`;
  };

  const handlePointerLeave = () => {
    if (!glowRef.current) return;
    glowRef.current.style.opacity = '0';
  };

  const sharedOverlay = (
    <div
      ref={glowRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300"
    />
  );

  if (asButton) {
    return (
      <motion.button
        ref={containerRef as React.RefObject<HTMLButtonElement>}
        type={type}
        aria-label={ariaLabel}
        whileHover={prefersReduced ? undefined : { y: -3 }}
        whileTap={prefersReduced ? undefined : tactileTap}
        onClick={onClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`relative overflow-hidden ${className}`}
      >
        {sharedOverlay}
        {children}
      </motion.button>
    );
  }

  return (
    <div
      ref={containerRef as React.RefObject<HTMLDivElement>}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative overflow-hidden ${className}`}
    >
      {sharedOverlay}
      {children}
    </div>
  );
};

/* ============================================================================
 * 2. OdometerCounter (UI Moments: Odometer Stepper inspiration)
 * Smooth numeric count-up when entering viewport; instant when reduced-motion.
 * ========================================================================== */
interface OdometerCounterProps {
  value: number;
  suffix?: string;
  prefix?: string;
  durationMs?: number;
  className?: string;
}

export const OdometerCounter: React.FC<OdometerCounterProps> = ({
  value,
  suffix = '',
  prefix = '',
  durationMs = 700,
  className = '',
}) => {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.25 });
  const [displayValue, setDisplayValue] = useState<number>(value);
  const displayValueRef = useRef<number>(value);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (prefersReduced) {
      displayValueRef.current = value;
      setDisplayValue(value);
      return;
    }
    if (!isInView) return;

    const startVal = hasAnimatedRef.current ? displayValueRef.current : 0;
    hasAnimatedRef.current = true;
    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (value - startVal) * eased);
      displayValueRef.current = current;
      setDisplayValue(current);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, isInView, prefersReduced, durationMs]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {displayValue}
      {suffix}
    </span>
  );
};

/* ============================================================================
 * 3. TideProgressBar (UI Moments: Tide Progress inspiration)
 * GPU scaleX animated progress meter respecting RTL/LTR origin.
 * ========================================================================== */
interface TideProgressBarProps {
  value: number;
  max: number;
  className?: string;
  barClassName?: string;
  heightClass?: string;
}

export const TideProgressBar: React.FC<TideProgressBarProps> = ({
  value,
  max,
  className = '',
  barClassName = 'bg-gradient-to-l from-[#f97316] to-[#38bdf8]',
  heightClass = 'h-1.5',
}) => {
  const prefersReduced = useReducedMotion();
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(ratio * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`w-full ${heightClass} rounded-full bg-sky-950/10 dark:bg-white/12 overflow-hidden ${className}`}
    >
      <motion.div
        initial={prefersReduced ? { scaleX: ratio } : { scaleX: 0 }}
        whileInView={{ scaleX: ratio }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.65, ease: ERTH_EASE }}
        className={`w-full h-full rounded-full origin-left rtl:origin-right ${barClassName}`}
      />
    </div>
  );
};

/* ============================================================================
 * 4. CopyButton (UI Moments: Copy Button + Stroke Checklist feedback)
 * One-click clipboard copy with crisp SVG checkmark confirmation.
 * ========================================================================== */
interface CopyButtonProps {
  value: string;
  labelCopy?: string;
  labelCopied?: string;
  className?: string;
}

export const CopyButton: React.FC<CopyButtonProps> = ({
  value,
  labelCopy = 'Copy',
  labelCopied = 'Copied',
  className = '',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted iframe; fail silently
    }
  };

  return (
    <motion.button
      type="button"
      whileTap={tactileTap}
      onClick={handleCopy}
      title={copied ? labelCopied : labelCopy}
      aria-label={copied ? labelCopied : labelCopy}
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
        copied
          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35'
          : 'erth-glass-subtle text-slate-600 dark:text-sky-100/80 hover:text-[#f97316] dark:hover:text-[#fb923c]'
      } ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {copied ? (
          <motion.span
            key="copied"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.7, opacity: 0 }}
            transition={{ duration: 0.16, ease: ERTH_EASE }}
            className="inline-flex items-center gap-1"
          >
            <Check className="w-3 h-3" />
            <span>{labelCopied}</span>
          </motion.span>
        ) : (
          <motion.span
            key="copy"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.7, opacity: 0 }}
            transition={{ duration: 0.16, ease: ERTH_EASE }}
            className="inline-flex items-center gap-1"
          >
            <Copy className="w-3 h-3" />
            <span>{labelCopy}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
};

/* ============================================================================
 * 5. LikeBurstButton (UI Moments: Like Burst inspiration)
 * Cultural appreciation toggle with subtle radial spark burst.
 * ========================================================================== */
interface LikeBurstButtonProps {
  active: boolean;
  count?: number;
  label: string;
  onToggle: (e: React.MouseEvent) => void;
  className?: string;
}

const BURST_ANGLES = [0, 60, 120, 180, 240, 300];

export const LikeBurstButton: React.FC<LikeBurstButtonProps> = ({
  active,
  count,
  label,
  onToggle,
  className = '',
}) => {
  const prefersReduced = useReducedMotion();
  const [burstKey, setBurstKey] = useState(0);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!active) {
      setBurstKey((prev) => prev + 1);
    }
    onToggle(e);
  };

  return (
    <motion.button
      type="button"
      whileTap={tactileTap}
      onClick={handleClick}
      aria-pressed={active}
      aria-label={label}
      className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
        active
          ? 'bg-orange-500/18 text-[#ea580c] dark:text-[#fb923c] border border-orange-500/45'
          : 'erth-glass-subtle text-slate-600 dark:text-sky-100/80 hover:border-[#f97316]/60'
      } ${className}`}
    >
      <span className="relative inline-flex items-center justify-center">
        <motion.span
          animate={active && !prefersReduced ? { scale: [1, 1.32, 1] } : { scale: 1 }}
          transition={{ duration: 0.34, ease: ERTH_EASE }}
          className="inline-flex"
        >
          <Heart className={`w-3.5 h-3.5 ${active ? 'fill-current' : ''}`} />
        </motion.span>

        {!prefersReduced && burstKey > 0 && active && (
          <span key={burstKey} aria-hidden="true" className="pointer-events-none absolute inset-0">
            {BURST_ANGLES.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const tx = Math.cos(rad) * 14;
              const ty = Math.sin(rad) * 14;
              return (
                <motion.span
                  key={deg}
                  initial={{ x: 0, y: 0, scale: 1, opacity: 0.95 }}
                  animate={{ x: tx, y: ty, scale: 0, opacity: 0 }}
                  transition={{ duration: 0.45, ease: ERTH_EASE }}
                  className="absolute left-1/2 top-1/2 -ml-0.5 -mt-0.5 w-1 h-1 rounded-full bg-[#f97316]"
                />
              );
            })}
          </span>
        )}
      </span>
      <span>{label}</span>
      {typeof count === 'number' && (
        <span className="tabular-nums opacity-85">({count})</span>
      )}
    </motion.button>
  );
};

/* ============================================================================
 * 6. StrokeCheckmark (UI Moments: Stroke Checklist SVG draw animation)
 * ========================================================================== */
interface StrokeCheckmarkProps {
  checked: boolean;
  size?: number;
  className?: string;
}

export const StrokeCheckmark: React.FC<StrokeCheckmarkProps> = ({
  checked,
  size = 18,
  className = '',
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`inline-flex items-center justify-center rounded-full border transition-colors shrink-0 ${
        checked
          ? 'bg-[#f97316] border-[#f97316] text-white shadow-[0_0_12px_rgba(249,115,22,0.4)]'
          : 'border-sky-900/20 dark:border-sky-300/30 bg-transparent text-transparent'
      } ${className}`}
    >
      <svg viewBox="0 0 16 16" className="w-3 h-3" fill="none">
        <motion.path
          d="M3.5 8.5 L6.5 11.5 L12.5 4.5"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{
            pathLength: checked ? 1 : 0,
            opacity: checked ? 1 : 0,
          }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.25, ease: ERTH_EASE }}
        />
      </svg>
    </span>
  );
};

/* ============================================================================
 * 7. OrbitalLoader (UI Moments: Breath Orb / Geometric Loader)
 * Lightweight SVG orbital spinner aligned with Erth sky-orange aesthetics.
 * ========================================================================== */
interface OrbitalLoaderProps {
  size?: number;
  className?: string;
}

export const OrbitalLoader: React.FC<OrbitalLoaderProps> = ({
  size = 18,
  className = '',
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 24 24"
      style={{ width: size, height: size }}
      aria-hidden="true"
      animate={prefersReduced ? undefined : { rotate: 360 }}
      transition={
        prefersReduced
          ? undefined
          : { duration: 1.05, repeat: Infinity, ease: 'linear' }
      }
      className={`shrink-0 ${className}`}
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="2.5"
      />
      <path
        d="M12 3 A9 9 0 0 1 21 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </motion.svg>
  );
};

/* ============================================================================
 * 8. ScrollProgressRibbon (UI Moments: Step Track / Tide Progress)
 * Fixed 2px reading depth ribbon below the header. Uses scaleX only.
 * ========================================================================== */
export const ScrollProgressRibbon: React.FC = () => {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  if (prefersReduced) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-16 inset-x-0 z-30 h-[2px] pointer-events-none bg-transparent"
    >
      <motion.div
        style={{ scaleX }}
        className="w-full h-full bg-gradient-to-r from-[#38bdf8] via-[#f97316] to-[#fb923c] origin-left rtl:origin-right opacity-85"
      />
    </div>
  );
};

/* ============================================================================
 * 9. SegmentedTabs (UI Moments: Leaf Tabs spring indicator)
 * Reusable accessible segmented tab control with layoutId spring indicator.
 * ========================================================================== */
export interface SegmentedTabOption<T extends string> {
  id: T;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
}

interface SegmentedTabsProps<T extends string> {
  options: SegmentedTabOption<T>[];
  value: T;
  onChange: (val: T) => void;
  layoutId: string;
  className?: string;
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  className = '',
}: SegmentedTabsProps<T>) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {options.map((opt) => {
        const active = value === opt.id;
        const Icon = opt.icon;
        return (
          <motion.button
            key={opt.id}
            type="button"
            whileTap={tactileTap}
            onClick={() => onChange(opt.id)}
            className={`relative px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              active
                ? 'text-white'
                : 'erth-glass-subtle text-slate-700 dark:text-sky-50 hover:border-[#f97316] dark:hover:border-[#fb923c]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={ERTH_SPRING}
                className="absolute inset-0 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] shadow-[0_6px_18px_rgba(249,115,22,0.38)]"
              />
            )}
            {Icon && <Icon className="relative z-10 w-3.5 h-3.5" />}
            <span className="relative z-10">{opt.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
