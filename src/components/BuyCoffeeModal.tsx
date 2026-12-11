import { Check, Coffee, Copy, Download, Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchPublicConfig } from '../lib/api';
import { Modal } from './Modal';

interface BuyCoffeeModalProps {
  open: boolean;
  onClose: () => void;
}

const DEFAULT_UPI_ID = 'gaurav1012viper@okicici';

export function BuyCoffeeModal({ open, onClose }: BuyCoffeeModalProps) {
  const [upiId, setUpiId] = useState(DEFAULT_UPI_ID);
  const [imgError, setImgError] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetchPublicConfig()
      .then((cfg) => {
        if (cfg.upiId && cfg.upiId !== 'coupondukaan@upi') {
          setUpiId(cfg.upiId);
        }
      })
      .catch(() => {});
  }, [open]);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard permission is unavailable
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Buy Me a Coffee"
      subtitle="100% optional. Coupon.Dukaan is always free for everyone."
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col items-center text-center">
        <div className="flex items-center gap-2 text-sm text-[#F4F1EA]/90">
          <Coffee className="h-4 w-4 text-[#F8F81A]" />
          <span>Saved ₹50 on frames or dinner? Fuel the servers with a chai or coffee!</span>
        </div>

        {/* User's supplied UPI QR code */}
        <div className="mt-5 w-full max-w-[260px] overflow-hidden rounded-2xl border border-white/15 bg-[#121214] p-3 shadow-xl">
          {!imgError ? (
            <img
              src="/assets/aistudio/image_42a7b7bf.png"
              alt="UPI QR code — Scan to pay with any UPI app"
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgError(true)}
              className="mx-auto h-auto w-full rounded-xl object-contain"
            />
          ) : (
            <div className="flex aspect-square flex-col items-center justify-center rounded-xl bg-white/5 p-4 text-xs text-[#F4F1EA]/70">
              <Heart className="mb-2 h-7 w-7 text-[#FF1FD0]" />
              <p>UPI ID: {upiId}</p>
            </div>
          )}
        </div>

        {/* Copy UPI ID + Save QR for phone & tablet users */}
        <div className="mt-4 flex w-full flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={handleCopyUpi}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#19F0E0] via-[#F8F81A] to-[#FF5A1F] px-4 py-2.5 text-sm font-bold text-black shadow-lg transition-transform active:scale-95"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'UPI ID Copied!' : `Copy ${upiId}`}
          </button>

          <a
            href="/assets/aistudio/image_42a7b7bf.png"
            download="coupondukaan-upi-qr.png"
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#F4F1EA] transition-colors hover:bg-white/10 active:scale-95"
          >
            <Download className="h-4 w-4" />
            Save QR
          </a>
        </div>

        <p className="mt-4 text-xs text-[#F4F1EA]/55">
          Thank you for keeping unused coupons alive in the community.
        </p>
      </div>
    </Modal>
  );
}
