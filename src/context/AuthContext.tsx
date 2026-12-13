import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  getStoredUser,
  reconcileUserProfile,
  setStoredUser,
  signInSession,
} from '../lib/api';
import { auth, googleProvider } from '../lib/firebase';
import { syncProfileToFirestore } from '../lib/firestoreSync';
import { Profile } from '../types/coupon';

interface AuthContextValue {
  user: Profile | null;
  authReady: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGooglePopup: () => Promise<Profile>;
  signInWithGoogleDemo: (name: string, email: string) => Promise<Profile>;
  refreshUser: (profile: Profile) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(() => getStoredUser());
  const [authReady, setAuthReady] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    setStoredUser(user);
  }, [user]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser && fbUser.email) {
        try {
          const baseProfile = await signInSession({
            id: fbUser.uid,
            name: fbUser.displayName || fbUser.email.split('@')[0],
            email: fbUser.email,
          });
          await syncProfileToFirestore(baseProfile);
          const synced = await reconcileUserProfile(baseProfile);
          setUser(synced);
        } catch {
          // Keep stored user if backend unavailable
        }
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const signInWithGooglePopup = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const fbUser = cred.user;
    if (!fbUser.email) {
      throw new Error('Google account did not return an email address.');
    }
    const baseProfile = await signInSession({
      id: fbUser.uid,
      name: fbUser.displayName || fbUser.email.split('@')[0],
      email: fbUser.email,
    });
    await syncProfileToFirestore(baseProfile);
    const synced = await reconcileUserProfile(baseProfile);
    setUser(synced);
    setAuthModalOpen(false);
    return synced;
  }, []);

  const signInWithGoogleDemo = useCallback(async (name: string, email: string) => {
    const baseProfile = await signInSession({ name, email });
    const synced = await reconcileUserProfile(baseProfile);
    setUser(synced);
    setAuthModalOpen(false);
    return synced;
  }, []);

  const refreshUser = useCallback((profile: Profile) => {
    setUser(profile);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await firebaseSignOut(auth);
    } catch {
      // ignore if signed in via local session
    }
    setUser(null);
    setStoredUser(null);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('cd_admin_passcode');
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        authModalOpen,
        openAuthModal,
        closeAuthModal,
        signInWithGooglePopup,
        signInWithGoogleDemo,
        refreshUser,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
