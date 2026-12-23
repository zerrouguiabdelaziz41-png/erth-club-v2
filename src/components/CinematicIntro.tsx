import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ERTH_LOGO_PATH, IMAGES } from '../data/clubData';
import { mountEnergyFibresScene } from '../intro/energyFibresScene';
import { Language } from '../types';

interface CinematicIntroProps {
  language: Language;
  onComplete: () => void;
}

interface CreativeWorldCard {
  id: string;
  image: string;
  labelAr: string;
  labelEn: string;
  accent: string;
  desktopPosClass: string;
}

const CREATIVE_WORLDS: CreativeWorldCard[] = [
  {
    id: 'cultural',
    image: IMAGES.readingCircle,
    labelAr: 'الأنشطة الثقافية',
    labelEn: 'Cultural Activities',
    accent: 'border-amber-400/50',
    desktopPosClass: 'md:top-[16%] md:right-[8%] lg:right-[11%]',
  },
  {
    id: 'art',
    image: IMAGES.workshopSeminar,
    labelAr: 'الفنون والإبداع',
    labelEn: 'Arts & Creativity',
    accent: 'border-violet-400/50',
    desktopPosClass: 'md:top-[44%] md:right-[4%] lg:right-[7%]',
  },
  {
    id: 'sports',
    image: IMAGES.outdoorTeam,
    labelAr: 'الأنشطة الرياضية',
    labelEn: 'Sports Activities',
    accent: 'border-sky-400/50',
    desktopPosClass: 'md:bottom-[14%] md:right-[9%] lg:right-[12%]',
  },
  {
    id: 'volunteer',
    image: IMAGES.heroSunset,
    labelAr: 'العمل التطوعي',
    labelEn: 'Volunteer Work',
    accent: 'border-amber-400/50',
    desktopPosClass: 'md:top-[16%] md:left-[8%] lg:left-[11%]',
  },
  {
    id: 'social',
    image: IMAGES.readingDiscussion,
    labelAr: 'الأنشطة الاجتماعية',
    labelEn: 'Social Activities',
    accent: 'border-violet-400/50',
    desktopPosClass: 'md:top-[44%] md:left-[4%] lg:left-[7%]',
  },
  {
    id: 'initiatives',
    image: IMAGES.techAward,
    labelAr: 'المبادرات الشبابية',
    labelEn: 'Youth Initiatives',
    accent: 'border-sky-400/50',
    desktopPosClass: 'md:bottom-[14%] md:left-[9%] lg:left-[12%]',
  },
];

// Total duration target: ~5.2s (Scene 1: 0-1.15s, Scene 2: 1.15-2.55s, Scene 3: 2.55-4.15s, Scene 4: 4.15-5.2s)
const TOTAL_INTRO_MS = 5200;
const EXIT_TRANSITION_MS = 750;

export const CinematicIntro: React.FC<CinematicIntroProps> = ({ language, onComplete }) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [webglFallback, setWebglFallback] = useState(false);
  const [stage, setStage] = useState<0 | 1 | 2 | 3>(0);
  const [exiting, setExiting] = useState(false);

  const isAr = language === 'ar';

  const triggerExit = useCallback((immediate = false) => {
    if (completedRef.current) return;
    completedRef.current = true;
    setStage(3);
    setExiting(true);

    if (immediate) {
      onCompleteRef.current();
      return;
    }

    window.setTimeout(() => {
      onCompleteRef.current();
    }, EXIT_TRANSITION_MS);
  }, []);

  // Respect prefers-reduced-motion dynamically and at mount
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      triggerExit(true);
      return;
    }
    const handleMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) triggerExit(true);
    };
    mq.addEventListener('change', handleMotionChange);
    return () => mq.removeEventListener('change', handleMotionChange);
  }, [triggerExit]);

  // Keyboard Escape support for skipping
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerExit(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerExit]);

  // Mount Three.js WebGL2 Energy Fibres scene once + run guaranteed timeline timers
  useEffect(() => {
    const container = canvasMountRef.current;
    let sceneController: { dispose: () => void } | null = null;

    if (container) {
      sceneController = mountEnergyFibresScene({
        container,
        onWebGLUnavailable: () => setWebglFallback(true),
      });
    } else {
      setWebglFallback(true);
    }

    const t1 = window.setTimeout(() => setStage(1), 1100);
    const t2 = window.setTimeout(() => setStage(2), 2550);
    const t3 = window.setTimeout(() => setStage(3), 4150);
    const tDone = window.setTimeout(() => triggerExit(false), TOTAL_INTRO_MS - EXIT_TRANSITION_MS);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(tDone);
      if (sceneController) {
        sceneController.dispose();
      }
    };
  }, [triggerExit]);

  const showIdentity = stage >= 1;
  const showWorlds = stage >= 2;
  const morphingOut = stage >= 3 || exiting;

  return (
    <div
      role="region"
      aria-label={isAr ? 'مقدمة نادي إرث السينمائية' : 'Erth Club Cinematic Intro'}
      className={`fixed inset-0 z-50 overflow-hidden bg-[#030b1c] text-white select-none transition-[opacity,transform] duration-[750ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        exiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Dedicated WebGL2 Canvas Mount (isolated from React HUD overlays) */}
      {!webglFallback && (
        <div
          ref={canvasMountRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
      )}

      {/* CSS Fallback Layer when WebGL2 is unavailable */}
      {webglFallback && (
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(37,99,235,0.28),rgba(139,92,246,0.16)_42%,rgba(3,11,28,1)_82%)]" />
          <div className="erth-intro-fallback-orbit absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] sm:w-[760px] sm:h-[760px] rounded-full border border-sky-400/25" />
          <div className="erth-intro-fallback-orbit-rev absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] sm:w-[560px] sm:h-[560px] rounded-full border border-amber-400/30" />
          <svg
            viewBox="0 0 1200 800"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 w-full h-full opacity-65"
          >
            <defs>
              <linearGradient id="erth-css-fibre-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
                <stop offset="45%" stopColor="#fbbf24" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="erth-css-fibre-blue" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0" />
                <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M -60 580 C 260 440, 420 220, 600 395 C 790 560, 960 280, 1260 190"
              fill="none"
              stroke="url(#erth-css-fibre-gold)"
              strokeWidth="2.5"
              className="erth-intro-fibre-path"
            />
            <path
              d="M -60 210 C 240 310, 410 540, 600 405 C 780 265, 980 510, 1260 610"
              fill="none"
              stroke="url(#erth-css-fibre-blue)"
              strokeWidth="2.2"
              className="erth-intro-fibre-path-delay"
            />
          </svg>
        </div>
      )}

      {/* Subtle Dark Radial Scrim for Editorial Typography Readability */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(3,11,28,0.18)_0%,rgba(3,11,28,0.58)_100%)]"
      />

      {/* Skip Intro Button (No backdrop-filter over WebGL canvas) */}
      <div
        className={`absolute top-5 z-20 ${
          isAr ? 'left-5 sm:left-8' : 'right-5 sm:right-8'
        }`}
      >
        <button
          type="button"
          onClick={() => triggerExit(false)}
          className="min-h-10 px-4 py-2 rounded-full border border-white/25 bg-[#071430]/80 hover:bg-[#0d224f]/95 hover:border-amber-400/70 text-xs sm:text-sm font-semibold text-white/90 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          {isAr ? 'تجاوز المقدمة' : 'Skip Intro'}
        </button>
      </div>

      {/* Central Identity & Scene 3 Branching Worlds */}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center px-4 sm:px-6">
        {/* Central Emblem + Contemporary Subtle Geometric Halo + Typography */}
        <div
          className={`relative flex flex-col items-center text-center max-w-2xl transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            showIdentity
              ? morphingOut
                ? 'opacity-0 scale-105'
                : 'opacity-100 scale-100'
              : 'opacity-0 scale-90'
          }`}
        >
          {/* Contemporary Algerian-inspired Geometric Halo (minimalist crisp octagram linework) */}
          <div className="relative flex items-center justify-center mb-5">
            <svg
              viewBox="0 0 220 220"
              aria-hidden="true"
              className={`w-44 h-44 sm:w-56 sm:h-56 transition-transform duration-1000 ease-out ${
                showIdentity ? 'scale-100 rotate-0 opacity-85' : 'scale-75 -rotate-12 opacity-0'
              }`}
            >
              <defs>
                <linearGradient id="erth-halo-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fde68a" stopOpacity="0.85" />
                  <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.7" />
                </linearGradient>
              </defs>
              <circle
                cx="110"
                cy="110"
                r="98"
                fill="none"
                stroke="url(#erth-halo-gold)"
                strokeWidth="1"
                strokeDasharray="6 8"
              />
              <rect
                x="44"
                y="44"
                width="132"
                height="132"
                rx="10"
                fill="none"
                stroke="#fbbf24"
                strokeOpacity="0.35"
                strokeWidth="1"
              />
              <rect
                x="44"
                y="44"
                width="132"
                height="132"
                rx="10"
                transform="rotate(45 110 110)"
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.32"
                strokeWidth="1"
              />
            </svg>

            {/* Original Project Logo File */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="erth-portal-halo-pulse w-32 h-32 sm:w-40 sm:h-40 rounded-full bg-[#06132d]/85 border border-amber-400/45 shadow-[0_0_50px_rgba(245,158,11,0.38)] p-3 flex items-center justify-center">
                <img
                  src={ERTH_LOGO_PATH}
                  alt={isAr ? 'شعار نادي إرث' : 'Erth Club Logo'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>

          {/* Brand Title */}
          <h1
            className={`font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-white transition-[opacity,transform] duration-700 delay-100 ${
              showIdentity ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            {isAr ? (
              <>
                نادي <span className="text-amber-400">إرث</span>
                <span className="block text-sm sm:text-base font-mono tracking-[0.28em] text-sky-300/90 mt-1.5 font-medium">
                  ERTH CLUB
                </span>
              </>
            ) : (
              <>
                <span className="text-amber-400">ERTH</span> CLUB
              </>
            )}
          </h1>

          {/* Signature Motto */}
          <p
            className={`mt-4 text-base sm:text-xl font-medium text-sky-50/95 max-w-xl leading-relaxed transition-[opacity,transform] duration-700 delay-200 ${
              showIdentity ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            {isAr
              ? '«شباب يبدع، ثقافة تتجدد، وأثر يستمر»'
              : '“Youth Creates, Culture Renews, Impact Endures”'}
          </p>
        </div>

        {/* Scene 3: Real Club Activity Photography Cards (Desktop radial around identity) */}
        <div
          aria-hidden={!showWorlds}
          className="hidden md:block pointer-events-none"
        >
          {CREATIVE_WORLDS.map((world, idx) => (
            <div
              key={world.id}
              style={{ transitionDelay: `${idx * 65}ms` }}
              className={`absolute ${world.desktopPosClass} w-40 lg:w-44 rounded-xl overflow-hidden bg-[#06132d]/88 border ${world.accent} shadow-[0_14px_34px_rgba(2,8,24,0.65)] transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                showWorlds && !morphingOut
                  ? 'opacity-100 scale-100 translate-y-0'
                  : 'opacity-0 scale-90 translate-y-3'
              }`}
            >
              <div className="h-20 lg:h-24 w-full overflow-hidden bg-[#081b3d]">
                <img
                  src={world.image}
                  alt={isAr ? world.labelAr : world.labelEn}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="px-2.5 py-1.5 text-center">
                <span className="text-xs font-bold text-white whitespace-nowrap">
                  {isAr ? world.labelAr : world.labelEn}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Scene 3: Compact Mobile Grid below Identity */}
        <div
          aria-hidden={!showWorlds}
          className={`md:hidden mt-6 grid grid-cols-3 gap-2 w-full max-w-sm pointer-events-none transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            showWorlds && !morphingOut
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-4'
          }`}
        >
          {CREATIVE_WORLDS.map((world) => (
            <div
              key={world.id}
              className={`rounded-lg overflow-hidden bg-[#06132d]/88 border ${world.accent}`}
            >
              <div className="h-12 w-full overflow-hidden bg-[#081b3d]">
                <img
                  src={world.image}
                  alt={isAr ? world.labelAr : world.labelEn}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="px-1.5 py-1 text-center">
                <span className="block text-[10px] font-semibold text-white truncate">
                  {isAr ? world.labelAr : world.labelEn}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Subtle Bottom Progress Line (Transform-only GPU animation) */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 inset-x-0 h-[2px] bg-white/10 overflow-hidden pointer-events-none"
      >
        <div
          className="erth-intro-progress-bar h-full w-full bg-gradient-to-l from-amber-400 via-sky-400 to-violet-500 origin-left rtl:origin-right"
        />
      </div>
    </div>
  );
};
