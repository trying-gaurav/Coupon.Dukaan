import {
  Check,
  ChevronDown,
  Search,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CouponCard } from '../components/CouponCard';
import { useRouter } from '../context/RouterContext';
import { fetchCoupons } from '../lib/api';
import {
  CATEGORIES,
  Coupon,
  ExpiryFilter,
  PLATFORMS,
  SortOption,
} from '../types/coupon';

interface SearchPageProps {
  onReport?: (coupon: Coupon) => void;
}

export function SearchPage({ onReport }: SearchPageProps) {
  const { search, navigate } = useRouter();
  const initialParams = useMemo(() => new URLSearchParams(search), [search]);

  const [query, setQuery] = useState(initialParams.get('q') || '');
  const [category, setCategory] = useState(initialParams.get('category') || 'All');
  const [platform, setPlatform] = useState(initialParams.get('platform') || 'All');
  const [expiry, setExpiry] = useState<ExpiryFilter>(
    (initialParams.get('expiry') as ExpiryFilter) || 'all',
  );
  const [sort, setSort] = useState<SortOption>(
    (initialParams.get('sort') as SortOption) || 'newest',
  );
  const [results, setResults] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Mobile/tablet collapsible filters so search results appear immediately below input
  const [filtersOpen, setFiltersOpen] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const pendingScrollRef = useRef(false);

  const scrollToResults = () => {
    window.setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  // Sync URL query parameters and load matching community coupons
  useEffect(() => {
    const sp = new URLSearchParams();
    if (query) sp.set('q', query);
    if (category !== 'All') sp.set('category', category);
    if (platform !== 'All') sp.set('platform', platform);
    if (expiry !== 'all') sp.set('expiry', expiry);
    if (sort !== 'newest') sp.set('sort', sort);
    const qs = sp.toString();
    navigate(`/search${qs ? `?${qs}` : ''}`, { replace: true });

    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const list = await fetchCoupons({ q: query, category, platform, expiry, sort });
        setResults(list);
        if (
          pendingScrollRef.current ||
          (typeof window !== 'undefined' &&
            window.innerWidth < 1024 &&
            query.trim().length >= 2)
        ) {
          pendingScrollRef.current = false;
          scrollToResults();
        }
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => window.clearTimeout(timer);
  }, [query, category, platform, expiry, sort, navigate]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    inputRef.current?.blur();
    pendingScrollRef.current = true;
    scrollToResults();
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // ignore
    }
  };

  const activeFilterCount =
    (category !== 'All' ? 1 : 0) +
    (platform !== 'All' ? 1 : 0) +
    (expiry !== 'all' ? 1 : 0) +
    (sort !== 'newest' ? 1 : 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display heading-milk text-3xl sm:text-5xl">Search Coupons</h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-[#F4F1EA]/70">
            Filter community coupon codes by brand, category, app, or expiry window.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyShareLink}
          className="liquid-glass flex min-h-[40px] items-center gap-2 self-start rounded-xl px-4 py-2 text-xs font-medium text-slate-900 hover:border-teal-600/60 sm:self-auto dark:text-[#F4F1EA] dark:hover:border-[#19F0E0]/60"
        >
          {copiedUrl ? (
            <>
              <Check className="h-4 w-4 text-teal-700 dark:text-[#19F0E0]" />
              Share link copied!
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4 text-teal-700 dark:text-[#19F0E0]" />
              Copy filter URL
            </>
          )}
        </button>
      </div>

      {/* Filter & Search Panel */}
      <div className="liquid-glass mt-5 space-y-4 rounded-2xl p-4 sm:p-5">
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-700 dark:text-[#19F0E0]" />
            <input
              ref={inputRef}
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search brand, category, or app (e.g. Lenskart, Zomato)…"
              aria-label="Search coupons by brand, category, or app"
              className="min-h-[48px] w-full rounded-xl border border-slate-900/15 bg-white/85 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 dark:border-white/15 dark:bg-black/60 dark:text-[#F4F1EA] dark:placeholder:text-[#F4F1EA]/45"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              className="min-h-[44px] flex-1 rounded-xl border border-teal-700/40 bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 sm:flex-none dark:border-[#19F0E0]/60 dark:bg-[#19F0E0] dark:text-black"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-900/15 bg-slate-900/5 px-3 py-2 text-xs font-medium text-slate-700 lg:hidden dark:border-white/15 dark:bg-white/5 dark:text-[#F4F1EA]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${filtersOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </form>

        {/* Filter controls: always visible on desktop, collapsible on phone/tablet */}
        <div className={`${filtersOpen ? 'block' : 'hidden'} space-y-3 pt-1 lg:block`}>
          <div className="flex flex-wrap gap-1.5">
            {['All', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                    pendingScrollRef.current = true;
                  }
                }}
                className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'border-teal-700/70 bg-teal-600/15 text-teal-800 dark:border-[#19F0E0]/70 dark:bg-[#19F0E0]/20 dark:text-[#19F0E0]'
                    : 'border-slate-900/10 bg-slate-900/5 text-slate-700 hover:border-slate-900/25 dark:border-white/10 dark:bg-white/5 dark:text-[#F4F1EA]/75 dark:hover:border-white/25'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="search-platform"
                className="block text-xs text-slate-600 dark:text-[#F4F1EA]/65"
              >
                Source app
              </label>
              <select
                id="search-platform"
                value={platform}
                onChange={(e) => {
                  setPlatform(e.target.value);
                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                    pendingScrollRef.current = true;
                  }
                }}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-900/15 bg-white/90 px-3 text-sm text-slate-900 dark:border-white/15 dark:bg-black/70 dark:text-[#F4F1EA]"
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
              <label
                htmlFor="search-expiry"
                className="block text-xs text-slate-600 dark:text-[#F4F1EA]/65"
              >
                Expiry window
              </label>
              <select
                id="search-expiry"
                value={expiry}
                onChange={(e) => {
                  setExpiry(e.target.value as ExpiryFilter);
                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                    pendingScrollRef.current = true;
                  }
                }}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-900/15 bg-white/90 px-3 text-sm text-slate-900 dark:border-white/15 dark:bg-black/70 dark:text-[#F4F1EA]"
              >
                <option value="all">Any expiry</option>
                <option value="24h">Within 24 hours</option>
                <option value="7d">Within 7 days</option>
                <option value="30d">Within 30 days</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="search-sort"
                className="block text-xs text-slate-600 dark:text-[#F4F1EA]/65"
              >
                Sort by
              </label>
              <select
                id="search-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-900/15 bg-white/90 px-3 text-sm text-slate-900 dark:border-white/15 dark:bg-black/70 dark:text-[#F4F1EA]"
              >
                <option value="newest">Newest</option>
                <option value="expiring">Expiring soon</option>
                <option value="most_worked">Most worked</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Results Anchor — Auto-scrolled into view on mobile/tablet search */}
      <div ref={resultsRef} className="scroll-mt-20">
        <div className="mt-6 flex items-center justify-between text-xs text-slate-600 tabular-nums dark:text-[#F4F1EA]/70">
          <span>{loading ? 'Loading coupons…' : `${results.length} community coupons available`}</span>
          {(query || category !== 'All' || platform !== 'All' || expiry !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('All');
                setPlatform('All');
                setExpiry('all');
                setSort('newest');
              }}
              className="text-teal-700 hover:underline dark:text-[#19F0E0]"
            >
              Clear all filters
            </button>
          )}
        </div>

        {loading ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="liquid-glass h-52 animate-pulse rounded-2xl p-5" />
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="liquid-glass mt-6 rounded-2xl py-12 text-center px-4">
            <p className="text-base font-semibold text-slate-900 dark:text-[#F4F1EA]">
              No matching community coupons found
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-[#F4F1EA]/65">
              Try clearing one of your filters or searching another brand like Lenskart or Zomato.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((coupon) => (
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
    </main>
  );
}
