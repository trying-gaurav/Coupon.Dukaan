import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Coupon, Profile } from '../types/coupon';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export interface FirestoreProfileSummary {
  id: string;
  name: string;
  avatar: string;
  points: number;
  couponsShared: number;
}

export async function syncProfileToFirestore(profile: Profile): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser) return;

  const path = `profiles/${fbUser.uid}`;
  try {
    const ref = doc(db, 'profiles', fbUser.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: fbUser.uid,
        name: profile.name.slice(0, 60),
        avatar: profile.avatar.slice(0, 256),
        points: 0,
        couponsShared: 0,
        role: 'user',
      });
    } else {
      await setDoc(
        ref,
        {
          uid: fbUser.uid,
          name: profile.name.slice(0, 60),
          avatar: profile.avatar.slice(0, 256),
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      );
    }
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.WRITE, path);
    } catch {
      // Non-fatal if Firestore rules/database are not yet published on user's console
    }
  }
}

export async function syncCouponToFirestore(coupon: Coupon): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser) return;

  const path = `coupons/${coupon.id}`;
  try {
    await setDoc(doc(db, 'coupons', coupon.id), {
      id: coupon.id,
      userId: fbUser.uid,
      authorName: coupon.authorName.slice(0, 60),
      authorAvatar: (coupon.authorAvatar || 'CD').slice(0, 256),
      brand: coupon.brand.slice(0, 50),
      category: coupon.category,
      platform: coupon.platform,
      code: coupon.code.slice(0, 64),
      description: coupon.description.slice(0, 160),
      expiryDate: coupon.expiryDate,
      ...(coupon.minOrder ? { minOrder: coupon.minOrder.slice(0, 40) } : {}),
      ...(coupon.terms ? { terms: coupon.terms.slice(0, 240) } : {}),
      status: 'approved',
      workedCount: 1,
      failedCount: 0,
      createdAt: coupon.createdAt,
    });
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.CREATE, path);
    } catch {
      // Keep local/Express submission working even if Firestore DB/rules are pending setup
    }
  }
}

export async function syncVoteToFirestore(
  couponId: string,
  value: 1 | -1,
  counts?: { workedCount: number; failedCount: number },
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser) return;

  const path = `coupons/${couponId}/votes/${fbUser.uid}`;
  try {
    await setDoc(doc(db, 'coupons', couponId, 'votes', fbUser.uid), {
      couponId,
      userId: fbUser.uid,
      value,
    });
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.WRITE, path);
    } catch {
      // Non-fatal fallback
    }
  }

  if (counts) {
    try {
      await updateDoc(doc(db, 'coupons', couponId), {
        workedCount: Math.max(0, Math.round(counts.workedCount)),
        failedCount: Math.max(0, Math.round(counts.failedCount)),
      });
    } catch {
      // Non-fatal if Firestore rules only allow admin/owner vote count updates
    }
  }
}

export async function syncReportToFirestore(
  couponId: string,
  reason: 'Spam' | 'Fake or invalid' | 'Personal data' | 'Inappropriate',
  details?: string,
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser) return;

  const reportId = `rep_${Date.now().toString(36)}`;
  const path = `reports/${reportId}`;
  try {
    await setDoc(doc(db, 'reports', reportId), {
      couponId,
      userId: fbUser.uid,
      reason,
      ...(details ? { details: details.slice(0, 240) } : {}),
      resolved: false,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.CREATE, path);
    } catch {
      // Non-fatal fallback
    }
  }
}

export async function fetchCouponsFromFirestore(): Promise<Coupon[]> {
  const path = 'coupons';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'approved'),
      limit(250),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Coupon), id: d.id }));
  } catch {
    return [];
  }
}

export async function fetchCouponByIdFromFirestore(id: string): Promise<Coupon | null> {
  try {
    const snap = await getDoc(doc(db, 'coupons', id));
    if (!snap.exists()) return null;
    return { ...(snap.data() as Coupon), id: snap.id };
  } catch {
    return null;
  }
}

export async function fetchProfilesFromFirestore(): Promise<FirestoreProfileSummary[]> {
  try {
    const snap = await getDocs(query(collection(db, 'profiles'), limit(250)));
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const name = String(data.name || 'Community Member').trim() || 'Community Member';
      const avatar =
        String(data.avatar || '').trim() ||
        name
          .split(/\s+/)
          .map((s) => s[0])
          .join('')
          .toUpperCase()
          .slice(0, 2) ||
        'CD';
      return {
        id: String(data.uid || d.id),
        name,
        avatar,
        points: typeof data.points === 'number' ? data.points : 0,
        couponsShared: typeof data.couponsShared === 'number' ? data.couponsShared : 0,
      };
    });
  } catch {
    return [];
  }
}
