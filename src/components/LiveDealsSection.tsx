import { Check, Copy, ExternalLink, GraduationCap, RefreshCw, Sparkles, Tag } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import dailySnapshot from '../data/dailyDeals.json';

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

const ACCENT_STYLE = {
  cyan: 'border-[#19F0E0]/35 bg-[#19F0E0]/10 text-[#19F0E0]',
  magenta: 'border-[#FF1FD0]/35 bg-[#FF1FD0]/10 text-[#FF1FD0]',
  yellow: 'border-[#F8F81A]/35 bg-[#F8F81A]/10 text-[#F8F81A]',
};

export function LiveDealsSection() {
  const [deals, setDeals] = useState<LiveDealItem[]>(
    (dailySnapshot.deals as LiveDealItem[]) || [],
  );
  const [updatedAt, setUpdatedAt] = useState<string>(dailySnapshot.updatedAt || '');
  const [filter, setFilter] = useState<DealFilter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadLiveDeals = async (force = false) => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/live-deals${force ? '?refresh=1' : ''}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        updatedAt?: string;
        deals?: LiveDealItem[];
      };
      if (Array.isArray(data.deals) && data.deals.length > 0) {
        setDeals(data.deals);
        if (data.updatedAt) setUpdatedAt(data.updatedAt);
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
    { id: 'all', label: 'All Live Drops' },
    { id: 'student', label: 'Student Deals' },
    { id: 'coupon', label: 'Promo Codes' },
    { id: 'offer', label: 'Brand Offers' },
  ];

  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-10 pb-4 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#19F0E0]">
            <Sparkles className="h-4 w-4" />
            <span>Auto-Synced Daily Radar · Live Web Verified</span>
          </div>
          <h2 className="font-display heading-milk mt-1 text-3xl sm:text-4xl">
            Today&apos;s Student Deals &amp; Live Drops
          </h2>
          <p className="mt-1 text-sm text-[#F4F1EA]/70">
            Automatically refreshed from live verified brand &amp; education portals
            {updatedAt ? ` · Updated ${new Date(updatedAt).toLocaleDateString('en-IN')}` : ''}.
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => loadLiveDeals(true)}
          className="liquid-glass inline-flex min-h-[40px] shrink-0 items-center gap-2 self-start rounded-full px-4 py-1.5 text-xs font-semibold text-[#19F0E0] transition-colors hover:border-[#19F0E0]/60 disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Syncing live deals…' : 'Sync fresh deals'}
        </button>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[38px] rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
              filter === tab.id
                ? 'border-[#19F0E0] bg-[#19F0E0]/15 text-[#19F0E0]'
                : 'border-white/15 bg-white/5 text-[#F4F1EA]/75 hover:bg-white/10'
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
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    ACCENT_STYLE[deal.accent] || ACCENT_STYLE.cyan
                  }`}
                >
                  {deal.dealType === 'student' ? (
                    <GraduationCap className="h-3 w-3" />
                  ) : (
                    <Tag className="h-3 w-3" />
                  )}
                  {deal.brand}
                </span>
                <span className="text-[11px] font-medium text-[#F8F81A]">
                  {deal.discount}
                </span>
              </div>

              <h3 className="mt-3 text-base font-semibold leading-snug text-[#F4F1EA]">
                {deal.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#F4F1EA]/70">
                {deal.description}
              </p>
              {deal.eligibility && (
                <p className="mt-2 text-[11px] text-[#19F0E0]/85">
                  Eligibility: {deal.eligibility}
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
              {deal.code ? (
                <button
                  type="button"
                  onClick={() => handleCopy(deal.id, deal.code!)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#19F0E0] px-3 py-1.5 font-mono-code text-xs font-bold text-black hover:opacity-90"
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
                <span className="text-[11px] text-[#F4F1EA]/55">
                  No code needed · Direct link
                </span>
              )}

              <a
                href={deal.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#F4F1EA] hover:border-[#19F0E0]/50 hover:text-[#19F0E0]"
              >
                {deal.sourceName}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
