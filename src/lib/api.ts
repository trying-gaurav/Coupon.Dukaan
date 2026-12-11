import { Coupon, CouponReport, ExpiryFilter, Profile, SortOption } from '../types/coupon';
import {
  fetchCouponsFromFirestore,
  syncCouponToFirestore,
  syncReportToFirestore,
  syncVoteToFirestore,
} from './firestoreSync';

const SESSION_KEY_STORAGE = 'cd_session_id';
const USER_STORAGE = 'cd_user_profile';
const ADMIN_PASSCODE_STORAGE = 'cd_admin_passcode';

export function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  let id = localStorage.getItem(SESSION_KEY_STORAGE);
  if (!id) {
    id = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(SESSION_KEY_STORAGE, id);
  }
  return id;
}

export function getStoredUser(): Profile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_STORAGE);
    return raw ? (JSON.parse(raw) as Profile) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(profile: Profile | null): void {
  if (typeof window === 'undefined') return;
  if (!profile) {
    localStorage.removeItem(USER_STORAGE);
  } else {
    localStorage.setItem(USER_STORAGE, JSON.stringify(profile));
  }
}

function buildHeaders(extra?: Record<string, string>): HeadersInit {
  const user = getStoredUser();
  const adminPasscode =
    typeof window !== 'undefined' ? sessionStorage.getItem(ADMIN_PASSCODE_STORAGE) || '' : '';
  return {
    'Content-Type': 'application/json',
    'x-session-id': getOrCreateSessionId(),
    ...(user?.id ? { 'x-user-id': user.id } : {}),
    ...(user?.email ? { 'x-user-email': user.email } : {}),
    ...(adminPasscode ? { 'x-admin-passcode': adminPasscode } : {}),
    ...extra,
  };
}

export interface FetchCouponsParams {
  q?: string;
  category?: string;
  platform?: string;
  expiry?: ExpiryFilter;
  sort?: SortOption;
}

export async function fetchCoupons(params: FetchCouponsParams = {}): Promise<Coupon[]> {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.category && params.category !== 'All') sp.set('category', params.category);
  if (params.platform && params.platform !== 'All') sp.set('platform', params.platform);
  if (params.expiry && params.expiry !== 'all') sp.set('expiry', params.expiry);
  if (params.sort) sp.set('sort', params.sort);

  const [res, firestoreCoupons] = await Promise.all([
    fetch(`/api/coupons?${sp.toString()}`, { headers: buildHeaders() }),
    !params.q && !params.category && !params.platform
      ? fetchCouponsFromFirestore()
      : Promise.resolve([] as Coupon[]),
  ]);

  if (!res.ok) throw new Error('Unable to load coupons right now.');
  const data = (await res.json()) as { coupons: Coupon[] };
  if (firestoreCoupons.length === 0) return data.coupons;

  const existingIds = new Set(data.coupons.map((c) => c.id));
  const extra = firestoreCoupons.filter((c) => !existingIds.has(c.id));
  return [...extra, ...data.coupons];
}

export async function fetchCouponById(id: string): Promise<Coupon> {
  const res = await fetch(`/api/coupons/${encodeURIComponent(id)}`, {
    headers: buildHeaders(),
  });
  if (!res.ok) throw new Error('Coupon not found.');
  const data = (await res.json()) as { coupon: Coupon };
  return data.coupon;
}

export async function signInSession(payload: {
  id?: string;
  name: string;
  email: string;
}): Promise<Profile> {
  const res = await fetch('/api/auth/session', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Sign-in failed.');
  setStoredUser(data.profile);
  return data.profile as Profile;
}

export async function submitCoupon(payload: {
  code: string;
  brand: string;
  category: string;
  platform: string;
  description: string;
  expiryDate: string;
  minOrder?: string;
  terms?: string;
}): Promise<{ coupon: Coupon; profile: Profile }> {
  const res = await fetch('/api/coupons', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not submit coupon.');
  if (data.profile) setStoredUser(data.profile);
  if (data.coupon) {
    void syncCouponToFirestore(data.coupon as Coupon);
  }
  return data;
}

export async function voteCoupon(id: string, value: 1 | -1): Promise<Coupon> {
  const res = await fetch(`/api/coupons/${encodeURIComponent(id)}/vote`, {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({ value }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Unable to save vote.');
  void syncVoteToFirestore(id, value);
  return data.coupon;
}

export async function reportCoupon(
  id: string,
  payload: {
    reason: 'Spam' | 'Fake or invalid' | 'Personal data' | 'Inappropriate';
    details?: string;
  },
): Promise<void> {
  const res = await fetch(`/api/coupons/${encodeURIComponent(id)}/report`, {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Unable to submit report.');
  void syncReportToFirestore(id, payload.reason, payload.details);
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  avatar: string;
  points: number;
  couponsShared: number;
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const res = await fetch('/api/leaderboard', { headers: buildHeaders() });
  if (!res.ok) throw new Error('Unable to load leaderboard.');
  const data = (await res.json()) as { leaders: LeaderboardEntry[] };
  return data.leaders;
}

export async function fetchPublicConfig(): Promise<{
  upiId: string;
  upiName: string;
  supabaseConfigured: boolean;
}> {
  const res = await fetch('/api/config');
  if (!res.ok) {
    return {
      upiId: 'coupondukaan@upi',
      upiName: 'Coupon.Dukaan',
      supabaseConfigured: false,
    };
  }
  return res.json();
}

export async function verifyAdminPasscode(passcode: string): Promise<boolean> {
  const res = await fetch('/api/admin/verify', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({ passcode }),
  });
  if (res.ok) {
    sessionStorage.setItem(ADMIN_PASSCODE_STORAGE, passcode);
    return true;
  }
  return false;
}

export async function fetchAdminQueue(): Promise<{
  coupons: Coupon[];
  reports: CouponReport[];
}> {
  const res = await fetch('/api/admin/queue', { headers: buildHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Unauthorized');
  return data;
}

export async function updateAdminCouponStatus(
  id: string,
  status: 'pending' | 'approved' | 'rejected' | 'expired',
): Promise<Coupon> {
  const res = await fetch(`/api/admin/coupons/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: buildHeaders(),
    body: JSON.stringify({ status }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Update failed.');
  return data.coupon;
}

export async function deleteAdminCoupon(id: string): Promise<void> {
  const res = await fetch(`/api/admin/coupons/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: buildHeaders(),
  });
  if (!res.ok) throw new Error('Delete failed.');
}

export async function resolveAdminReport(id: string): Promise<void> {
  const res = await fetch(`/api/admin/reports/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: buildHeaders(),
    body: JSON.stringify({ resolved: true }),
  });
  if (!res.ok) throw new Error('Resolve failed.');
}

export interface ExtractedCouponData {
  code: string;
  brand: string;
  category: Coupon['category'];
  platform: Coupon['platform'];
  description: string;
  expiryDate: string;
  minOrder: string;
  terms: string;
}

export async function extractCouponFromScreenshot(
  imageBase64: string,
  mimeType: string,
): Promise<ExtractedCouponData> {
  const res = await fetch('/api/coupons/extract', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({ imageBase64, mimeType }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not scan screenshot.');
  return data.extracted as ExtractedCouponData;
}
