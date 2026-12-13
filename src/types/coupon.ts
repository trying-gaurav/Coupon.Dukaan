
export type CouponCategory =
  | 'Fashion'
  | 'Food'
  | 'Eyewear'
  | 'Travel'
  | 'Recharge'
  | 'Electronics'
  | 'Groceries'
  | 'Other';

export type CouponPlatform = 'GPay' | 'PhonePe' | 'Paytm' | 'Brand app' | 'Other';

export type CouponStatus = 'pending' | 'approved' | 'rejected' | 'expired';

export type SortOption = 'newest' | 'expiring' | 'most_worked';

export type ExpiryFilter = 'all' | '24h' | '7d' | '30d';

export interface Profile {
  id: string;
  name: string;
  email?: string;
  avatar: string;
  points: number;
  role: 'user' | 'admin';
  couponsShared: number;
}

export interface Coupon {
  id: string;
  userId: string;
  authorName: string;
  authorAvatar?: string;
  brand: string;
  category: CouponCategory;
  platform: CouponPlatform;
  code: string;
  description: string;
  expiryDate: string; // ISO date string
  minOrder?: string;
  terms?: string;
  status: CouponStatus;
  workedCount: number;
  failedCount: number;
  createdAt: string;
  userVote?: 1 | -1 | null;
}

export interface CouponReport {
  id: string;
  couponId: string;
  couponBrand: string;
  couponCode: string;
  userId: string;
  reporterName: string;
  reason: 'Spam' | 'Fake or invalid' | 'Personal data' | 'Inappropriate';
  details?: string;
  createdAt: string;
  resolved: boolean;
}

export const POINTS_PER_SUBMISSION = 5;
export const POINTS_PER_WORKED_VOTE = 10;

export function calculateCouponPoints(
  coupon: Pick<Coupon, 'status' | 'workedCount'>,
): number {
  if (coupon.status === 'rejected') return 0;
  const communityWorkedVotes = Math.max(0, (coupon.workedCount || 0) - 1);
  return POINTS_PER_SUBMISSION + communityWorkedVotes * POINTS_PER_WORKED_VOTE;
}

export const CATEGORIES: CouponCategory[] = [
  'Food',
  'Eyewear',
  'Fashion',
  'Travel',
  'Recharge',
  'Groceries',
  'Electronics',
  'Other',
];

export const PLATFORMS: CouponPlatform[] = ['GPay', 'PhonePe', 'Paytm', 'Brand app', 'Other'];

export const POPULAR_BRANDS = [
  'Lenskart',
  'Zomato',
  'Swiggy',
  'Myntra',
  'Ajio',
  'Nykaa',
  'Zepto',
  'Blinkit',
  'BigBasket',
  'BookMyShow',
  'MakeMyTrip',
  'Ixigo',
  'Uber',
  'boAt',
  'Croma',
  'Domino’s',
  'Amazon Pay',
  'Flipkart',
  'Airtel',
  'Jio',
  'Mamaearth',
  'Klook',
  'Decathlon',
  'Puma',
] as const;

export const BRAND_CONFIG = {
  appName: 'Coupon.Dukaan',
  tagline: "Don't waste it. Share it.",
  disclaimer:
    'Coupon.Dukaan is not affiliated with any brand. Coupons are shared by users and are not guaranteed. Never share your UPI PIN, OTP, passwords, or card details.',
};
