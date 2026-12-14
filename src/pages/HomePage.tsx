import { Coffee, PlusCircle, RotateCcw, Search } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useMemo } from 'react';
import { CouponRow, CouponRowSkeleton } from '../components/CouponRow';
import { GlassButton } from '../components/GlassButton';
import { LiveDealsSection } from '../components/LiveDealsSection';
import { NitrogenSpectrumBg } from '../components/NitrogenSpectrumBg';
import { PromoEventsSection } from '../components/PromoEventsSection';
import { useRouter } from '../context/RouterContext';
import { getWorkedPercentage } from '../lib/safety';
import { BRAND_CONFIG, CATEGORIES, Coupon } from '../types/coupon';

interface HomePageProps {
  coupons: Coupon[];
  loading: boolean;
  introSettled: boolean;
  onReplayPour: () => void;
  onOpenSearch: () => void;
  onOpenSubmit: () => void;
  onOpenCoffee: () => void;
  onCouponUpdated: (updated: Coupon) => void;
  onReport: (coupon: Coupon) => void;
}

export function HomePage({
  coupons,
  loading,
  introSettled,
  onReplayPour,
  onOpenSearch,
  onOpenSubmit,
  onOpenCoffee,
  onCouponUpdated,
  onReport,
}: HomePageProps) {
  const { navigate } = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const freshDrops = useMemo(
    () =>
      [...coupons]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 12),
    [coupons],
  );

  const expiringSoon = useMemo(
    () =>
      [...coupons]
        .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime())
        .slice(0, 12),
    [coupons],
  );

  const mostLoved = useMemo(
    () =>
      [...coupons]
        .sort((a, b) => {
          const pctDiff =
            getWorkedPercentage(b.workedCount, b.failedCount) -
            getWorkedPercentage(a.workedCount, a.failedCount);
          if (Math.abs(pctDiff) > 4) return pctDiff;
          return b.workedCount - a.workedCount;
        })
        .slice(0, 12),
    [coupons],
  );

  const randomPicks = useMemo(() => {
    const copy = [...coupons];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = (i * 7 + 3) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, 12);
  }, [coupons]);

  const categoryRows = useMemo(
    () =>
      CATEGORIES.map((category) => ({
        category,
        items: coupons.filter((c) => c.category === category),
      })).filter((row) => row.items.length >= 2),
    [coupons],
  );

  const actionButtons = [
    {
      key: 'search',
      accent: 'cyan' as const,
      onClick: onOpenSearch,
      icon: <Search className="h-5 w-5" />,
      subtitle: 'Find Lenskart, Zomato & more',
      label: 'Search',
    },
    {
      key: 'submit',
      accent: 'magenta' as const,
      onClick: onOpenSubmit,
      icon: <PlusCircle className="h-5 w-5" />,
      subtitle: 'Drop an unused code',
      label: 'Submit',
    },
    {
      key: 'coffee',
      accent: 'amber' as const,
      onClick: onOpenCoffee,
      icon: <Coffee className="h-5 w-5" />,
      subtitle: 'Optional UPI tip',
      label: 'Buy Me a Coffee',
    },
  ];

  return (
    <main className="w-full overflow-x-clip">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-900/10 pb-14 pt-12 sm:pb-20 sm:pt-16 dark:border-white/10">
        <NitrogenSpectrumBg settled={introSettled} />

        <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <motion.h1
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="font-brand heading-milk heading-milk-glow mx-auto text-[clamp(2.75rem,10.5vw,6.75rem)] leading-[1.02]"
            style={{ textWrap: 'balance' }}
          >
            {BRAND_CONFIG.appName}
          </motion.h1>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-3 max-w-2xl text-lg font-medium text-slate-900 sm:text-2xl dark:text-[#F4F1EA]"
          >
            {BRAND_CONFIG.tagline}
          </motion.p>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-[#F4F1EA]/75"
          >
            Recycle unused reward codes from GPay, PhonePe, Paytm, Lenskart, Zomato, and
            Swiggy. One person&apos;s expiring scratch card is another person&apos;s instant
            saving.
          </motion.p>

          {/* Three High-Visibility Action Buttons */}
          <div className="relative z-20 mx-auto mt-9 grid max-w-4xl grid-cols-1 gap-3 md:grid-cols-3 lg:gap-4">
            {actionButtons.map((btn) => (
              <GlassButton
                key={btn.key}
                type="button"
                accent={btn.accent}
                onClick={btn.onClick}
                icon={btn.icon}
                subtitle={btn.subtitle}
              >
                {btn.label}
              </GlassButton>
            ))}
          </div>

          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={onReplayPour}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-xs text-slate-500 transition-colors hover:text-teal-700 dark:text-[#F4F1EA]/55 dark:hover:text-[#19F0E0]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay pour animation
            </button>
          </div>
        </div>
      </section>

      {/* Section 1: Community Coupons */}
      <div className="mx-auto w-full max-w-[1440px] pt-8">
        {loading ? (
          <>
            <CouponRowSkeleton title="Fresh drops" />
            <CouponRowSkeleton title="Expiring soon" />
            <CouponRowSkeleton title="Most loved" />
          </>
        ) : (
          <>
            <CouponRow
              title="Fresh drops"
              subtitle="Newest reward codes shared by the community"
              coupons={freshDrops}
              onCouponUpdated={onCouponUpdated}
              onReport={onReport}
              onViewAll={() => navigate('/search?sort=newest')}
            />

            <CouponRow
              title="Expiring soon"
              subtitle="Use these before their deadline hits zero"
              coupons={expiringSoon}
              onCouponUpdated={onCouponUpdated}
              onReport={onReport}
              onViewAll={() => navigate('/search?sort=expiring')}
            />

            <CouponRow
              title="Most loved"
              subtitle="Highest verified worked percentage"
              coupons={mostLoved}
              onCouponUpdated={onCouponUpdated}
              onReport={onReport}
              onViewAll={() => navigate('/search?sort=most_worked')}
            />

            {categoryRows.map(({ category, items }) => (
              <CouponRow
                key={category}
                title={category}
                coupons={items}
                onCouponUpdated={onCouponUpdated}
                onReport={onReport}
                onViewAll={() => navigate(`/search?category=${encodeURIComponent(category)}`)}
              />
            ))}

            <CouponRow
              title="Random picks for you"
              subtitle="A surprise mix worth checking out"
              coupons={randomPicks}
              onCouponUpdated={onCouponUpdated}
              onReport={onReport}
            />
          </>
        )}
      </div>

      {/* Divider + 3 Action Buttons Between Community Coupons & Company Offers */}
      <section
        aria-label="Quick actions between coupons and company deals"
        className="my-10 border-y border-slate-900/10 bg-slate-900/[0.03] py-10 dark:border-white/15 dark:bg-white/[0.025]"
      >
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-[#19F0E0]">
            Community Coupons ↑ · Company &amp; Telecom Drops ↓
          </p>
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3 lg:gap-4">
            {actionButtons.map((btn) => (
              <GlassButton
                key={`mid-${btn.key}`}
                type="button"
                accent={btn.accent}
                onClick={btn.onClick}
                icon={btn.icon}
                subtitle={btn.subtitle}
              >
                {btn.label}
              </GlassButton>
            ))}
          </div>
        </div>
      </section>

      {/* Section 2: Company & Telecom Promotional Drops */}
      <PromoEventsSection />
      <LiveDealsSection />
    </main>
  );
}
