import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from '../context/RouterContext';
import { AiSearchResult, fetchCoupons, searchWithGemini } from '../lib/api';
import {
  CATEGORIES,
  Coupon,
  ExpiryFilter,
  PLATFORMS,
  SortOption,
} from '../types/coupon';
import { BrandLogo } from './BrandLogo';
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

  // Mobile/tablet collapsible filters so results are visible immediately
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Gemini AI Search state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiResult, setAiResult] = useState<AiSearchResult | null>(null);
  const [copiedAiCode, setCopiedAiCode] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const pendingScrollRef = useRef(false);

  const scrollToResults = () => {
    window.setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  // Debounced live search
  useEffect(() => {
    if (!open) return;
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
  }, [open, query, category, platform, expiry, sort]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    inputRef.current?.blur();
    pendingScrollRef.current = true;
    scrollToResults();
  };

  const handleGeminiSearch = async () => {
    const q = query.trim();
    if (q.length < 2) {
      setAiError('Type a brand or offer first (e.g. "Zomato deals" or "Lenskart").');
      inputRef.current?.focus();
      return;
    }
    inputRef.current?.blur();
    setAiLoading(true);
    setAiError('');
    scrollToResults();
    try {
      const data = await searchWithGemini(q);
      setAiResult(data);
      scrollToResults();
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Gemini search failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedAiCode(code);
      window.setTimeout(() => setCopiedAiCode(null), 1800);
    } catch {
      // ignore
    }
  };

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

  const activeFilterCount =
    (category !== 'All' ? 1 : 0) +
    (platform !== 'All' ? 1 : 0) +
    (expiry !== 'all' ? 1 : 0) +
    (sort !== 'newest' ? 1 : 0);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Search Coupons"
      subtitle="Live brand search + Gemini AI web deal finder"
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-4">
        {/* Search Input + Actions */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex flex-1 items-center">
            <Search className="pointer-events-none absolute left-4 h-4 w-4 text-[#19F0E0]" />
            <input
              ref={inputRef}
              type="search"
              enterKeyHint="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search brand or ask Gemini (e.g. Lenskart, Zomato)…"
              aria-label="Search coupons by brand or offer"
              className="min-h-[48px] w-full rounded-2xl border border-white/15 bg-black/60 pl-11 pr-4 text-sm text-[#F4F1EA] placeholder:text-[#F4F1EA]/45"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="min-h-[44px] flex-1 rounded-xl bg-[#19F0E0] px-4 py-2 text-xs font-bold text-black hover:opacity-90 sm:flex-none"
            >
              Search
            </button>
            <button
              type="button"
              disabled={aiLoading}
              onClick={handleGeminiSearch}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#19F0E0] to-[#FF1FD0] px-4 py-2 text-xs font-bold text-black hover:opacity-90 disabled:opacity-60 sm:flex-none"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {aiLoading ? 'Asking…' : 'Ask Gemini'}
            </button>
          </div>
        </form>

        {/* Filter Toggle on Mobile/Tablet + Reset */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-[#F4F1EA]/85 lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#19F0E0]" />
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${filtersOpen ? 'rotate-180' : ''}`}
            />
          </button>
          <span className="hidden items-center gap-1.5 text-xs font-medium text-[#F4F1EA]/75 lg:flex">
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
              setAiResult(null);
              setAiError('');
            }}
            className="text-xs text-[#F4F1EA]/60 hover:text-[#19F0E0]"
          >
            Reset filters
          </button>
        </div>

        {/* Collapsible Filter Controls on mobile/tablet, always open on desktop */}
        <div className={`${filtersOpen ? 'block' : 'hidden'} space-y-3 lg:block`}>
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
              <label htmlFor="overlay-platform" className="block text-xs text-[#F4F1EA]/65">
                Platform
              </label>
              <select
                id="overlay-platform"
                value={platform}
                onChange={(e) => {
                  setPlatform(e.target.value);
                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                    pendingScrollRef.current = true;
                  }
                }}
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
                onChange={(e) => {
                  setExpiry(e.target.value as ExpiryFilter);
                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                    pendingScrollRef.current = true;
                  }
                }}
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

        {/* Live Results Anchor (auto-scrolled into view on mobile/tablet search) */}
        <div ref={resultsRef} className="scroll-mt-3 space-y-4 border-t border-white/10 pt-4">
          {/* Gemini AI Search Panel */}
          {(aiLoading || aiError || aiResult) && (
            <div className="rounded-2xl border border-[#19F0E0]/35 bg-[#19F0E0]/5 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#19F0E0]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Gemini Live Deal Finder
                </span>
                {aiResult && (
                  <button
                    type="button"
                    onClick={() => setAiResult(null)}
                    className="text-[11px] text-[#F4F1EA]/60 hover:underline"
                  >
                    Hide
                  </button>
                )}
              </div>

              {aiLoading && (
                <p className="text-xs text-[#F4F1EA]/80">
                  Searching community coupons &amp; live web deals…
                </p>
              )}

              {aiError && (
                <p className="text-xs text-[#E8163C]">{aiError}</p>
              )}

              {aiResult && !aiLoading && (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-[#F4F1EA]/90">{aiResult.summary}</p>
                  {aiResult.liveOffers.length > 0 && (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {aiResult.liveOffers.map((offer, idx) => (
                        <div
                          key={`${offer.brand}-${idx}`}
                          className="rounded-xl border border-white/10 bg-black/50 p-3 flex flex-col justify-between gap-2"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4F1EA]">
                                <BrandLogo brand={offer.brand} size="xs" />
                                {offer.brand}
                              </span>
                              <span className="text-[10px] font-semibold text-[#F8F81A]">
                                {offer.discount}
                              </span>
                            </div>
                            <p className="mt-1 text-xs font-medium text-[#F4F1EA]">{offer.title}</p>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                            {offer.code ? (
                              <button
                                type="button"
                                onClick={() => handleCopyCode(offer.code!)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#19F0E0] px-2.5 py-1 font-mono-code text-[11px] font-bold text-black"
                              >
                                {copiedAiCode === offer.code ? (
                                  <>
                                    <Check className="h-3 w-3" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    {offer.code}
                                  </>
                                )}
                              </button>
                            ) : (
                              <span className="text-[10px] text-[#F4F1EA]/55">Link offer</span>
                            )}
                            <a
                              href={offer.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-[#19F0E0] hover:underline"
                            >
                              {offer.sourceName}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between">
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
            <div className="rounded-2xl border border-white/10 bg-white/5 py-10 text-center px-4">
              <p className="text-sm font-medium text-[#F4F1EA]">No matching coupons found</p>
              <p className="mt-1 text-xs text-[#F4F1EA]/60">
                Tap &ldquo;Ask Gemini&rdquo; above to search live web coupons &amp; deals.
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
      </div>
    </Modal>
  );
}
