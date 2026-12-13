import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { Coupon } from '../types/coupon';
import { CouponCard } from './CouponCard';

interface CouponRowProps {
  title: string;
  subtitle?: string;
  coupons: Coupon[];
  onCouponUpdated?: (updated: Coupon) => void;
  onReport?: (coupon: Coupon) => void;
  onViewAll?: () => void;
}

export function CouponRow({
  title,
  subtitle,
  coupons,
  onCouponUpdated,
  onReport,
  onViewAll,
}: CouponRowProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  if (coupons.length === 0) return null;

  const scrollByAmount = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.85, 680), behavior: 'smooth' });
  };

  return (
    <section className="py-5" aria-label={title}>
      <div className="mb-3.5 flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div>
          <h2 className="font-display heading-milk text-2xl sm:text-3xl">{title}</h2>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-600 dark:text-[#F4F1EA]/65">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="min-h-[40px] px-2 text-xs font-medium text-teal-700 hover:underline whitespace-nowrap dark:text-[#19F0E0]"
            >
              See all
            </button>
          )}
          <div className="hidden items-center gap-1.5 md:flex">
            <button
              type="button"
              onClick={() => scrollByAmount(-1)}
              aria-label={`Scroll ${title} left`}
              className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition-colors hover:border-teal-600/50 hover:text-slate-950 dark:text-[#F4F1EA]/80 dark:hover:border-[#19F0E0]/60 dark:hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(1)}
              aria-label={`Scroll ${title} right`}
              className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition-colors hover:border-teal-600/50 hover:text-slate-950 dark:text-[#F4F1EA]/80 dark:hover:border-[#19F0E0]/60 dark:hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="no-scrollbar flex gap-4 overflow-x-auto scroll-smooth px-4 pb-3 snap-x snap-mandatory sm:px-6 lg:px-8"
      >
        {coupons.map((coupon) => (
          <CouponCard
            key={coupon.id}
            coupon={coupon}
            onCouponUpdated={onCouponUpdated}
            onReport={onReport}
          />
        ))}
      </div>
    </section>
  );
}

export function CouponRowSkeleton({ title }: { title: string }) {
  return (
    <section className="py-5" aria-busy="true" aria-label={`Loading ${title}`}>
      <div className="mb-3.5 px-4 sm:px-6 lg:px-8">
        <div className="h-7 w-48 animate-pulse rounded-lg bg-slate-900/10 dark:bg-white/10" />
      </div>
      <div className="no-scrollbar flex gap-4 overflow-hidden px-4 sm:px-6 lg:px-8">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="liquid-glass h-[208px] w-[292px] shrink-0 animate-pulse rounded-2xl p-5 sm:w-[320px]"
          >
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-slate-900/10 dark:bg-white/10" />
              <div className="space-y-2">
                <div className="h-4 w-24 rounded bg-slate-900/10 dark:bg-white/10" />
                <div className="h-3 w-32 rounded bg-slate-900/10 dark:bg-white/10" />
              </div>
            </div>
            <div className="mt-4 h-4 w-full rounded bg-slate-900/10 dark:bg-white/10" />
            <div className="mt-2 h-4 w-3/4 rounded bg-slate-900/10 dark:bg-white/10" />
            <div className="mt-8 h-10 w-full rounded-xl bg-slate-900/10 dark:bg-white/10" />
          </div>
        ))}
      </div>
    </section>
  );
}
