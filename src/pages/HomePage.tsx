import { Coffee, PlusCircle, RotateCcw, Search } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useMemo } from 'react';
import Ballpit from '../components/Ballpit';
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

  return (
    <main>
      {/* Hero Section */}
      <section className="relative flex min-h-[500px] flex-col justify-center overflow-hidden border-b border-white/10 pb-14 pt-12 sm:pb-20 sm:pt-16">
        <NitrogenSpectrumBg settled={introSettled} />

        {/* Interactive 3D WebGL2 Ballpit */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] h-full w-full overflow-hidden"
        >
          <Ballpit
            count={200}
            colors={['#ffffff']}
            material="satin"
            gravity={0}
            drift={0.4}
            followCursor
            grab
            clickEffect="burst"
          />
        </div>

        {/* Soft contrast scrim behind center copy so white text stays crisp over satin spheres */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2]"
          style={{
            background:
              'radial-gradient(ellipse 68% 60% at 50% 38%, rgba(0, 0, 0, 0.56) 0%, rgba(0, 0, 0, 0.2) 65%, transparent 100%)',
          }}
        />

        <div className="pointer-events-none relative z-10 mx-auto w-full max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <motion.h1
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="font-display heading-milk heading-milk-glow mx-auto text-5xl leading-tight sm:text-7xl"
            style={{
              textWrap: 'balance',
              textShadow: '0 2px 20px rgba(0, 0, 0, 0.9), 0 0 36px rgba(25, 240, 224, 0.35)',
            }}
          >
            {BRAND_CONFIG.appName}
          </motion.h1>
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-3 max-w-2xl text-lg font-medium text-[#F4F1EA] sm:text-2xl"
            style={{ textShadow: '0 2px 16px rgba(0, 0, 0, 0.95)' }}
          >
            {BRAND_CONFIG.tagline}
          </motion.p>
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#F4F1EA]/85 sm:text-base"
            style={{ textShadow: '0 2px 14px rgba(0, 0, 0, 0.95)' }}
          >
            Recycle unused reward codes from GPay, PhonePe, Paytm, Lenskart, Zomato, and
            Swiggy. One person&apos;s expiring scratch card is another person&apos;s instant
            saving.
          </motion.p>

          {/* Three Large Liquid Glass Action Buttons with staggered spring entrance */}
          <div className="pointer-events-auto mx-auto mt-9 grid max-w-4xl gap-4 sm:grid-cols-3">
            {[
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
            ].map((btn, idx) => (
              <motion.div
                key={btn.key}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration: 0.45,
                  delay: 0.18 + idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <GlassButton
                  type="button"
                  accent={btn.accent}
                  onClick={btn.onClick}
                  icon={btn.icon}
                  subtitle={btn.subtitle}
                >
                  {btn.label}
                </GlassButton>
              </motion.div>
            ))}
          </div>

          <div className="pointer-events-auto mt-5 flex justify-center">
            <button
              type="button"
              onClick={onReplayPour}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-xs text-[#F4F1EA]/70 transition-colors hover:text-[#19F0E0]"
              style={{ textShadow: '0 2px 10px rgba(0, 0, 0, 0.9)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay pour animation
            </button>
          </div>
        </div>
      </section>

      {/* SIM & Brand Promotional Events */}
      <PromoEventsSection />

      {/* Auto-Synced Daily Coupons & Student Deals */}
      <LiveDealsSection />

      {/* Netflix-style Recommendation Carousels */}
      <div className="mx-auto max-w-[1440px] pt-6">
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
    </main>
  );
}
