import {
  calculateCouponPoints,
  Coupon,
  CouponReport,
  ExpiryFilter,
  Profile,
  SortOption,
} from '../types/coupon';
import {
  fetchCouponByIdFromFirestore,
  fetchCouponsFromFirestore,
  fetchProfilesFromFirestore,
  syncCouponToFirestore,
  syncReportToFirestore,
  syncVoteToFirestore,
} from './firestoreSync';

const SESSION_KEY_STORAGE = 'cd_session_id';
const USER_STORAGE = 'cd_user_profile';
const LOCAL_COUPONS_STORAGE = 'cd_local_coupons';
const ADMIN_PASSCODE_STORAGE = 'cd_admin_passcode';

const couponMemoryCache = new Map<string, Coupon>();

function cacheCouponsInMemory(list: Coupon[]): void {
  for (const c of list) {
    if (!c?.id) continue;
    const prev = couponMemoryCache.get(c.id);
    if (!prev || c.workedCount + c.failedCount >= prev.workedCount + prev.failedCount) {
      couponMemoryCache.set(c.id, c);
    }
  }
}

function getLocalCoupons(): Coupon[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_COUPONS_STORAGE);
    const parsed = raw ? (JSON.parse(raw) as Coupon[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalCoupon(coupon: Coupon): void {
  if (typeof window === 'undefined' || !coupon?.id) return;
  try {
    const existing = getLocalCoupons().filter((c) => c.id !== coupon.id);
    const next = [coupon, ...existing].slice(0, 120);
    localStorage.setItem(LOCAL_COUPONS_STORAGE, JSON.stringify(next));
    cacheCouponsInMemory([coupon]);
  } catch {
    // ignore storage quota errors
  }
}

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

function mergeCouponLists(...lists: Coupon[][]): Coupon[] {
  const byId = new Map<string, Coupon>();
  for (const list of lists) {
    for (const coupon of list) {
      if (!coupon?.id) continue;
      const existing = byId.get(coupon.id);
      if (!existing) {
        byId.set(coupon.id, coupon);
        continue;
      }
      const existingTotal = (existing.workedCount || 0) + (existing.failedCount || 0);
      const nextTotal = (coupon.workedCount || 0) + (coupon.failedCount || 0);
      if (nextTotal > existingTotal) {
        byId.set(coupon.id, {
          ...coupon,
          userVote: coupon.userVote ?? existing.userVote ?? null,
        });
      } else if (existing.userVote == null && coupon.userVote != null) {
        byId.set(coupon.id, { ...existing, userVote: coupon.userVote });
      }
    }
  }
  return Array.from(byId.values());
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

  const [apiRes, firestoreCoupons] = await Promise.all([
    fetch(`/api/coupons?${sp.toString()}`, { headers: buildHeaders() }).catch(() => null),
    fetchCouponsFromFirestore(),
  ]);

  let apiCoupons: Coupon[] = [];
  if (apiRes && apiRes.ok) {
    const data = (await apiRes.json()) as { coupons: Coupon[] };
    apiCoupons = data.coupons || [];
  } else if (firestoreCoupons.length === 0) {
    throw new Error('Unable to load coupons right now.');
  }

  const localCoupons = getLocalCoupons();
  const merged = mergeCouponLists(apiCoupons, firestoreCoupons, localCoupons);
  cacheCouponsInMemory(merged);

  const now = Date.now();
  const q = (params.q || '').trim().toLowerCase();
  const filtered = merged.filter((c) => {
    if (c.status !== 'approved') return false;
    const expMs = new Date(c.expiryDate).getTime();
    if (Number.isNaN(expMs) || expMs <= now) return false;
    if (q) {
      const hay = `${c.brand} ${c.description} ${c.category} ${c.platform} ${c.terms || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (params.category && params.category !== 'All' && c.category !== params.category) return false;
    if (params.platform && params.platform !== 'All' && c.platform !== params.platform) return false;
    const diffHours = (expMs - now) / 3600000;
    if (params.expiry === '24h' && diffHours > 24) return false;
    if (params.expiry === '7d' && diffHours > 24 * 7) return false;
    if (params.expiry === '30d' && diffHours > 24 * 30) return false;
    return true;
  });

  if (params.sort === 'expiring') {
    filtered.sort(
      (a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime(),
    );
  } else if (params.sort === 'most_worked') {
    filtered.sort((a, b) => {
      const scoreA = a.workedCount - a.failedCount * 2;
      const scoreB = b.workedCount - b.failedCount * 2;
      return scoreB - scoreA;
    });
  } else {
    filtered.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  return filtered;
}

export async function fetchCouponById(id: string): Promise<Coupon> {
  try {
    const res = await fetch(`/api/coupons/${encodeURIComponent(id)}`, {
      headers: buildHeaders(),
    });
    if (res.ok) {
      const data = (await res.json()) as { coupon: Coupon };
      cacheCouponsInMemory([data.coupon]);
      return data.coupon;
    }
  } catch {
    // fall through to Firestore / local cache
  }

  const fromFirestore = await fetchCouponByIdFromFirestore(id);
  if (fromFirestore) {
    cacheCouponsInMemory([fromFirestore]);
    return fromFirestore;
  }

  const fromLocal = getLocalCoupons().find((c) => c.id === id) || couponMemoryCache.get(id);
  if (fromLocal) return fromLocal;

  throw new Error('Coupon not found.');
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

  if (data.coupon) {
    saveLocalCoupon(data.coupon as Coupon);
    try {
      await syncCouponToFirestore(data.coupon as Coupon);
    } catch {
      // Non-fatal fallback if Firestore rules block or offline
    }
  }
  if (data.profile) {
    setStoredUser(data.profile);
  }
  return data;
}

export async function voteCoupon(id: string, value: 1 | -1): Promise<Coupon> {
  const snapshot =
    couponMemoryCache.get(id) || getLocalCoupons().find((c) => c.id === id);

  const res = await fetch(`/api/coupons/${encodeURIComponent(id)}/vote`, {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({ value, ...(snapshot ? { coupon: snapshot } : {}) }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Unable to save vote.');

  const updated = data.coupon as Coupon;
  if (getLocalCoupons().some((c) => c.id === updated.id)) {
    saveLocalCoupon(updated);
  } else {
    cacheCouponsInMemory([updated]);
  }

  try {
    await syncVoteToFirestore(id, value, {
      workedCount: updated.workedCount,
      failedCount: updated.failedCount,
    });
  } catch {
    // Non-fatal fallback
  }

  return updated;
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

function makeInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((s) => s[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'CD'
  );
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const [lbRes, couponsRes, firestoreProfiles, firestoreCoupons] = await Promise.all([
    fetch('/api/leaderboard', { headers: buildHeaders() }).catch(() => null),
    fetch('/api/coupons', { headers: buildHeaders() }).catch(() => null),
    fetchProfilesFromFirestore(),
    fetchCouponsFromFirestore(),
  ]);

  let apiLeaders: LeaderboardEntry[] = [];
  if (lbRes && lbRes.ok) {
    const data = (await lbRes.json()) as { leaders: LeaderboardEntry[] };
    apiLeaders = data.leaders || [];
  }

  let apiCoupons: Coupon[] = [];
  if (couponsRes && couponsRes.ok) {
    const data = (await couponsRes.json()) as { coupons: Coupon[] };
    apiCoupons = data.coupons || [];
  }

  const allCoupons = mergeCouponLists(
    apiCoupons,
    firestoreCoupons,
    getLocalCoupons(),
  );

  const profileMeta = new Map<string, { name: string; avatar: string; fallbackPoints: number; fallbackShared: number }>();
  const registerMeta = (entry: { id: string; name: string; avatar?: string; points?: number; couponsShared?: number }) => {
    if (!entry?.id) return;
    const prev = profileMeta.get(entry.id);
    const cleanName = entry.name?.trim() || prev?.name || 'Community Member';
    const cleanAvatar = entry.avatar?.trim() || prev?.avatar || makeInitials(cleanName);
    profileMeta.set(entry.id, {
      name: cleanName,
      avatar: cleanAvatar,
      fallbackPoints: Math.max(prev?.fallbackPoints ?? 0, entry.points ?? 0),
      fallbackShared: Math.max(prev?.fallbackShared ?? 0, entry.couponsShared ?? 0),
    });
  };

  apiLeaders.forEach(registerMeta);
  firestoreProfiles.forEach(registerMeta);
  const currentUser = getStoredUser();
  if (currentUser) registerMeta(currentUser);

  const computedByUser = new Map<string, { name: string; avatar: string; points: number; couponsShared: number }>();
  const hasSeedAdmin = profileMeta.has('usr_admin');

  for (const coupon of allCoupons) {
    if (coupon.status === 'rejected') continue;
    let uid = coupon.userId || 'community';
    if (hasSeedAdmin && coupon.authorName === 'Gaurav (Admin)' && uid !== 'usr_admin') {
      uid = 'usr_admin';
    }

    const meta = profileMeta.get(uid);
    const name = meta?.name || coupon.authorName?.trim() || 'Community Member';
    const avatar = meta?.avatar || coupon.authorAvatar?.trim() || makeInitials(name);
    const prev = computedByUser.get(uid) || {
      name,
      avatar,
      points: 0,
      couponsShared: 0,
    };

    prev.couponsShared += 1;
    prev.points += calculateCouponPoints(coupon);
    computedByUser.set(uid, prev);
  }

  const combined = new Map<string, LeaderboardEntry>();
  for (const [id, stats] of computedByUser.entries()) {
    const meta = profileMeta.get(id);
    const useApiSeedBaseline =
      meta &&
      meta.fallbackShared > stats.couponsShared &&
      apiLeaders.some((l) => l.id === id);

    combined.set(id, {
      id,
      name: meta?.name || stats.name,
      avatar: meta?.avatar || stats.avatar,
      points: useApiSeedBaseline ? Math.max(stats.points, meta.fallbackPoints) : stats.points,
      couponsShared: useApiSeedBaseline ? Math.max(stats.couponsShared, meta.fallbackShared) : stats.couponsShared,
    });
  }

  for (const [id, meta] of profileMeta.entries()) {
    if (!combined.has(id) && (meta.fallbackShared > 0 || meta.fallbackPoints > 0)) {
      combined.set(id, {
        id,
        name: meta.name,
        avatar: meta.avatar,
        points: meta.fallbackPoints,
        couponsShared: meta.fallbackShared,
      });
    }
  }

  return Array.from(combined.values())
    .filter((entry) => entry.couponsShared > 0 || entry.points > 0)
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.couponsShared - a.couponsShared ||
        a.name.localeCompare(b.name),
    );
}

export async function reconcileUserProfile(profile: Profile): Promise<Profile> {
  try {
    const leaders = await fetchLeaderboard();
    const match = leaders.find((l) => l.id === profile.id);
    if (match) {
      const updated: Profile = {
        ...profile,
        points: match.points,
        couponsShared: match.couponsShared,
      };
      setStoredUser(updated);
      return updated;
    }
  } catch {
    // ignore transient failure
  }
  return profile;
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
export interface AiLiveOffer {
  brand: string;
  title: string;
  code: string | null;
  discount: string;
  description: string;
  sourceName: string;
  sourceUrl: string;
}

export interface AiSearchResult {
  summary: string;
  matchedCommunityIds: string[];
  liveOffers: AiLiveOffer[];
  sources: Array<{ title: string; uri: string }>;
}

export async function searchWithGemini(query: string): Promise<AiSearchResult> {
  const res = await fetch('/api/ai/search', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({ query }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Gemini search failed.');
  }
  return data as AiSearchResult;
}
