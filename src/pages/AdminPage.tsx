import { Check, Lock, ShieldCheck, Trash2, XCircle } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import {
  deleteAdminCoupon,
  fetchAdminQueue,
  resolveAdminReport,
  updateAdminCouponStatus,
  verifyAdminPasscode,
} from '../lib/api';
import { Coupon, CouponReport } from '../types/coupon';

export function AdminPage() {
  const [authorized, setAuthorized] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reports, setReports] = useState<CouponReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'expired'>(
    'all',
  );

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminQueue();
      setCoupons(data.coupons);
      setReports(data.reports);
      setAuthorized(true);
    } catch {
      setAuthorized(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const ok = await verifyAdminPasscode(passcode);
    if (!ok) {
      setAuthError('Invalid admin passcode. Default dev passcode is dukaan-admin-2026.');
      return;
    }
    await loadQueue();
  };

  const handleStatus = async (
    id: string,
    status: 'pending' | 'approved' | 'rejected' | 'expired',
  ) => {
    const updated = await updateAdminCouponStatus(id, status);
    setCoupons((prev) => prev.map((c) => (c.id === id ? updated : c)));
    setReports((prev) => prev.map((r) => (r.couponId === id ? { ...r, resolved: true } : r)));
  };

  const handleDelete = async (id: string) => {
    await deleteAdminCoupon(id);
    setCoupons((prev) => prev.filter((c) => c.id !== id));
    setReports((prev) => prev.filter((r) => r.couponId !== id));
  };

  const handleResolveReport = async (reportId: string) => {
    await resolveAdminReport(reportId);
    setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, resolved: true } : r)));
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12">
        <div className="liquid-glass h-64 animate-pulse rounded-3xl" />
      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="mx-auto max-w-md px-4 py-16">
        <div className="liquid-glass-strong rounded-3xl p-7 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#19F0E0]/15 text-[#19F0E0]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display heading-milk text-3xl">Moderator Access</h1>
          <p className="mt-1 text-xs text-[#F4F1EA]/70">
            Sign in with an admin Google account or enter the moderation passcode.
          </p>

          <form onSubmit={handleUnlock} className="mt-5 space-y-3 text-left">
            <label htmlFor="admin-passcode" className="block text-xs text-[#F4F1EA]/75">
              Admin passcode
            </label>
            <input
              id="admin-passcode"
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter passcode (dev: dukaan-admin-2026)"
              className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black/60 px-3.5 text-sm text-[#F4F1EA]"
            />
            {authError && <p className="text-xs text-[#E8163C]">{authError}</p>}
            <button
              type="submit"
              className="min-h-[44px] w-full rounded-xl bg-[#19F0E0] px-4 py-2.5 text-sm font-bold text-black"
            >
              Unlock queue
            </button>
          </form>
        </div>
      </main>
    );
  }

  const openReports = reports.filter((r) => !r.resolved);
  const visibleCoupons =
    filter === 'all' ? coupons : coupons.filter((c) => c.status === filter);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display heading-milk flex items-center gap-2 text-4xl">
            <ShieldCheck className="h-7 w-7 text-[#19F0E0]" />
            Moderation Queue
          </h1>
          <p className="mt-1 text-xs text-[#F4F1EA]/70 tabular-nums">
            {openReports.length} open reports · {coupons.filter((c) => c.status === 'pending').length}{' '}
            pending review · {coupons.length} total listings
          </p>
        </div>
      </div>

      {/* Flagged Reports */}
      <section className="mt-8">
        <h2 className="text-lg font-semibold text-[#F4F1EA]">Flagged Reports</h2>
        {openReports.length === 0 ? (
          <p className="mt-2 text-xs text-[#F4F1EA]/60">No unresolved reports right now.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {openReports.map((rep) => (
              <div
                key={rep.id}
                className="liquid-glass flex flex-col justify-between gap-3 rounded-2xl p-4"
              >
                <div>
                  <p className="text-sm font-semibold text-[#F4F1EA]">
                    {rep.couponBrand} ·{' '}
                    <span className="font-mono-code text-[#19F0E0]">{rep.couponCode}</span>
                  </p>
                  <p className="mt-1 text-xs text-[#E8163C]">
                    Reason: {rep.reason} · Reported by {rep.reporterName}
                  </p>
                  {rep.details && (
                    <p className="mt-1.5 text-xs text-[#F4F1EA]/75">{rep.details}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleStatus(rep.couponId, 'rejected')}
                    className="min-h-[36px] rounded-lg bg-[#E8163C]/20 px-3 py-1.5 text-xs font-medium text-[#E8163C] hover:bg-[#E8163C]/30"
                  >
                    Hide coupon
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolveReport(rep.id)}
                    className="min-h-[36px] rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-[#F4F1EA] hover:bg-white/20"
                  >
                    Dismiss report
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Coupon Moderation Table */}
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[#F4F1EA]">All Coupons</h2>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'pending', 'approved', 'rejected', 'expired'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`min-h-[36px] rounded-xl border px-3 py-1 text-xs font-medium capitalize ${
                  filter === tab
                    ? 'border-[#19F0E0]/70 bg-[#19F0E0]/20 text-[#19F0E0]'
                    : 'border-white/10 bg-white/5 text-[#F4F1EA]/75'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="liquid-glass mt-4 divide-y divide-white/10 overflow-hidden rounded-2xl">
          {visibleCoupons.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold text-[#F4F1EA]">{c.brand}</span>
                  <code className="font-mono-code text-xs text-[#19F0E0]">{c.code}</code>
                  <span className="text-xs text-[#F4F1EA]/55 capitalize">· {c.status}</span>
                </div>
                <p className="mt-0.5 truncate text-xs text-[#F4F1EA]/75">{c.description}</p>
                <p className="mt-0.5 text-[11px] text-[#F4F1EA]/50 tabular-nums">
                  {c.workedCount} worked · {c.failedCount} failed · By {c.authorName}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {c.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => handleStatus(c.id, 'approved')}
                    className="flex min-h-[36px] items-center gap-1 rounded-lg bg-[#19F0E0]/15 px-3 py-1.5 text-xs font-medium text-[#19F0E0] hover:bg-[#19F0E0]/25"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Approve
                  </button>
                )}
                {c.status !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => handleStatus(c.id, 'rejected')}
                    className="flex min-h-[36px] items-center gap-1 rounded-lg bg-[#FF5A1F]/15 px-3 py-1.5 text-xs font-medium text-[#FF5A1F] hover:bg-[#FF5A1F]/25"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  aria-label={`Delete ${c.brand} coupon`}
                  className="flex min-h-[36px] items-center gap-1 rounded-lg bg-[#E8163C]/15 px-3 py-1.5 text-xs font-medium text-[#E8163C] hover:bg-[#E8163C]/25"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
