import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  Flag,
  Share2,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouter } from '../context/RouterContext';
import { fetchCouponById, voteCoupon } from '../lib/api';
import { formatCountdown, getBrandAccent, getWorkedPercentage } from '../lib/safety';
import { BRAND_CONFIG, Coupon } from '../types/coupon';

interface CouponDetailPageProps {
  couponId: string;
  onReport: (coupon: Coupon) => void;
}

export function CouponDetailPage({ couponId, onReport }: CouponDetailPageProps) {
  const { navigate } = useRouter();
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchCouponById(couponId)
      .then((c) => {
        setCoupon(c);
        document.title = `${c.brand} Coupon — ${BRAND_CONFIG.appName}`;
      })
      .catch(() => setError('This coupon could not be found or has expired.'))
      .finally(() => setLoading(false));

    return () => {
      document.title = `${BRAND_CONFIG.appName} — Don't Waste Unused Coupons. Share & Save`;
    };
  }, [couponId]);

  const handleCopyCode = async () => {
    if (!coupon) return;
    await navigator.clipboard.writeText(coupon.code);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleShareLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleVote = async (value: 1 | -1) => {
    if (!coupon) return;
    const updated = await voteCoupon(coupon.id, value);
    setCoupon(updated);
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="liquid-glass h-80 animate-pulse rounded-3xl" />
      </main>
    );
  }

  if (error || !coupon) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <div className="liquid-glass rounded-3xl p-8">
          <h1 className="font-display heading-milk text-3xl">Coupon Unavailable</h1>
          <p className="mt-2 text-sm text-[#F4F1EA]/70">{error}</p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-6 min-h-[44px] rounded-xl bg-[#19F0E0] px-6 py-2.5 text-sm font-semibold text-black"
          >
            Browse active coupons
          </button>
        </div>
      </main>
    );
  }

  const accent = getBrandAccent(coupon.brand);
  const countdown = formatCountdown(coupon.expiryDate);
  const workedPct = getWorkedPercentage(coupon.workedCount, coupon.failedCount);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <button
        type="button"
        onClick={() => navigate('/')}
        className="mb-6 flex min-h-[40px] items-center gap-2 text-xs font-medium text-[#F4F1EA]/75 hover:text-[#19F0E0]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to deals
      </button>

      <article className="liquid-glass-strong rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="flex h-14 w-14 items-center justify-center rounded-2xl text-lg font-bold text-[#F4F1EA]"
              style={{
                background: accent.bgTint,
                border: `1px solid ${accent.hex}55`,
              }}
            >
              {coupon.brand.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h1 className="font-display heading-milk text-3xl sm:text-4xl">
                {coupon.brand}
              </h1>
              <p className="text-xs text-[#F4F1EA]/65">
                {coupon.category} · Shared via {coupon.platform} · By {coupon.authorName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShareLink}
              className="liquid-glass flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-[#F4F1EA] hover:border-[#19F0E0]/60"
            >
              {copiedLink ? (
                <>
                  <Check className="h-4 w-4 text-[#19F0E0]" />
                  Link copied
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" />
                  Share
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onReport(coupon)}
              className="liquid-glass flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-[#F4F1EA]/80 hover:border-[#E8163C]/60 hover:text-[#E8163C]"
            >
              <Flag className="h-4 w-4" />
              Report
            </button>
          </div>
        </div>

        <p className="mt-6 text-lg font-medium leading-snug text-[#F4F1EA]">
          {coupon.description}
        </p>

        <div className="mt-5 grid gap-3 border-y border-white/10 py-4 text-xs tabular-nums sm:grid-cols-3">
          <div>
            <span className="text-[#F4F1EA]/55">Expiry</span>
            <p className={`mt-1 font-semibold ${countdown.urgent ? 'text-[#FF5A1F]' : ''}`}>
              {countdown.label}
            </p>
          </div>
          <div>
            <span className="text-[#F4F1EA]/55">Community Trust</span>
            <p className="mt-1 font-semibold text-[#19F0E0]">
              {workedPct}% worked ({coupon.workedCount} yes / {coupon.failedCount} no)
            </p>
          </div>
          <div>
            <span className="text-[#F4F1EA]/55">Minimum order</span>
            <p className="mt-1 font-semibold">{coupon.minOrder || 'None mentioned'}</p>
          </div>
        </div>

        {coupon.terms && (
          <div className="mt-4">
            <h2 className="text-xs font-semibold text-[#F4F1EA]/65">Terms &amp; notes</h2>
            <p className="mt-1 text-sm text-[#F4F1EA]/85">{coupon.terms}</p>
          </div>
        )}

        {/* Code Reveal Box */}
        <div className="mt-6 rounded-2xl border border-white/15 bg-black/60 p-5">
          {!revealed ? (
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <span className="font-mono-code select-none text-lg tracking-widest text-[#F4F1EA]/40 blur-[6px]">
                {coupon.code}
              </span>
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#19F0E0] to-[#FF1FD0] px-6 py-3 text-sm font-bold text-black"
              >
                <Eye className="h-4 w-4" />
                Reveal coupon code
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <code className="font-mono-code text-2xl font-bold text-[#19F0E0]">
                  {coupon.code}
                </code>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#19F0E0] px-5 py-2.5 text-sm font-bold text-black"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-4 w-4" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy code
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs">
                <span className="text-[#F4F1EA]/70">Did this code work at checkout?</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleVote(1)}
                    className={`flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 font-medium ${
                      coupon.userVote === 1
                        ? 'border-[#19F0E0]/70 bg-[#19F0E0]/20 text-[#19F0E0]'
                        : 'border-white/15 bg-white/5 text-[#F4F1EA]'
                    }`}
                  >
                    <ThumbsUp className="h-4 w-4" />
                    It worked
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVote(-1)}
                    className={`flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 font-medium ${
                      coupon.userVote === -1
                        ? 'border-[#E8163C]/70 bg-[#E8163C]/20 text-[#E8163C]'
                        : 'border-white/15 bg-white/5 text-[#F4F1EA]'
                    }`}
                  >
                    <ThumbsDown className="h-4 w-4" />
                    Didn&apos;t work
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <p className="mt-6 text-[11px] leading-relaxed text-[#F4F1EA]/55">
          {BRAND_CONFIG.disclaimer}
        </p>
      </article>
    </main>
  );
}
