import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useRef, useState } from 'react';
import { useTheme } from '../context/ThemeContext';

/**
 * Interactive Hanging Edison Filament Bulb suspended below the top-right header bar.
 * Clicking or pulling tugs the cord, triggers a damped pendulum swing,
 * and radiates a smooth light-wave transition between Dark Mode and Light Mode.
 */
export function ThemeBulb() {
  const { isLight, toggleTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const bulbCenterRef = useRef<HTMLDivElement | null>(null);
  const [pullCycle, setPullCycle] = useState(0);
  const [hovered, setHovered] = useState(false);

  const handleToggle = () => {
    setPullCycle((c) => c + 1);

    let origin: { x: number; y: number } | undefined;
    if (bulbCenterRef.current) {
      const rect = bulbCenterRef.current.getBoundingClientRect();
      origin = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }

    toggleTheme(origin);
  };

  return (
    <div className="pointer-events-none absolute right-3 top-full z-30 flex flex-col items-center sm:right-7">
      {/* Warm sunlight burst aura when Light Mode is ON */}
      <AnimatePresence>
        {isLight && (
          <motion.div
            key="bulb-aura"
            aria-hidden="true"
            initial={prefersReducedMotion ? { opacity: 0.55 } : { opacity: 0, scale: 0.55 }}
            animate={{ opacity: 0.72, scale: 1 }}
            exit={{ opacity: 0, scale: 0.65 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute top-4 h-28 w-28 rounded-full bg-amber-300/45 blur-2xl"
          />
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={handleToggle}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        aria-label={isLight ? 'Turn bulb off (Switch to dark mode)' : 'Turn bulb on (Switch to light mode)'}
        aria-pressed={isLight}
        title={isLight ? 'Click bulb for Dark Mode' : 'Click bulb for Light Mode'}
        className="pointer-events-auto group relative flex min-w-[44px] flex-col items-center focus-visible:rounded-xl"
        style={{ transformOrigin: 'top center' }}
        animate={
          prefersReducedMotion
            ? undefined
            : pullCycle > 0
              ? {
                  y: [0, 9, -2, 0],
                  rotate: [0, -10, 7, -3.5, 1.5, 0],
                }
              : hovered
                ? { rotate: [0, -4, 3, -1.5, 0] }
                : { rotate: 0, y: 0 }
        }
        transition={
          pullCycle > 0
            ? { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
            : { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
        }
        key={pullCycle}
        whileTap={prefersReducedMotion ? undefined : { y: 6 }}
      >
        {/* Ceiling canopy plate mounted under header */}
        <span
          aria-hidden="true"
          className="block h-1.5 w-5 rounded-b-full border-x border-b border-slate-400/70 bg-slate-300 shadow-sm transition-colors duration-300 dark:border-white/20 dark:bg-zinc-700"
        />

        {/* Flexible braided hanging cord */}
        <span
          aria-hidden="true"
          className="block h-5 w-[2px] bg-gradient-to-b from-slate-500 to-slate-700 transition-all duration-200 group-hover:h-6 dark:from-zinc-500 dark:to-zinc-300 sm:h-7 sm:group-hover:h-8"
        />

        {/* Bulb socket + Edison glass envelope */}
        <div
          ref={bulbCenterRef}
          className="relative flex flex-col items-center transition-transform duration-200 group-hover:scale-105"
        >
          {/* Glow ring pulse on switch */}
          {isLight && !prefersReducedMotion && (
            <motion.span
              aria-hidden="true"
              initial={{ opacity: 0.85, scale: 0.6 }}
              animate={{ opacity: 0, scale: 1.9 }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              className="pointer-events-none absolute top-2 h-8 w-8 rounded-full bg-amber-300/70 blur-sm"
            />
          )}

          <svg
            width="32"
            height="42"
            viewBox="0 0 32 42"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
          >
            <defs>
              <radialGradient id="bulb-lit-fill" cx="50%" cy="48%" r="54%">
                <stop offset="0%" stopColor="#FFFDF2" />
                <stop offset="45%" stopColor="#FDE047" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.82" />
              </radialGradient>
              <radialGradient id="bulb-off-fill" cx="42%" cy="38%" r="60%">
                <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.32" />
                <stop offset="70%" stopColor="#334155" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#0F172A" stopOpacity="0.48" />
              </radialGradient>
            </defs>

            {/* Brass / Graphite Lamp Holder Cap */}
            <rect
              x="11"
              y="0.5"
              width="10"
              height="6"
              rx="1.8"
              fill={isLight ? '#B45309' : '#3F3F46'}
              stroke={isLight ? '#92400E' : '#71717A'}
              strokeWidth="1"
            />
            <line
              x1="12"
              y1="2.8"
              x2="20"
              y2="2.8"
              stroke={isLight ? '#FDE68A' : '#A1A1AA'}
              strokeOpacity="0.55"
              strokeWidth="0.9"
            />
            <line
              x1="12"
              y1="4.8"
              x2="20"
              y2="4.8"
              stroke={isLight ? '#FDE68A' : '#A1A1AA'}
              strokeOpacity="0.45"
              strokeWidth="0.9"
            />

            {/* Glass Bulb Silhouette */}
            <path
              d="M11 6.5H21V9.5C21 11.4 25.5 14.3 25.5 20.6C25.5 26.2 21.25 30.5 16 30.5C10.75 30.5 6.5 26.2 6.5 20.6C6.5 14.3 11 11.4 11 9.5V6.5Z"
              fill={isLight ? 'url(#bulb-lit-fill)' : 'url(#bulb-off-fill)'}
              stroke={isLight ? '#F59E0B' : 'rgba(244,241,234,0.55)'}
              strokeWidth="1.25"
            />

            {/* Filament Support Stems & Coiled Tungsten Filament */}
            <path
              d="M13.5 9.5V16.5L14.8 18.2L16 16.5L17.2 18.2L18.5 16.5V9.5"
              stroke={isLight ? '#FFFFFF' : '#19F0E0'}
              strokeOpacity={isLight ? 0.98 : 0.72}
              strokeWidth={isLight ? 1.5 : 1.15}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Glass Specular Highlight */}
            <path
              d="M10.2 15.8C9.2 17.6 9.1 20.3 10.1 22.8"
              stroke="#FFFFFF"
              strokeOpacity={isLight ? 0.8 : 0.45}
              strokeWidth="1.25"
              strokeLinecap="round"
            />

            {/* Subtle Pull-Chain Tip underneath */}
            <line
              x1="16"
              y1="30.8"
              x2="16"
              y2="37.2"
              stroke={isLight ? '#B45309' : 'rgba(244,241,234,0.45)'}
              strokeWidth="1.1"
              strokeDasharray="1.4 1.4"
            />
            <circle
              cx="16"
              cy="39.2"
              r="2"
              fill={isLight ? '#F59E0B' : '#19F0E0'}
              fillOpacity={isLight ? 0.95 : 0.85}
            />
          </svg>
        </div>

        {/* Quiet hover caption so users immediately notice it's interactive */}
        <span
          className={`mt-0.5 rounded-full px-2 py-0.5 text-[9px] font-medium whitespace-nowrap transition-all duration-200 ${
            hovered ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-1'
          } ${
            isLight
              ? 'border border-amber-500/35 bg-white/90 text-amber-900 shadow-sm'
              : 'border border-white/15 bg-black/80 text-[#F4F1EA]/90 shadow-md'
          }`}
        >
          {isLight ? 'Dark' : 'Light'}
        </span>
      </motion.button>
    </div>
  );
}
