import { Trophy } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchLeaderboard, LeaderboardEntry } from '../lib/api';

export function LeaderboardPage() {
  const { user } = useAuth();
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setLoading(true);
    fetchLeaderboard()
      .then(setLeaders)
      .catch(() => setLeaders([]))
      .finally(() => setLoading(false));
  }, [user?.id, user?.points, user?.couponsShared]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display heading-milk text-4xl sm:text-5xl">
            Community Leaderboard
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-[#F4F1EA]/70">
            Earn +5 points when you share a coupon and +10 points every time someone marks it as
            working.
          </p>
        </div>
      </div>

      <div className="liquid-glass mt-8 overflow-hidden rounded-3xl">
        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-900/10 dark:bg-white/10" />
            ))}
          </div>
        ) : leaders.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-600 dark:text-[#F4F1EA]/65">
            No contributors on the leaderboard yet. Share a coupon to claim #1!
          </div>
        ) : (
          <div className="divide-y divide-slate-900/10 dark:divide-white/10">
            {leaders.map((person, index) => {
              const rank = index + 1;
              const isCurrentUser =
                Boolean(user) &&
                (person.id === user?.id ||
                  (Boolean(user?.name) &&
                    person.name.toLowerCase() === user?.name.toLowerCase()));
              const displayName = person.name?.trim() || 'Community Member';
              const rankColor =
                rank === 1
                  ? 'text-amber-600 dark:text-[#F8F81A]'
                  : rank === 2
                    ? 'text-teal-700 dark:text-[#19F0E0]'
                    : rank === 3
                      ? 'text-pink-700 dark:text-[#FF1FD0]'
                      : 'text-slate-500 dark:text-[#F4F1EA]/60';
              return (
                <motion.div
                  key={person.id}
                  initial={prefersReducedMotion ? false : { opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.3,
                    delay: Math.min(index * 0.05, 0.35),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`flex items-center justify-between gap-4 px-5 py-4 transition-colors sm:px-6 ${
                    isCurrentUser
                      ? 'bg-teal-600/10 dark:bg-[#19F0E0]/[0.07]'
                      : 'hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <span className={`w-7 shrink-0 text-center text-base font-bold tabular-nums ${rankColor}`}>
                      {rank <= 3 ? <Trophy className="mx-auto h-5 w-5" /> : `#${rank}`}
                    </span>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-900/15 bg-slate-900/5 text-xs font-bold text-slate-900 dark:border-white/15 dark:bg-white/10 dark:text-[#F4F1EA]">
                      {person.avatar || displayName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">
                          {displayName}
                        </p>
                        {isCurrentUser && (
                          <span className="shrink-0 rounded-full border border-teal-700/40 bg-teal-600/15 px-2 py-0.5 text-[10px] font-semibold text-teal-800 dark:border-[#19F0E0]/40 dark:bg-[#19F0E0]/15 dark:text-[#19F0E0]">
                            You
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 tabular-nums dark:text-[#F4F1EA]/60">
                        {person.couponsShared} {person.couponsShared === 1 ? 'coupon' : 'coupons'} shared
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="text-base font-bold tabular-nums text-teal-700 dark:text-[#19F0E0]">
                      {person.points}
                    </span>
                    <span className="ml-1 text-xs text-slate-500 dark:text-[#F4F1EA]/60">pts</span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
