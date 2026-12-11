import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

const POUR_SESSION_KEY = 'cd_pour_played';

interface PourIntroProps {
  replayKey?: number;
  onComplete: () => void;
}

/**
 * First-load & replayable "Pour" animation:
 * A glossy Nitrogen Spectrum liquid stream pours from the top of the screen,
 * swells across the hero canvas, and settles into the ambient background (< 2.5s).
 * Plays once per session (or whenever replayed), skippable, with reduced-motion fade.
 */
export function PourIntro({ replayKey = 0, onComplete }: PourIntroProps) {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem(POUR_SESSION_KEY) !== '1';
  });

  useEffect(() => {
    if (replayKey > 0) {
      setVisible(true);
    }
  }, [replayKey]);

  useEffect(() => {
    if (!visible) {
      onComplete();
      return;
    }

    const duration = prefersReducedMotion ? 550 : 2300;
    const timer = window.setTimeout(() => {
      sessionStorage.setItem(POUR_SESSION_KEY, '1');
      setVisible(false);
      onComplete();
    }, duration);

    return () => window.clearTimeout(timer);
  }, [visible, prefersReducedMotion, onComplete]);

  const handleSkip = () => {
    sessionStorage.setItem(POUR_SESSION_KEY, '1');
    setVisible(false);
    onComplete();
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-label="Loading Coupon.Dukaan experience"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-black"
        >
          {prefersReducedMotion ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="text-center"
            >
              <span className="font-display heading-milk text-4xl sm:text-5xl">
                Coupon.Dukaan
              </span>
            </motion.div>
          ) : (
            <>
              {/* Liquid stream pouring from the top */}
              <motion.div
                initial={{ scaleY: 0, opacity: 0.9 }}
                animate={{ scaleY: [0, 1.05, 0.95], opacity: [0.95, 1, 0] }}
                transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: 'top center' }}
                className="absolute top-0 h-[62vh] w-20 rounded-b-full blur-[1px] sm:w-28"
              >
                <div
                  className="h-full w-full rounded-b-full"
                  style={{
                    background:
                      'linear-gradient(180deg, #19F0E0 0%, #F8F81A 32%, #FF5A1F 58%, #FF1FD0 80%, #E8163C 100%)',
                    boxShadow:
                      '0 0 60px rgba(25, 240, 224, 0.55), 0 0 90px rgba(255, 31, 208, 0.4)',
                  }}
                />
              </motion.div>

              {/* Expanding spectrum pool settling across hero */}
              <motion.div
                initial={{ scale: 0.15, opacity: 0 }}
                animate={{ scale: [0.15, 1.35, 1.8], opacity: [0, 0.85, 0.25] }}
                transition={{ delay: 0.55, duration: 1.65, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute h-[55vh] w-[90vw] rounded-full blur-[64px]"
                style={{
                  background:
                    'linear-gradient(90deg, #19F0E0 0%, #F8F81A 28%, #FF5A1F 52%, #E8163C 74%, #FF1FD0 100%)',
                }}
              />

              {/* Settling wordmark */}
              <motion.div
                initial={{ opacity: 0, y: 14, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.7, duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 text-center"
              >
                <p className="font-display heading-milk heading-milk-glow text-5xl sm:text-6xl">
                  Coupon.Dukaan
                </p>
                <p className="mt-2 text-sm text-[#F4F1EA]/75">Pouring fresh community deals…</p>
              </motion.div>
            </>
          )}

          <button
            type="button"
            onClick={handleSkip}
            className="liquid-glass relative z-20 mt-10 min-h-[44px] rounded-full px-5 py-2 text-xs font-medium text-[#F4F1EA]/90 transition-transform hover:scale-105"
          >
            Skip intro
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
