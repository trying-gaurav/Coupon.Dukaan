import { Coffee, ExternalLink, Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchPublicConfig } from '../lib/api';
import { Modal } from './Modal';

interface BuyCoffeeModalProps {
  open: boolean;
  onClose: () => void;
}

const DEFAULT_UPI_ID = 'gaurav1012viper@okicici';
const DEFAULT_UPI_NAME = 'Coupon.Dukaan';

export function BuyCoffeeModal({ open, onClose }: BuyCoffeeModalProps) {
  const [upiId, setUpiId] = useState(DEFAULT_UPI_ID);
  const [upiName, setUpiName] = useState(DEFAULT_UPI_NAME);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetchPublicConfig()
      .then((cfg) => {
        if (cfg.upiId && cfg.upiId !== 'coupondukaan@upi') {
          setUpiId(cfg.upiId);
        }
        if (cfg.upiName) {
          setUpiName(cfg.upiName);
        }
      })
      .catch(() => {});
  }, [open]);

  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(upiId).replace(/%40/g, '@')}&pn=${encodeURIComponent(
    upiName,
  )}&tn=${encodeURIComponent('Buy me a coffee - Coupon.Dukaan')}&cu=INR`;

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

        {/* Phone & tablet UPI deep link button */}
        <div className="mt-4 w-full lg:hidden">
          <a
            href={upiDeepLink}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#19F0E0] via-[#F8F81A] to-[#FF5A1F] px-5 py-3 text-sm font-bold text-black shadow-lg transition-transform active:scale-95"
          >
            Pay via UPI app
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>

        <p className="mt-4 text-xs text-[#F4F1EA]/55">
          Thank you for keeping unused coupons alive in the community.
        </p>
      </div>
    </Modal>
  );
}
