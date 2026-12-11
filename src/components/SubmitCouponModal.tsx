import { AlertCircle, Award, Lock, ShieldAlert } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import React, { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { submitCoupon } from '../lib/api';
import { detectSensitiveData } from '../lib/safety';
import {
  BRAND_CONFIG,
  CATEGORIES,
  Coupon,
  CouponCategory,
  CouponPlatform,
  PLATFORMS,
  POPULAR_BRANDS,
} from '../types/coupon';
import { Modal } from './Modal';

interface SubmitCouponModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitted: (coupon: Coupon) => void;
}

const CONFETTI_COLORS = ['#19F0E0', '#F8F81A', '#E8163C', '#FF1FD0', '#FF5A1F'];

export function SubmitCouponModal({
  open,
  onClose,
  onSubmitted,
}: SubmitCouponModalProps) {
  const { user, openAuthModal, refreshUser } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const [code, setCode] = useState('');
  const [brandChoice, setBrandChoice] = useState<string>('Lenskart');
  const [customBrand, setCustomBrand] = useState('');
  const [category, setCategory] = useState<CouponCategory>('Eyewear');
  const [platform, setPlatform] = useState<CouponPlatform>('GPay');
  const [description, setDescription] = useState('');
  const [expiryDate, setExpiryDate] = useState(() => {
    const d = new Date(Date.now() + 7 * 86400 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [minOrder, setMinOrder] = useState('');
  const [terms, setTerms] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdCoupon, setCreatedCoupon] = useState<Coupon | null>(null);

  const effectiveBrand = brandChoice === 'Other' ? customBrand.trim() : brandChoice;

  // Live PII detection across inputs
  const piiWarning = useMemo(() => {
    for (const val of [code, effectiveBrand, description, minOrder, terms]) {
      if (!val) continue;
      const check = detectSensitiveData(val);
      if (!check.safe) return check.reason;
    }
    return null;
  }, [code, effectiveBrand, description, minOrder, terms]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user) {
      openAuthModal();
      return;
    }
    if (piiWarning) {
      setError(piiWarning);
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitCoupon({
        code,
        brand: effectiveBrand,
        category,
        platform,
        description,
        expiryDate: new Date(`${expiryDate}T23:59:59`).toISOString(),
        minOrder,
        terms,
      });
      refreshUser(result.profile);
      setCreatedCoupon(result.coupon);
      onSubmitted(result.coupon);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit coupon.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setCreatedCoupon(null);
    setCode('');
    setDescription('');
    setMinOrder('');
    setTerms('');
    setError('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title="Share a Coupon"
      subtitle="Pass on an unused reward so someone else saves today."
      maxWidthClass="max-w-xl"
    >
      {createdCoupon ? (
        <div className="relative overflow-hidden py-10 text-center">
          {/* Nitrogen Spectrum radial burst halo */}
          {!prefersReducedMotion && (
            <>
              <motion.div
                aria-hidden="true"
                initial={{ scale: 0.3, opacity: 0.85 }}
                animate={{ scale: [0.3, 1.4, 1.85], opacity: [0.85, 0.35, 0] }}
                transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute left-1/2 top-1/3 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full blur-xl"
                style={{
                  background:
                    'conic-gradient(from 0deg, #19F0E0, #F8F81A, #FF5A1F, #FF1FD0, #E8163C, #19F0E0)',
                }}
              />

              {/* Multi-ring liquid confetti burst */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                {Array.from({ length: 28 }).map((_, i) => {
                  const angle = (i / 28) * Math.PI * 2;
                  const radius = 95 + (i % 4) * 42;
                  const x = Math.cos(angle) * radius;
                  const y = Math.sin(angle) * radius - 10;
                  return (
                    <motion.span
                      key={i}
                      initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
                      animate={{
                        x,
                        y,
                        scale: [0.4, 1.25, 0.65],
                        opacity: [1, 1, 0],
                        rotate: (i % 2 === 0 ? 1 : -1) * 180,
                      }}
                      transition={{
                        duration: 1.45,
                        delay: (i % 3) * 0.05,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="absolute left-1/2 top-1/3 h-3 w-3 rounded-full"
                      style={{
                        backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                        boxShadow: `0 0 10px ${CONFETTI_COLORS[i % CONFETTI_COLORS.length]}`,
                      }}
                    />
                  );
                })}
              </div>
            </>
          )}

          {/* Animated Hero Emblem */}
          <motion.div
            initial={prefersReducedMotion ? false : { scale: 0.3, rotate: -18, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 18 }}
            className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-[#19F0E0]/50 bg-gradient-to-br from-[#19F0E0]/25 via-[#FF1FD0]/20 to-[#F8F81A]/20 shadow-[0_0_40px_rgba(25,240,224,0.35)]"
          >
            <Award className="h-10 w-10 text-[#F8F81A]" />
          </motion.div>

          <motion.h3
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.14, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 font-display heading-milk heading-milk-glow text-4xl sm:text-5xl"
          >
            You&apos;re a Hero!
          </motion.h3>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.24, duration: 0.4 }}
            className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[#F4F1EA]/90"
          >
            Your <span className="font-semibold text-[#19F0E0]">{createdCoupon.brand}</span>{' '}
            coupon is now live for the public—another deal saved from expiring!
          </motion.p>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.34, type: 'spring', stiffness: 340, damping: 20 }}
            className="mt-3 text-sm font-bold tabular-nums text-[#F8F81A]"
          >
            +15 Hero Points added to your profile
          </motion.p>

          <motion.button
            type="button"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.42, duration: 0.3 }}
            onClick={resetAndClose}
            className="mt-7 min-h-[44px] rounded-xl bg-gradient-to-r from-[#19F0E0] via-[#F8F81A] to-[#FF1FD0] px-7 py-2.5 text-sm font-bold text-black shadow-lg transition-transform hover:scale-[1.03]"
          >
            Back to deals
          </motion.button>
        </div>
      ) : !user ? (
        <div className="py-6 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF1FD0]/15 text-[#FF1FD0]">
            <Lock className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-[#F4F1EA]">
              Sign in with Google to share
            </h3>
            <p className="mt-1 text-xs text-[#F4F1EA]/70">
              Signing in prevents spam, unlocks leaderboard points, and lets you manage
              coupons you share.
            </p>
          </div>
          <button
            type="button"
            onClick={openAuthModal}
            className="min-h-[48px] rounded-xl bg-white px-6 py-3 text-sm font-semibold text-black transition-transform hover:scale-[1.02]"
          >
            Sign in with Google
          </button>
          <p className="pt-2 text-[11px] leading-relaxed text-[#F4F1EA]/55">
            {BRAND_CONFIG.disclaimer}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* a) Code textarea */}
          <div>
            <label htmlFor="submit-code" className="block text-xs font-medium text-[#F4F1EA]/85">
              Coupon code <span className="text-[#E8163C]">*</span>
            </label>
            <textarea
              id="submit-code"
              required
              rows={2}
              maxLength={64}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Paste your coupon code here"
              className="font-mono-code mt-1.5 w-full rounded-xl border border-white/15 bg-black/60 px-3.5 py-2.5 text-sm text-[#19F0E0] placeholder:font-sans placeholder:text-[#F4F1EA]/40"
            />
          </div>

          {/* b) Brand select + Category + Platform */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="submit-brand"
                className="block text-xs font-medium text-[#F4F1EA]/85"
              >
                Brand <span className="text-[#E8163C]">*</span>
              </label>
              <select
                id="submit-brand"
                value={brandChoice}
                onChange={(e) => setBrandChoice(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-black/70 px-3 text-sm text-[#F4F1EA]"
              >
                {POPULAR_BRANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
                <option value="Other">Other (enter brand name)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="submit-category"
                className="block text-xs font-medium text-[#F4F1EA]/85"
              >
                Category <span className="text-[#E8163C]">*</span>
              </label>
              <select
                id="submit-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CouponCategory)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-black/70 px-3 text-sm text-[#F4F1EA]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {brandChoice === 'Other' && (
            <div>
              <label
                htmlFor="submit-custom-brand"
                className="block text-xs font-medium text-[#F4F1EA]/85"
              >
                Custom brand name <span className="text-[#E8163C]">*</span>
              </label>
              <input
                id="submit-custom-brand"
                type="text"
                required
                maxLength={50}
                value={customBrand}
                onChange={(e) => setCustomBrand(e.target.value)}
                placeholder="e.g. Cult.fit, Urban Company"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-black/60 px-3.5 text-sm text-[#F4F1EA]"
              />
            </div>
          )}

          {/* c) Offer description */}
          <div>
            <label
              htmlFor="submit-description"
              className="block text-xs font-medium text-[#F4F1EA]/85"
            >
              Offer description <span className="text-[#E8163C]">*</span>
            </label>
            <input
              id="submit-description"
              type="text"
              required
              maxLength={160}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Flat 20% off on frames above ₹1,500"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-black/60 px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#F4F1EA]/40"
            />
          </div>

          {/* d) Platform, Expiry date, Min order */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="submit-platform"
                className="block text-xs font-medium text-[#F4F1EA]/85"
              >
                Source app
              </label>
              <select
                id="submit-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value as CouponPlatform)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-black/70 px-3 text-sm text-[#F4F1EA]"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="submit-expiry"
                className="block text-xs font-medium text-[#F4F1EA]/85"
              >
                Expiry date <span className="text-[#E8163C]">*</span>
              </label>
              <input
                id="submit-expiry"
                type="date"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-black/70 px-3 text-sm text-[#F4F1EA]"
              />
            </div>

            <div>
              <label
                htmlFor="submit-minorder"
                className="block text-xs font-medium text-[#F4F1EA]/85"
              >
                Min order (optional)
              </label>
              <input
                id="submit-minorder"
                type="text"
                maxLength={40}
                value={minOrder}
                onChange={(e) => setMinOrder(e.target.value)}
                placeholder="e.g. ₹499"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-black/60 px-3 text-sm text-[#F4F1EA] placeholder:text-[#F4F1EA]/40"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="submit-terms"
              className="block text-xs font-medium text-[#F4F1EA]/85"
            >
              Terms or notes (optional)
            </label>
            <input
              id="submit-terms"
              type="text"
              maxLength={240}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              placeholder="e.g. Valid on prepaid orders only"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-black/60 px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#F4F1EA]/40"
            />
          </div>

          {piiWarning && (
            <div className="flex items-start gap-2 rounded-xl border border-[#E8163C]/50 bg-[#E8163C]/15 p-3 text-xs text-[#F4F1EA]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E8163C]" />
              <span>{piiWarning}</span>
            </div>
          )}

          {error && !piiWarning && (
            <div className="flex items-start gap-2 rounded-xl border border-[#E8163C]/50 bg-[#E8163C]/15 p-3 text-xs text-[#F4F1EA]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E8163C]" />
              <span>{error}</span>
            </div>
          )}

          <p className="text-[11px] leading-relaxed text-[#F4F1EA]/55">
            {BRAND_CONFIG.disclaimer}
          </p>

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={resetAndClose}
              className="min-h-[44px] rounded-xl border border-white/15 px-4 py-2 text-sm text-[#F4F1EA]/80 hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || Boolean(piiWarning)}
              className="min-h-[44px] rounded-xl bg-gradient-to-r from-[#19F0E0] to-[#FF1FD0] px-6 py-2 text-sm font-bold text-black transition-opacity hover:opacity-95 disabled:opacity-50"
            >
              {submitting ? 'Sharing…' : 'Drop coupon'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
