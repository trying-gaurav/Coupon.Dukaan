import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import React, { useState } from 'react';
import { reportCoupon } from '../lib/api';
import { Coupon } from '../types/coupon';
import { Modal } from './Modal';

interface ReportModalProps {
  coupon: Coupon | null;
  onClose: () => void;
}

const REASONS = ['Fake or invalid', 'Spam', 'Personal data', 'Inappropriate'] as const;

export function ReportModal({ coupon, onClose }: ReportModalProps) {
  const [reason, setReason] = useState<(typeof REASONS)[number]>('Fake or invalid');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupon) return;
    setSubmitting(true);
    setError('');
    try {
      await reportCoupon(coupon.id, { reason, details });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send report.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setDone(false);
    setDetails('');
    setError('');
    onClose();
  };

  return (
    <Modal
      open={Boolean(coupon)}
      onClose={resetAndClose}
      title="Report Coupon"
      subtitle={coupon ? `${coupon.brand} · ${coupon.platform}` : undefined}
      maxWidthClass="max-w-md"
    >
      {done ? (
        <div className="py-6 text-center">
          <CheckCircle2 className="mx-auto h-11 w-11 text-[#19F0E0]" />
          <p className="mt-3 text-base font-semibold text-[#F4F1EA]">
            Report sent to moderators
          </p>
          <p className="mt-1 text-xs text-[#F4F1EA]/70">
            Thanks for keeping Coupon.Dukaan clean and trustworthy.
          </p>
          <button
            type="button"
            onClick={resetAndClose}
            className="mt-6 min-h-[44px] rounded-xl bg-white/15 px-6 py-2.5 text-sm font-medium text-[#F4F1EA] hover:bg-white/20"
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-[#FF5A1F]/30 bg-[#FF5A1F]/10 p-3 text-xs text-[#F4F1EA]/85">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5A1F]" />
            <span>
              Flagging sends this listing straight to the moderation review queue.
            </span>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium text-[#F4F1EA]/80">
              What&apos;s wrong with this coupon?
            </legend>
            <div className="grid grid-cols-2 gap-2 pt-1">
              {REASONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setReason(item)}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                    reason === item
                      ? 'border-[#19F0E0]/70 bg-[#19F0E0]/15 text-[#19F0E0]'
                      : 'border-white/10 bg-white/5 text-[#F4F1EA]/80 hover:border-white/25'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="report-details"
              className="block text-xs font-medium text-[#F4F1EA]/80"
            >
              Notes (optional)
            </label>
            <textarea
              id="report-details"
              rows={3}
              maxLength={240}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="e.g. Expired early or requires specific bank card"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#F4F1EA]/40"
            />
          </div>

          {error && <p className="text-xs text-[#E8163C]">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={resetAndClose}
              className="min-h-[44px] rounded-xl border border-white/15 px-4 py-2 text-sm text-[#F4F1EA]/80 hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] rounded-xl bg-[#E8163C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#E8163C]/90 disabled:opacity-60"
            >
              {submitting ? 'Sending…' : 'Submit report'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
