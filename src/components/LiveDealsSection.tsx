import { Check, Copy, ExternalLink, RefreshCw, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import dailySnapshot from '../data/dailyDeals.json';
import { BrandLogo } from './BrandLogo';

type DealFilter = 'all' | 'coupon' | 'student' | 'offer';

interface LiveDealItem {
  id: string;
  dealType: 'coupon' | 'student' | 'offer';
  brand: string;
  title: string;
  code: string | null;
  discount: string;
  category: string;
  description: string;
  eligibility?: string;
  sourceName: string;
  sourceUrl: string;
  accent: 'cyan' | 'magenta' | 'yellow';
}

interface GroundingSource {
  title: string;
  uri: string;
}

const ACCENT_STYLE = {
  cyan: 'border-teal-600/35 bg-teal-600/10 text-teal-800 dark:border-[#19F0E0]/35 dark:bg-[#19F0E0]/10 dark:text-[#19F0E0]',
  magenta:
    'border-pink-600/35 bg-pink-600/10 text-pink-800 dark:border-[#FF1FD0]/35 dark:bg-[#FF1FD0]/10 dark:text-[#FF1FD0]',
  yellow:
    'border-amber-600/35 bg-amber-500/12 text-amber-800 dark:border-[#F8F81A]/35 dark:bg-[#F8F81A]/10 dark:text-[#F8F81A]',
};

export function LiveDealsSection() {
  const [deals, setDeals] = useState<LiveDealItem[]>(
    (dailySnapshot.deals as LiveDealItem[]) || [],
  );
  const [updatedAt, setUpdatedAt] = useState<string>(dailySnapshot.updatedAt || '');
  const [groundingSources, setGroundingSources] = useState<GroundingSource[]>([]);
  const [sourceMode, setSourceMode] = useState<'snapshot' | 'live-search'>('snapshot');
  const [statusNote, setStatusNote] = useState<string>('');
  const [filter, setFilter] = useState<DealFilter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadLiveDeals = async (force = false) => {
    setRefreshing(true);
    if (force) setStatusNote('');
    try {
      const res = await fetch(`/api/live-deals${force ? '?refresh=1' : ''}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        updatedAt?: string;
        source?: 'snapshot' | 'live-search';
        geminiConfigured?: boolean;
        groundingSources?: GroundingSource[];
        deals?: LiveDealItem[];
      };
      if (Array.isArray(data.deals) && data.deals.length > 0) {
        setDeals(data.deals);
        if (data.updatedAt) setUpdatedAt(data.updatedAt);
        if (data.source) setSourceMode(data.source);
        if (Array.isArray(data.groundingSources)) {
          setGroundingSources(data.groundingSources);
        }
        if (force && data.geminiConfigured === false) {
          setStatusNote(
            'Showing verified daily portal drops. Add GEMINI_API_KEY in server secrets for real-time Gemini web sync.',
          );
        }
      }
    } catch {
      // Keep bundled daily snapshot
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadLiveDeals(false);
  }, []);

  const counts = useMemo(
    () => ({
      all: deals.length,
      coupon: deals.filter((d) => d.dealType === 'coupon').length,
      student: deals.filter((d) => d.dealType === 'student').length,
      offer: deals.filter((d) => d.dealType === 'offer').length,
    }),
    [deals],
  );

  const visible = useMemo(() => {
    if (filter === 'all') return deals;
    return deals.filter((d) => d.dealType === filter);
  }, [deals, filter]);

  const handleCopy = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const tabs: Array<{ id: DealFilter; label: string }> = [
    { id: 'all', label: `All Live Drops (${counts.all})` },
    { id: 'coupon', label: `Promo Codes (${counts.coupon})` },
    { id: 'student', label: `Student Deals (${counts.student})` },
    { id: 'offer', label: `Brand Offers (${counts.offer})` },
  ];

  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-10 pb-4 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-[#19F0E0]">
            <Sparkles className="h-4 w-4" />
            <span>
              {sourceMode === 'live-search'
                ? 'Gemini Live Radar · Web Grounded Coupons & Student Deals'
                : 'Auto-Synced Daily Radar · Live Coupons & Student Deals'}
            </span>
          </div>
          <h2 className="font-display heading-milk mt-1 text-3xl sm:text-4xl">
            Live Coupons, Student Deals &amp; Drops
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-[#F4F1EA]/70">
            Active brand promo codes, verified student discounts, and bank offers
            {updatedAt ? ` · Updated ${new Date(updatedAt).toLocaleDateString('en-IN')}` : ''}.
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => loadLiveDeals(true)}
          className="liquid-glass inline-flex min-h-[40px] shrink-0 items-center gap-2 self-start rounded-full px-4 py-1.5 text-xs font-semibold text-teal-800 transition-colors hover:border-teal-600/60 disabled:opacity-50 sm:self-auto dark:text-[#19F0E0] dark:hover:border-[#19F0E0]/60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Syncing live deals…' : 'Sync fresh deals'}
        </button>
      </div>

      {statusNote && (
        <p className="mt-3 text-xs text-amber-700 dark:text-[#F8F81A]/85">{statusNote}</p>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[38px] rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
              filter === tab.id
                ? 'border-teal-700 bg-teal-600/12 text-teal-800 dark:border-[#19F0E0] dark:bg-[#19F0E0]/15 dark:text-[#19F0E0]'
                : 'border-slate-900/12 bg-slate-900/5 text-slate-700 hover:bg-slate-900/10 dark:border-white/15 dark:bg-white/5 dark:text-[#F4F1EA]/75 dark:hover:bg-white/10'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((deal) => (
          <article
            key={deal.id}
            className="liquid-glass flex flex-col justify-between rounded-2xl p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    ACCENT_STYLE[deal.accent] || ACCENT_STYLE.cyan
                  }`}
                >
                  <BrandLogo brand={deal.brand} size="xs" />
                  {deal.brand}
                </span>
                <span className="text-[11px] font-semibold text-amber-700 dark:text-[#F8F81A]">
                  {deal.discount}
                </span>
              </div>
              <h3 className="mt-3 text-base font-semibold leading-snug text-slate-900 dark:text-[#F4F1EA]">
                {deal.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-[#F4F1EA]/70">
                {deal.description}
              </p>
              {deal.eligibility && (
                <p className="mt-2 text-[11px] font-medium text-teal-700 dark:text-[#19F0E0]/85">
                  Eligibility: {deal.eligibility}
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-900/10 pt-3 dark:border-white/10">
              {deal.code ? (
                <button
                  type="button"
                  onClick={() => handleCopy(deal.id, deal.code!)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 font-mono-code text-xs font-bold text-white hover:opacity-90 dark:bg-[#19F0E0] dark:text-black"
                >
                  {copiedId === deal.id ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      {deal.code}
                    </>
                  )}
                </button>
              ) : (
                <span className="text-[11px] text-slate-500 dark:text-[#F4F1EA]/55">
                  Official portal · Direct link
                </span>
              )}

              <a
                href={deal.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-900/12 bg-slate-900/5 px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-teal-700/50 hover:text-teal-800 dark:border-white/15 dark:bg-white/5 dark:text-[#F4F1EA] dark:hover:border-[#19F0E0]/50 dark:hover:text-[#19F0E0]"
              >
                {deal.sourceName}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </article>
        ))}
      </div>

      {groundingSources.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-[#F4F1EA]/60">
          <span>Verified sources:</span>
          {groundingSources.map((src) => (
            <a
              key={src.uri}
              href={src.uri}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-slate-900/10 px-2.5 py-1 hover:border-teal-700/50 hover:text-teal-800 dark:border-white/15 dark:hover:border-[#19F0E0]/50 dark:hover:text-[#19F0E0]"
            >
              {src.title}
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
