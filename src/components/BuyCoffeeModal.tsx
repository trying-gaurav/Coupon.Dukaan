import { Coffee, Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchPublicConfig } from '../lib/api';
import { Modal } from './Modal';

interface BuyCoffeeModalProps {
  open: boolean;
  onClose: () => void;
}

export function BuyCoffeeModal({ open, onClose }: BuyCoffeeModalProps) {
  const [upiId, setUpiId] = useState('coupondukaan@upi');
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetchPublicConfig()
      .then((cfg) => {
        setUpiId(cfg.upiId);
      })
      .catch(() => {});
  }, [open]);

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

        <p className="mt-4 text-xs text-[#F4F1EA]/55">
          Thank you for keeping unused coupons alive in the community.
        </p>
      </div>
    </Modal>
  );
}
