import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { Coupon, Profile } from '../types/coupon';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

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

export async function syncVoteToFirestore(couponId: string, value: 1 | -1): Promise<void> {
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
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Coupon), id: d.id }));
  } catch {
    return [];
  }
}
