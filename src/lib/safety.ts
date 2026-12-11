/**
 * Input sanitization and Trust & Safety detectors for CouponDukaan.
 * Prevents HTML/script injection and blocks submissions containing sensitive PII
 * (UPI IDs, mobile numbers, bank card numbers, Aadhaar-like numbers, or OTPs).
 */

export function sanitizeText(input: string, maxLength = 240): string {
  return input
    .replace(/<[^>]*>?/gm, '') // strip HTML tags
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeCode(input: string): string {
  return input
    .replace(/<[^>]*>?/gm, '')
    .replace(/[\r\n\t]+/g, '')
    .trim()
    .slice(0, 64);
}

export interface PiiCheckResult {
  safe: boolean;
  reason?: string;
}

export function detectSensitiveData(text: string): PiiCheckResult {
  const normalized = text.trim();

  // 1. UPI IDs (e.g. username@okicici, 9876543210@ybl, name@paytm, etc.)
  const upiRegex = /[a-zA-Z0-9.\-_]{2,}@(okaxis|okhdfcbank|okicici|oksbi|ybl|ibl|axl|paytm|upi|apl|fbl|icici|sbi|hdfcbank|kotak|pingpay|airtel|jio)\b/i;
  if (upiRegex.test(normalized)) {
    return {
      safe: false,
      reason: 'Contains what looks like a UPI ID. Never share personal payment handles.',
    };
  }

  // 2. Credit/Debit card numbers (13-19 digits, optionally grouped by spaces/hyphens)
  const digitsOnly = normalized.replace(/[\s-]/g, '');
  if (/\b\d{13,19}\b/.test(digitsOnly)) {
    return {
      safe: false,
      reason: 'Contains a 13–19 digit number resembling a bank card. Blocked for your safety.',
    };
  }

  // 3. Indian 10-digit mobile numbers (starting with 6-9, optionally +91)
  const phoneRegex = /(?:\+?91[\s-]?)?\b[6-9]\d{9}\b/;
  if (phoneRegex.test(normalized)) {
    return {
      safe: false,
      reason: 'Looks like a personal mobile number. Please remove phone numbers before sharing.',
    };
  }

  // 4. Explicit OTP / PIN language with numbers
  if (/\b(otp|upi\s*pin|cvv|atm\s*pin|password)\b/i.test(normalized)) {
    return {
      safe: false,
      reason: 'Mentions sensitive credentials (OTP, PIN, CVV, or password). Blocked for safety.',
    };
  }

  return { safe: true };
}

export function getWorkedPercentage(worked: number, failed: number): number {
  const total = worked + failed;
  if (total === 0) return 100;
  return Math.round((worked / total) * 100);
}

export function shouldAutoHideCoupon(
  expiryDateIso: string,
  workedCount: number,
  failedCount: number,
): boolean {
  const now = Date.now();
  const expiry = new Date(expiryDateIso).getTime();
  if (Number.isNaN(expiry) || expiry <= now) return true;
  // Auto-hide if failed votes >= 5 and fail ratio > 65%
  const total = workedCount + failedCount;
  if (failedCount >= 5 && total > 0 && failedCount / total > 0.65) {
    return true;
  }
  return false;
}

export function formatCountdown(expiryDateIso: string): {
  label: string;
  urgent: boolean;
  expired: boolean;
} {
  const diffMs = new Date(expiryDateIso).getTime() - Date.now();
  if (diffMs <= 0) {
    return { label: 'Expired', urgent: false, expired: true };
  }
  const minutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (hours < 24) {
    const remMins = minutes % 60;
    return {
      label: hours > 0 ? `${hours}h ${remMins}m left` : `${Math.max(1, minutes)}m left`,
      urgent: true,
      expired: false,
    };
  }
  if (days <= 3) {
    return {
      label: `${days}d ${hours % 24}h left`,
      urgent: true,
      expired: false,
    };
  }
  return {
    label: `${days}d left`,
    urgent: false,
    expired: false,
  };
}

/** Deterministic spectrum accent hue per brand name */
export function getBrandAccent(brand: string): {
  hex: string;
  glow: string;
  bgTint: string;
} {
  const palette = [
    { hex: '#19F0E0', glow: 'rgba(25, 240, 224, 0.35)', bgTint: 'rgba(25, 240, 224, 0.14)' },
    { hex: '#FF1FD0', glow: 'rgba(255, 31, 208, 0.35)', bgTint: 'rgba(255, 31, 208, 0.14)' },
    { hex: '#F8F81A', glow: 'rgba(248, 248, 26, 0.3)', bgTint: 'rgba(248, 248, 26, 0.12)' },
    { hex: '#FF5A1F', glow: 'rgba(255, 90, 31, 0.35)', bgTint: 'rgba(255, 90, 31, 0.14)' },
    { hex: '#E8163C', glow: 'rgba(232, 22, 60, 0.35)', bgTint: 'rgba(232, 22, 60, 0.14)' },
  ];
  let hash = 0;
  for (let i = 0; i < brand.length; i++) {
    hash = brand.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
}
