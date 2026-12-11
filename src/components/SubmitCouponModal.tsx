import {
  AlertCircle,
  Award,
  Camera,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Loader2,
  Lock,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import React, { useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { extractCouponFromScreenshot, submitCoupon } from '../lib/api';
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

const BRAND_CATEGORY_MAP: Record<string, CouponCategory> = {
  Lenskart: 'Eyewear',
  Zomato: 'Food',
  Swiggy: 'Food',
  'Domino’s': 'Food',
  Myntra: 'Fashion',
  Ajio: 'Fashion',
  Nykaa: 'Fashion',
  Puma: 'Fashion',
  Decathlon: 'Fashion',
  Mamaearth: 'Fashion',
  Zepto: 'Groceries',
  Blinkit: 'Groceries',
  BigBasket: 'Groceries',
  MakeMyTrip: 'Travel',
  Ixigo: 'Travel',
  Uber: 'Travel',
  Klook: 'Travel',
  Airtel: 'Recharge',
  Jio: 'Recharge',
  boAt: 'Electronics',
  Croma: 'Electronics',
  BookMyShow: 'Other',
  'Amazon Pay': 'Other',
  Flipkart: 'Other',
};

const QUICK_OFFERS = [
  'Flat ₹100 off',
  'Flat ₹200 off',
  '20% off',
  'Buy 1 Get 1',
  'Free delivery',
];

const EXPIRY_PRESETS = [
  { label: '3 days', days: 3 },
  { label: '7 days', days: 7 },
  { label: '15 days', days: 15 },
  { label: '30 days', days: 30 },
];

function dateDaysFromNow(days: number): string {
  return new Date(Date.now() + days * 86400 * 1000).toISOString().slice(0, 10);
}

const IGNORED_CODE_WORDS = new Set([
  'CODE',
  'COUPON',
  'OFFER',
  'VALID',
  'GPAY',
  'PAYTM',
  'PHONEPE',
  'FREE',
  'FLAT',
  'ONLY',
  'ORDER',
  'ABOVE',
  'INDIA',
  'TILL',
]);

async function compressScreenshotToJpeg(file: File): Promise<{ base64: string; mimeType: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Unsupported image file.'));
    image.src = dataUrl;
  });

  const maxDim = 1200;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const compressedUrl = canvas.toDataURL('image/jpeg', 0.85);
  return {
    base64: compressedUrl.split(',')[1] || '',
    mimeType: 'image/jpeg',
  };
}

export function SubmitCouponModal({
  open,
  onClose,
  onSubmitted,
}: SubmitCouponModalProps) {
  const { user, openAuthModal, refreshUser } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [smartText, setSmartText] = useState('');
  const [autoFillHint, setAutoFillHint] = useState('');
  const [scanningImage, setScanningImage] = useState(false);
  const [code, setCode] = useState('');
  const [brandChoice, setBrandChoice] = useState<string>('Lenskart');
  const [customBrand, setCustomBrand] = useState('');
  const [category, setCategory] = useState<CouponCategory>('Eyewear');
  const [platform, setPlatform] = useState<CouponPlatform>('GPay');
  const [description, setDescription] = useState('');
  const [expiryDays, setExpiryDays] = useState<number | null>(7);
  const [expiryDate, setExpiryDate] = useState(() => dateDaysFromNow(7));
  const [minOrder, setMinOrder] = useState('');
  const [terms, setTerms] = useState('');
  const [showMore, setShowMore] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdCoupon, setCreatedCoupon] = useState<Coupon | null>(null);

  const effectiveBrand = brandChoice === 'Other' ? customBrand.trim() : brandChoice;

  const handleBrandChange = (value: string) => {
    setBrandChoice(value);
    if (value !== 'Other' && BRAND_CATEGORY_MAP[value]) {
      setCategory(BRAND_CATEGORY_MAP[value]);
    }
  };

  const applyDetectedBrand = (rawBrand: string, fallbackCategory?: CouponCategory) => {
    const cleaned = rawBrand.trim();
    if (!cleaned) return;
    const matched = POPULAR_BRANDS.find(
      (b) => b.replace('’', "'").toLowerCase() === cleaned.replace('’', "'").toLowerCase(),
    );
    if (matched) {
      setBrandChoice(matched);
      setCustomBrand('');
      setCategory(BRAND_CATEGORY_MAP[matched] || fallbackCategory || 'Other');
    } else {
      setBrandChoice('Other');
      setCustomBrand(cleaned);
      if (fallbackCategory) setCategory(fallbackCategory);
    }
  };

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setAutoFillHint('');
    setScanningImage(true);
    try {
      const { base64, mimeType } = await compressScreenshotToJpeg(file);
      const extracted = await extractCouponFromScreenshot(base64, mimeType);

      if (extracted.code) setCode(extracted.code);
      if (extracted.brand) applyDetectedBrand(extracted.brand, extracted.category);
      else if (extracted.category) setCategory(extracted.category);
      if (extracted.platform) setPlatform(extracted.platform);
      if (extracted.description) setDescription(extracted.description);
      if (extracted.expiryDate) {
        setExpiryDays(null);
        setExpiryDate(extracted.expiryDate);
      }
      if (extracted.minOrder) setMinOrder(extracted.minOrder);
      if (extracted.terms) setTerms(extracted.terms);

      setAutoFillHint('Scanned from screenshot! Review details and tap Drop coupon.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to scan screenshot.');
    } finally {
      setScanningImage(false);
    }
  };

  const applySmartParse = (raw: string) => {
    const text = raw.trim();
    if (!text) return;

    const explicitCodeMatch = text.match(
      /(?:code|coupon|voucher)\s*[:\-is]*\s*([A-Z0-9-]{4,24})/i,
    );
    const tokenMatches = text.match(/\b[A-Z0-9-]{5,24}\b/g) || [];
    const bestToken =
      explicitCodeMatch?.[1] ||
      tokenMatches.find((t) => /\d/.test(t) && !IGNORED_CODE_WORDS.has(t.toUpperCase())) ||
      tokenMatches.find((t) => !IGNORED_CODE_WORDS.has(t.toUpperCase()));

    if (bestToken) {
      setCode(bestToken.toUpperCase());
    } else if (!text.includes(' ') && text.length <= 64) {
      setCode(text);
    }

    const lower = text.toLowerCase();
    const matchedBrand = POPULAR_BRANDS.find(
      (b) => lower.includes(b.replace('’', "'").toLowerCase()) || lower.includes(b.toLowerCase()),
    );
    if (matchedBrand) {
      handleBrandChange(matchedBrand);
    }

    if (lower.includes('gpay') || lower.includes('google pay')) setPlatform('GPay');
    else if (lower.includes('phonepe')) setPlatform('PhonePe');
    else if (lower.includes('paytm')) setPlatform('Paytm');

    const minMatch = text.match(
      /(?:min(?:imum)?\s*(?:order|spend|cart)?|above|orders?\s*over)\s*(?:of\s*)?(?:₹|rs\.?|inr)?\s*(\d[\d,]*)/i,
    );
    if (minMatch?.[1]) {
      setMinOrder(`₹${minMatch[1]}`);
    }

    const cleanSummary = text
      .replace(/(?:use\s*)?(?:code|coupon|voucher)\s*[:\-is]*\s*[A-Z0-9-]{4,24}/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160);
    if (cleanSummary && cleanSummary.length >= 6) {
      setDescription(cleanSummary);
    }

    setAutoFillHint('Auto-filled from your message — review and tap Drop coupon!');
  };

  const handlePasteClipboard = async (mode: 'smart' | 'code') => {
    setAutoFillHint('');
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip.trim()) {
        setAutoFillHint('Clipboard is empty.');
        return;
      }
      if (mode === 'smart' || clip.trim().includes(' ')) {
        setSmartText(clip);
        applySmartParse(clip);
      } else {
        setCode(clip.trim().slice(0, 64));
      }
    } catch {
      setAutoFillHint('Clipboard access blocked — paste directly in the box below.');
    }
  };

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
    setSmartText('');
    setAutoFillHint('');
    setScanningImage(false);
    setCode('');
    setCustomBrand('');
    setDescription('');
    setMinOrder('');
    setTerms('');
    setShowMore(false);
    setError('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title="Share a Coupon"
      subtitle="Upload a screenshot, paste text, or fill 3 quick fields."
      maxWidthClass="max-w-xl"
    >
      {createdCoupon ? (
        <div className="relative overflow-hidden py-10 text-center">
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
        <div className="space-y-4 py-6 text-center">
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
          {/* Upload Screenshot + Smart Paste Auto-Fill */}
          <div className="rounded-xl border border-[#19F0E0]/25 bg-[#19F0E0]/5 p-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleScreenshotUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={scanningImage}
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#19F0E0] via-[#F8F81A] to-[#FF1FD0] px-4 py-2.5 text-xs font-bold text-black shadow-md transition-transform active:scale-[0.99] disabled:opacity-70"
            >
              {scanningImage ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Reading screenshot…
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4" />
                  Upload coupon screenshot to auto-fill
                </>
              )}
            </button>

            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-medium text-[#19F0E0]">
                <Sparkles className="h-3.5 w-3.5" />
                Or paste reward text
              </span>
              <button
                type="button"
                onClick={() => handlePasteClipboard('smart')}
                className="flex items-center gap-1 rounded-lg bg-[#19F0E0]/15 px-2.5 py-1 text-xs font-medium text-[#19F0E0] hover:bg-[#19F0E0]/25"
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
                Paste offer
              </button>
            </div>
            <input
              type="text"
              value={smartText}
              onChange={(e) => {
                setSmartText(e.target.value);
                if (e.target.value.length > 10) applySmartParse(e.target.value);
              }}
              placeholder="Paste full GPay / PhonePe / SMS reward text…"
              className="mt-2 min-h-[38px] w-full rounded-lg border border-white/10 bg-black/50 px-3 text-xs text-[#F4F1EA] placeholder:text-[#F4F1EA]/40"
            />
            {autoFillHint && (
              <p className="mt-1.5 text-[11px] text-[#F8F81A]">{autoFillHint}</p>
            )}
          </div>

          {/* 1. Coupon Code + 1-tap Paste */}
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="submit-code" className="block text-xs font-medium text-[#F4F1EA]/85">
                1. Coupon code <span className="text-[#E8163C]">*</span>
              </label>
              <button
                type="button"
                onClick={() => handlePasteClipboard('code')}
                className="text-[11px] font-medium text-[#19F0E0] hover:underline"
              >
                Paste code
              </button>
            </div>
            <input
              id="submit-code"
              type="text"
              required
              maxLength={64}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. THBV40H3HNSTQ"
              className="font-mono-code mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-black/60 px-3.5 py-2.5 text-sm text-[#19F0E0] placeholder:font-sans placeholder:text-[#F4F1EA]/40"
            />
          </div>

          {/* 2. Brand (auto-picks Category) */}
          <div>
            <label htmlFor="submit-brand" className="block text-xs font-medium text-[#F4F1EA]/85">
              2. Brand <span className="text-[#E8163C]">*</span>
            </label>
            <select
              id="submit-brand"
              value={brandChoice}
              onChange={(e) => handleBrandChange(e.target.value)}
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
                placeholder="e.g. BellaVita, Cult.fit"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-black/60 px-3.5 text-sm text-[#F4F1EA]"
              />
            </div>
          )}

          {/* 3. Offer description + Quick chips */}
          <div>
            <label
              htmlFor="submit-description"
              className="block text-xs font-medium text-[#F4F1EA]/85"
            >
              3. Offer <span className="text-[#E8163C]">*</span>
            </label>
            <input
              id="submit-description"
              type="text"
              required
              maxLength={160}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tap a quick option below or type offer…"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-black/60 px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#F4F1EA]/40"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_OFFERS.map((offer) => (
                <button
                  key={offer}
                  type="button"
                  onClick={() => setDescription(offer)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors ${
                    description === offer
                      ? 'border-[#19F0E0] bg-[#19F0E0]/15 text-[#19F0E0]'
                      : 'border-white/15 bg-white/5 text-[#F4F1EA]/75 hover:bg-white/10'
                  }`}
                >
                  {offer}
                </button>
              ))}
            </div>
          </div>

          {/* Collapsible Optional Details */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02]">
            <button
              type="button"
              onClick={() => setShowMore((prev) => !prev)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs text-[#F4F1EA]/80 hover:text-[#F4F1EA]"
            >
              <span>
                More details (optional) ·{' '}
                <span className="text-[#F4F1EA]/50">
                  {category} · {platform} · {expiryDays ? `${expiryDays}d` : expiryDate}
                </span>
              </span>
              {showMore ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {showMore && (
              <div className="space-y-3 border-t border-white/10 p-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="submit-category"
                      className="block text-xs font-medium text-[#F4F1EA]/85"
                    >
                      Category
                    </label>
                    <select
                      id="submit-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as CouponCategory)}
                      className="mt-1.5 min-h-[42px] w-full rounded-xl border border-white/15 bg-black/70 px-3 text-sm text-[#F4F1EA]"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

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
                      className="mt-1.5 min-h-[42px] w-full rounded-xl border border-white/15 bg-black/70 px-3 text-sm text-[#F4F1EA]"
                    >
                      {PLATFORMS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#F4F1EA]/85">Expiry</span>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {EXPIRY_PRESETS.map((preset) => (
                      <button
                        key={preset.days}
                        type="button"
                        onClick={() => {
                          setExpiryDays(preset.days);
                          setExpiryDate(dateDaysFromNow(preset.days));
                        }}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                          expiryDays === preset.days
                            ? 'border-[#19F0E0] bg-[#19F0E0]/15 text-[#19F0E0]'
                            : 'border-white/15 bg-white/5 text-[#F4F1EA]/75 hover:bg-white/10'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                    <input
                      id="submit-expiry"
                      type="date"
                      min={new Date().toISOString().slice(0, 10)}
                      value={expiryDate}
                      onChange={(e) => {
                        setExpiryDays(null);
                        setExpiryDate(e.target.value);
                      }}
                      className="min-h-[34px] rounded-lg border border-white/15 bg-black/70 px-2.5 text-xs text-[#F4F1EA]"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="submit-minorder"
                      className="block text-xs font-medium text-[#F4F1EA]/85"
                    >
                      Min order
                    </label>
                    <input
                      id="submit-minorder"
                      type="text"
                      maxLength={40}
                      value={minOrder}
                      onChange={(e) => setMinOrder(e.target.value)}
                      placeholder="e.g. ₹499"
                      className="mt-1.5 min-h-[42px] w-full rounded-xl border border-white/15 bg-black/60 px-3 text-sm text-[#F4F1EA] placeholder:text-[#F4F1EA]/40"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="submit-terms"
                      className="block text-xs font-medium text-[#F4F1EA]/85"
                    >
                      Terms or notes
                    </label>
                    <input
                      id="submit-terms"
                      type="text"
                      maxLength={240}
                      value={terms}
                      onChange={(e) => setTerms(e.target.value)}
                      placeholder="e.g. Prepaid orders only"
                      className="mt-1.5 min-h-[42px] w-full rounded-xl border border-white/15 bg-black/60 px-3 text-sm text-[#F4F1EA] placeholder:text-[#F4F1EA]/40"
                    />
                  </div>
                </div>
              </div>
            )}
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
