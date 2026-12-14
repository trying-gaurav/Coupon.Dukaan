import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

export type ThemeMode = 'dark' | 'light';

interface ThemeContextValue {
  theme: ThemeMode;
  isLight: boolean;
  toggleTheme: () => void;
  setTheme: (next: ThemeMode) => void;
}

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition?: () => void;
}

interface DocumentWithViewTransition {
  startViewTransition?: (updateCallback: () => void) => ViewTransitionLike;
}

const STORAGE_KEY = 'coupondukaan-theme';
const BURN_DURATION_MS = 680;
const BURN_EASING = 'cubic-bezier(0.32, 0.04, 0.24, 1)';
const WAVE_SAMPLES = 48;

const ThemeContext = createContext<ThemeContextValue | null>(null);

function waveVh(xNorm: number): number {
  return (
    Math.sin(xNorm * Math.PI * 5.2 + 0.4) * 1.45 +
    Math.sin(xNorm * Math.PI * 13.0 - 0.9) * 0.75 +
    Math.sin(xNorm * Math.PI * 27.0 + 1.8) * 0.35
  );
}

function buildBurnClipPolygon(basePct: number): string {
  const pts: string[] = ['0% 0%', '100% 0%'];
  for (let i = WAVE_SAMPLES; i >= 0; i--) {
    const xNorm = i / WAVE_SAMPLES;
    const xPct = (xNorm * 100).toFixed(2);
    const yPct = (basePct + waveVh(xNorm)).toFixed(2);
    pts.push(`${xPct}% ${yPct}%`);
  }
  return `polygon(${pts.join(', ')})`;
}

function buildSvgRibbonPath(
  topOffsetSvg: (xNorm: number) => number,
  bottomOffsetSvg: (xNorm: number) => number,
): string {
  const topPts: string[] = [];
  const bottomPts: string[] = [];
  for (let i = 0; i <= WAVE_SAMPLES; i++) {
    const xNorm = i / WAVE_SAMPLES;
    const x = (xNorm * 1000).toFixed(1);
    const seamY = 60 + waveVh(xNorm) * 10;
    const yTop = (seamY + topOffsetSvg(xNorm)).toFixed(1);
    const yBot = (seamY + bottomOffsetSvg(xNorm)).toFixed(1);
    topPts.push(`${i === 0 ? 'M' : 'L'}${x} ${yTop}`);
    bottomPts.unshift(`L${x} ${yBot}`);
  }
  return `${topPts.join(' ')} ${bottomPts.join(' ')} Z`;
}

function buildSvgSeamPath(): string {
  const pts: string[] = [];
  for (let i = 0; i <= WAVE_SAMPLES; i++) {
    const xNorm = i / WAVE_SAMPLES;
    const x = (xNorm * 1000).toFixed(1);
    const seamY = (60 + waveVh(xNorm) * 10).toFixed(1);
    pts.push(`${i === 0 ? 'M' : 'L'}${x} ${seamY}`);
  }
  return pts.join(' ');
}

function applyThemeToDom(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(theme);
  root.style.colorScheme = theme;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'light' ? '#f7f5f0' : '#000000');
  }

  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // ignore storage errors in restricted iframes
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'dark';
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'light' || stored === 'dark') return stored;
    } catch {
      // ignore
    }
    return document.documentElement.classList.contains('light') ? 'light' : 'dark';
  });

  const [burnMode, setBurnMode] = useState<'none' | 'view-transition' | 'fallback'>('none');
  const [fallbackFromTheme, setFallbackFromTheme] = useState<ThemeMode>('dark');
  const activeTransitionRef = useRef<ViewTransitionLike | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  const svgPaths = useMemo(() => {
    const glowPath = buildSvgRibbonPath(
      () => -26,
      () => 11,
    );
    const charPath = buildSvgRibbonPath(
      (x) => -22 - Math.sin(x * Math.PI * 39 + 0.7) * 3.5,
      () => -4,
    );
    const redPath = buildSvgRibbonPath(
      (x) => -15 - Math.sin(x * Math.PI * 31) * 2.2,
      () => -1.5,
    );
    const orangePath = buildSvgRibbonPath(
      () => -10,
      () => 1.5,
    );
    const yellowPath = buildSvgRibbonPath(
      () => -5.5,
      () => 2,
    );
    const seamPath = buildSvgSeamPath();
    return { glowPath, charPath, redPath, orangePath, yellowPath, seamPath };
  }, []);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current) {
        window.clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  const runPaperBurn = useCallback(
    (next: ThemeMode) => {
      if (next === theme) return;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion || typeof document === 'undefined') {
        applyThemeToDom(next);
        setThemeState(next);
        return;
      }

      if (activeTransitionRef.current?.skipTransition) {
        activeTransitionRef.current.skipTransition();
        activeTransitionRef.current = null;
      }
      if (fallbackTimerRef.current) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }

      const doc = document as unknown as DocumentWithViewTransition;

      if (typeof doc.startViewTransition === 'function') {
        const startClip = buildBurnClipPolygon(106);
        const endClip = buildBurnClipPolygon(-8);

        const transition = doc.startViewTransition(() => {
          flushSync(() => {
            applyThemeToDom(next);
            setThemeState(next);
            setBurnMode('view-transition');
          });
        });

        activeTransitionRef.current = transition;

        transition.ready
          .then(() => {
            document.documentElement.animate(
              { clipPath: [startClip, endClip] },
              {
                duration: BURN_DURATION_MS,
                easing: BURN_EASING,
                fill: 'forwards',
                pseudoElement: '::view-transition-old(root)',
              },
            );

            document.documentElement.animate(
              {
                transform: ['translate3d(0, 100vh, 0)', 'translate3d(0, -14vh, 0)'],
              },
              {
                duration: BURN_DURATION_MS,
                easing: BURN_EASING,
                fill: 'forwards',
                pseudoElement: '::view-transition-group(paper-burn-flame)',
              },
            );
          })
          .catch(() => {
            setBurnMode('none');
          });

        transition.finished
          .finally(() => {
            if (activeTransitionRef.current === transition) {
              activeTransitionRef.current = null;
            }
            setBurnMode('none');
          })
          .catch(() => {
            setBurnMode('none');
          });

        return;
      }

      // Lightweight GPU fallback for browsers without View Transitions API
      setFallbackFromTheme(theme);
      applyThemeToDom(next);
      setThemeState(next);
      setBurnMode('fallback');
      fallbackTimerRef.current = window.setTimeout(() => {
        setBurnMode('none');
        fallbackTimerRef.current = null;
      }, BURN_DURATION_MS + 40);
    },
    [theme],
  );

  const setTheme = useCallback(
    (next: ThemeMode) => {
      runPaperBurn(next);
    },
    [runPaperBurn],
  );

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    runPaperBurn(next);
  }, [theme, runPaperBurn]);

  const flameSvg = (
    <svg
      viewBox="0 0 1000 120"
      preserveAspectRatio="none"
      className="h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <path d={svgPaths.glowPath} fill="#ff4500" fillOpacity="0.22" />
      <path d={svgPaths.charPath} fill="#140b07" />
      <path d={svgPaths.redPath} fill="#dc2626" />
      <path d={svgPaths.orangePath} fill="#f97316" />
      <path d={svgPaths.yellowPath} fill="#fde047" />
      <path
        d={svgPaths.seamPath}
        fill="none"
        stroke="#fffbeb"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isLight: theme === 'light',
        toggleTheme,
        setTheme,
      }}
    >
      {children}

      {burnMode === 'view-transition' && (
        <div
          aria-hidden="true"
          className="paper-burn-flame pointer-events-none fixed left-0 top-0 z-[9999] h-[12vh] w-full"
        >
          {flameSvg}
        </div>
      )}

      {burnMode === 'fallback' && (
        <div
          aria-hidden="true"
          className="paper-burn-fallback pointer-events-none fixed inset-x-0 top-0 z-[9999] h-[112vh] w-full"
        >
          <div
            className="h-[106vh] w-full"
            style={{ backgroundColor: fallbackFromTheme === 'light' ? '#f7f5f0' : '#000000' }}
          />
          <div className="-mt-[6vh] h-[12vh] w-full">{flameSvg}</div>
        </div>
      )}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
