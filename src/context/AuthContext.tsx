import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getStoredUser, setStoredUser, signInSession } from '../lib/api';
import { Profile } from '../types/coupon';

interface AuthContextValue {
  user: Profile | null;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGoogleDemo: (name: string, email: string) => Promise<Profile>;
  refreshUser: (profile: Profile) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(() => getStoredUser());
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    setStoredUser(user);
  }, [user]);

  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const signInWithGoogleDemo = useCallback(async (name: string, email: string) => {
    const profile = await signInSession({ name, email });
    setUser(profile);
    setAuthModalOpen(false);
    return profile;
  }, []);

  const refreshUser = useCallback((profile: Profile) => {
    setUser(profile);
  }, []);

  const signOut = useCallback(() => {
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
        authModalOpen,
        openAuthModal,
        closeAuthModal,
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
