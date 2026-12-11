import { ArrowUpRight, Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouter } from '../context/RouterContext';
import { fetchCoupons } from '../lib/api';
import {
  CATEGORIES,
  Coupon,
  ExpiryFilter,
  PLATFORMS,
  SortOption,
} from '../types/coupon';
import { CouponCard } from './CouponCard';
import { Modal } from './Modal';

interface SearchOverlayModalProps {
  open: boolean;
  onClose: () => void;
  onReport?: (coupon: Coupon) => void;
}

export function SearchOverlayModal({
  open,
  onClose,
  onReport,
}: SearchOverlayModalProps) {
  const { navigate } = useRouter();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [platform, setPlatform] = useState<string>('All');
  const [expiry, setExpiry] = useState<ExpiryFilter>('all');
  const [sort, setSort] = useState<SortOption>('newest');
  const [results, setResults] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(false);

  // Debounced live search
  useEffect(() => {
    if (!open) return;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const list = await fetchCoupons({ q: query, category, platform, expiry, sort });
        setResults(list);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => window.clearTimeout(timer);
  }, [open, query, category, platform, expiry, sort]);

  const handleOpenFullSearch = () => {
    const sp = new URLSearchParams();
    if (query) sp.set('q', query);
    if (category !== 'All') sp.set('category', category);
    if (platform !== 'All') sp.set('platform', platform);
    if (expiry !== 'all') sp.set('expiry', expiry);
    if (sort !== 'newest') sp.set('sort', sort);
    onClose();
    navigate(`/search${sp.toString() ? `?${sp.toString()}` : ''}`);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Search Coupons"
      subtitle="Live brand search with instant filters"
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-5">
        {/* Search Input */}
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-4 h-4 w-4 text-[#19F0E0]" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by brand or offer (e.g. Lenskart, Zomato, Swiggy)…"
            aria-label="Search coupons by brand or offer"
            className="min-h-[48px] w-full rounded-2xl border border-white/15 bg-black/60 pl-11 pr-4 text-sm text-[#F4F1EA] placeholder:text-[#F4F1EA]/45"
          />
        </div>

        {/* Interactive Filter Controls */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[#F4F1EA]/75">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#19F0E0]" />
              Category
            </span>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('All');
                setPlatform('All');
                setExpiry('all');
                setSort('newest');
              }}
              className="text-xs text-[#F4F1EA]/60 hover:text-[#19F0E0]"
            >
              Reset filters
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['All', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'border-[#19F0E0]/70 bg-[#19F0E0]/20 text-[#19F0E0]'
                    : 'border-white/10 bg-white/5 text-[#F4F1EA]/75 hover:border-white/25'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid gap-3 pt-1 sm:grid-cols-3">
            <div>
              <label
                htmlFor="overlay-platform"
                className="block text-xs text-[#F4F1EA]/65"
              >
                Platform
              </label>
              <select
                id="overlay-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-white/15 bg-black/70 px-3 text-xs text-[#F4F1EA]"
              >
                <option value="All">All platforms</option>
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="overlay-expiry" className="block text-xs text-[#F4F1EA]/65">
                Expiry window
              </label>
              <select
                id="overlay-expiry"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value as ExpiryFilter)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-white/15 bg-black/70 px-3 text-xs text-[#F4F1EA]"
              >
                <option value="all">Any expiry</option>
                <option value="24h">Expiring within 24h</option>
                <option value="7d">Within 7 days</option>
                <option value="30d">Within 30 days</option>
              </select>
            </div>

            <div>
              <label htmlFor="overlay-sort" className="block text-xs text-[#F4F1EA]/65">
                Sort by
              </label>
              <select
                id="overlay-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-white/15 bg-black/70 px-3 text-xs text-[#F4F1EA]"
              >
                <option value="newest">Newest drops</option>
                <option value="expiring">Expiring soon</option>
                <option value="most_worked">Most worked</option>
              </select>
            </div>
          </div>
        </div>

        {/* Live Results */}
        <div className="flex items-center justify-between border-t border-white/10 pt-4">
          <p className="text-xs text-[#F4F1EA]/70 tabular-nums">
            {loading ? 'Searching…' : `${results.length} matching coupons`}
          </p>
          <button
            type="button"
            onClick={handleOpenFullSearch}
            className="flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[#19F0E0] hover:underline whitespace-nowrap"
          >
            Open shareable search page
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-2xl border border-white/10 bg-white/5"
              />
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 py-10 text-center">
            <p className="text-sm font-medium text-[#F4F1EA]">No matching coupons found</p>
            <p className="mt-1 text-xs text-[#F4F1EA]/60">
              Try clearing a filter or searching another brand name.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {results.slice(0, 8).map((coupon) => (
              <CouponCard
                key={coupon.id}
                coupon={coupon}
                compact
                onCouponUpdated={(updated) =>
                  setResults((prev) =>
                    prev.map((item) => (item.id === updated.id ? updated : item)),
                  )
                }
                onReport={onReport}
              />
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
