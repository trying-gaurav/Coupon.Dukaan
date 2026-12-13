import { Check, Copy, Eye, Flag, ThumbsDown, ThumbsUp } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { useRouter } from '../context/RouterContext';
import { voteCoupon } from '../lib/api';
import { formatCountdown, getBrandAccent, getWorkedPercentage } from '../lib/safety';
import { Coupon } from '../types/coupon';
import { BrandLogo } from './BrandLogo';

interface CouponCardProps {
  coupon: Coupon;
  onCouponUpdated?: (updated: Coupon) => void;
  onReport?: (coupon: Coupon) => void;
  compact?: boolean;
}

export function CouponCard({
  coupon,
  onCouponUpdated,
  onReport,
  compact = false,
}: CouponCardProps) {
  const { navigate } = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [voting, setVoting] = useState(false);

  const accent = getBrandAccent(coupon.brand);
  const countdown = formatCountdown(coupon.expiryDate);
  const workedPct = getWorkedPercentage(coupon.workedCount, coupon.failedCount);
  const totalVotes = coupon.workedCount + coupon.failedCount;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.createElement('input');
      input.value = coupon.code;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleVote = async (value: 1 | -1) => {
    if (voting) return;
    setVoting(true);
    try {
      const updated = await voteCoupon(coupon.id, value);
      onCouponUpdated?.(updated);
    } catch {
      // ignore transient error
    } finally {
      setVoting(false);
    }
  };

  return (
    <motion.article
      whileHover={prefersReducedMotion ? undefined : { y: -4, scale: 1.016 }}
      transition={{ type: 'spring', stiffness: 360, damping: 26 }}
      className={`liquid-glass group relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 ${
        compact ? 'w-full' : 'w-[292px] shrink-0 snap-start sm:w-[320px]'
      }`}
    >
      {/* Subtle top-edge spectrum hover glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `linear-gradient(90deg, transparent, ${accent.hex}, transparent)`,
        }}
      />

      {/* Top section: Small Brand Logo + Brand name + unboxed metadata */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <motion.div
              whileHover={prefersReducedMotion ? undefined : { rotate: -4, scale: 1.06 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            >
              <BrandLogo brand={coupon.brand} size="md" />
            </motion.div>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => navigate(`/coupon/${coupon.id}`)}
                className="truncate text-left text-base font-semibold text-slate-900 transition-colors hover:text-pink-700 dark:text-[#F4F1EA] dark:hover:text-[#F2C4CE]"
              >
                {coupon.brand}
              </button>
              <p className="truncate text-xs text-slate-500 dark:text-[#F4F1EA]/60">
                <span>{coupon.category}</span>
                <span aria-hidden="true" className="mx-1.5">
                  ·
                </span>
                <span>{coupon.platform}</span>
              </p>
            </div>
          </div>

          {onReport && (
            <button
              type="button"
              onClick={() => onReport(coupon)}
              aria-label={`Report ${coupon.brand} coupon`}
              title="Report issue"
              className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:text-[#F4F1EA]/45 dark:hover:bg-white/10 dark:hover:text-[#E8163C]"
            >
              <Flag className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Offer description */}
        <h3 className="mt-3.5 line-clamp-2 min-h-[2.75rem] text-sm font-medium leading-snug text-slate-800 dark:text-[#F4F1EA]/95">
          <button
            type="button"
            onClick={() => navigate(`/coupon/${coupon.id}`)}
            className="text-left hover:underline"
          >
            {coupon.description}
          </button>
        </h3>

        {/* Clean unboxed metrics: Expiry countdown · Worked % */}
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs tabular-nums">
          <span
            className={
              countdown.urgent
                ? 'font-medium text-orange-700 dark:text-[#FF5A1F]'
                : 'text-slate-600 dark:text-[#F4F1EA]/70'
            }
          >
            {countdown.label}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-[#F4F1EA]/30">
            ·
          </span>
          <span
            className={
              workedPct >= 80
                ? 'font-medium text-teal-700 dark:text-[#19F0E0]'
                : workedPct >= 50
                  ? 'font-medium text-amber-700 dark:text-[#F8F81A]'
                  : 'font-medium text-rose-700 dark:text-[#E8163C]'
            }
          >
            {workedPct}% worked ({totalVotes})
          </span>
          {coupon.minOrder && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-[#F4F1EA]/30">
                ·
              </span>
              <span className="truncate text-slate-500 dark:text-[#F4F1EA]/60">
                Min {coupon.minOrder}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Bottom section: Animated Reveal -> Copy + Vote */}
      <div className="mt-4 border-t border-slate-900/10 pt-3 dark:border-white/10">
        <AnimatePresence mode="wait" initial={false}>
          {!revealed ? (
            <motion.div
              key="masked"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="flex items-center justify-between gap-3"
            >
              <span
                aria-hidden="true"
                className="font-mono-code select-none text-xs tracking-widest text-slate-400 blur-[5px] dark:text-[#F4F1EA]/45"
              >
                {coupon.code}
              </span>
              <motion.button
                type="button"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                onClick={() => setRevealed(true)}
                className="flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-900/15 bg-slate-900/5 px-4 py-2 text-xs font-semibold text-slate-900 transition-colors hover:border-teal-700/60 hover:bg-teal-700/10 hover:text-teal-900 whitespace-nowrap dark:border-white/20 dark:bg-white/10 dark:text-[#F4F1EA] dark:hover:border-[#19F0E0]/60 dark:hover:bg-[#19F0E0]/15 dark:hover:text-white"
              >
                <Eye className="h-3.5 w-3.5" />
                Reveal code
              </motion.button>
            </motion.div>
          ) : (
            <motion.div
              key="revealed"
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-3"
            >
              <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-700/25 bg-teal-50/80 px-3 py-2 dark:border-[#19F0E0]/25 dark:bg-black/55">
                <code className="font-mono-code truncate text-sm font-semibold text-teal-800 dark:text-[#19F0E0]">
                  {coupon.code}
                </code>
                <motion.button
                  type="button"
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
                  onClick={handleCopy}
                  aria-label="Copy coupon code"
                  className="flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg bg-slate-900/10 px-3 py-1.5 text-xs font-semibold text-slate-900 transition-colors hover:bg-teal-700 hover:text-white whitespace-nowrap dark:bg-white/12 dark:text-[#F4F1EA] dark:hover:bg-[#19F0E0] dark:hover:text-black"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </motion.button>
              </div>

              {/* Post-reveal trust voting */}
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-600 dark:text-[#F4F1EA]/65">Did it work?</span>
                <div className="flex items-center gap-1.5">
                  <motion.button
                    type="button"
                    disabled={voting}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
                    onClick={() => handleVote(1)}
                    className={`flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      coupon.userVote === 1
                        ? 'border-teal-700/70 bg-teal-600/15 text-teal-800 dark:border-[#19F0E0]/70 dark:bg-[#19F0E0]/20 dark:text-[#19F0E0]'
                        : 'border-slate-900/10 bg-slate-900/5 text-slate-700 hover:border-teal-700/50 dark:border-white/10 dark:bg-white/5 dark:text-[#F4F1EA]/80 dark:hover:border-[#19F0E0]/50'
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    It worked
                  </motion.button>
                  <motion.button
                    type="button"
                    disabled={voting}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
                    onClick={() => handleVote(-1)}
                    className={`flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      coupon.userVote === -1
                        ? 'border-rose-700/70 bg-rose-600/15 text-rose-800 dark:border-[#E8163C]/70 dark:bg-[#E8163C]/20 dark:text-[#E8163C]'
                        : 'border-slate-900/10 bg-slate-900/5 text-slate-700 hover:border-rose-700/50 dark:border-white/10 dark:bg-white/5 dark:text-[#F4F1EA]/80 dark:hover:border-[#E8163C]/50'
                    }`}
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                    Didn&apos;t
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.article>
  );
}
