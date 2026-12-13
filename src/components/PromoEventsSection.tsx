import { ChevronDown, ChevronUp, ExternalLink, Smartphone } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PROMO_EVENTS, PROMO_GROUPS, PromoGroup } from '../data/promoEvents';
import { BrandLogo } from './BrandLogo';

const ACCENT_MAP = {
  cyan: 'border-teal-600/35 bg-teal-600/10 text-teal-800 dark:text-[#19F0E0] dark:border-[#19F0E0]/35 dark:bg-[#19F0E0]/10',
  magenta:
    'border-pink-600/35 bg-pink-600/10 text-pink-800 dark:text-[#FF1FD0] dark:border-[#FF1FD0]/35 dark:bg-[#FF1FD0]/10',
  yellow:
    'border-amber-600/35 bg-amber-500/12 text-amber-800 dark:text-[#F8F81A] dark:border-[#F8F81A]/35 dark:bg-[#F8F81A]/10',
};

export function PromoEventsSection() {
  const [selectedGroup, setSelectedGroup] = useState<'All' | PromoGroup>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const visibleEvents = useMemo(() => {
    if (selectedGroup === 'All') return PROMO_EVENTS;
    return PROMO_EVENTS.filter((e) => e.group === selectedGroup);
  }, [selectedGroup]);

  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-8 pb-4 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-[#19F0E0]">
            <Smartphone className="h-4 w-4" />
            <span>SIM &amp; Brand Promotional Events</span>
          </div>
          <h2 className="font-display heading-milk mt-1 text-3xl sm:text-4xl">
            Free Telecom &amp; Brand Drops
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-[#F4F1EA]/70">
            Ongoing freebies from Jio, Airtel, Vi, BSNL, and major brand promotions—no single-use code required.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {PROMO_GROUPS.map((group) => {
            const active = selectedGroup === group;
            return (
              <button
                key={group}
                type="button"
                onClick={() => setSelectedGroup(group)}
                className={`min-h-[38px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-teal-700 bg-teal-700 text-white dark:border-[#19F0E0] dark:bg-[#19F0E0] dark:text-black'
                    : 'border-slate-900/12 bg-slate-900/5 text-slate-700 hover:border-slate-900/30 hover:text-slate-950 dark:border-white/15 dark:bg-white/5 dark:text-[#F4F1EA]/80 dark:hover:border-white/30 dark:hover:text-white'
                }`}
              >
                {group}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleEvents.map((ev) => {
          const isOpen = expandedId === ev.id;
          return (
            <article
              key={ev.id}
              className="liquid-glass flex flex-col justify-between rounded-2xl p-5 transition-colors hover:border-slate-900/25 dark:hover:border-white/30"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${ACCENT_MAP[ev.badgeColor]}`}
                  >
                    <BrandLogo brand={ev.provider} size="xs" />
                    {ev.provider}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-[#F4F1EA]/55">
                    {ev.group}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-[#F4F1EA]">
                  {ev.title}
                </h3>
                <p className="mt-1 text-sm font-semibold text-teal-700 dark:text-[#19F0E0]">
                  {ev.reward}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-[#F4F1EA]/70">
                  {ev.eligibility}
                </p>

                {isOpen && (
                  <ol className="mt-4 space-y-1.5 border-t border-slate-900/10 pt-3 text-xs text-slate-700 list-decimal list-inside dark:border-white/10 dark:text-[#F4F1EA]/85">
                    {ev.steps.map((step, i) => (
                      <li key={i} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-900/10 pt-3 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : ev.id)}
                  className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-pink-700 hover:text-pink-900 dark:text-[#F2C4CE] dark:hover:text-white"
                >
                  {isOpen ? (
                    <>
                      Hide steps <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      How to claim <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>

                <a
                  href={ev.claimUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-900/12 bg-slate-900/5 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-teal-700/50 hover:text-teal-800 dark:border-white/15 dark:bg-white/5 dark:text-[#F4F1EA] dark:hover:border-[#19F0E0]/60 dark:hover:text-[#19F0E0]"
                >
                  {ev.claimLabel}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
