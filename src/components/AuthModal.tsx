import { Check, Copy, ExternalLink } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { firebaseConfig } from '../lib/firebase';
import { Modal } from './Modal';

export function AuthModal() {
  const {
    authModalOpen,
    closeAuthModal,
    signInWithGooglePopup,
    signInWithGoogleDemo,
  } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [unauthorizedHost, setUnauthorizedHost] = useState('');
  const [copiedHost, setCopiedHost] = useState(false);

  const handleFirebaseGoogle = async () => {
    setLoading(true);
    setError('');
    setUnauthorizedHost('');
    try {
      await signInWithGooglePopup();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (msg.includes('auth/unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setUnauthorizedHost(host);
        setError('This preview domain is not yet authorized in your Firebase Console.');
      } else if (msg.includes('auth/operation-not-allowed')) {
        setError(
          'Google Sign-In is not enabled yet in Firebase Console -> Authentication -> Sign-in method.',
        );
      } else if (msg.includes('auth/popup-closed-by-user')) {
        setError('Sign-in popup was closed before completing.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopyHost = async () => {
    if (!unauthorizedHost) return;
    try {
      await navigator.clipboard.writeText(unauthorizedHost);
      setCopiedHost(true);
      window.setTimeout(() => setCopiedHost(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleContinue = async (presetName: string, presetEmail: string) => {
    setLoading(true);
    setError('');
    setUnauthorizedHost('');
    try {
      await signInWithGoogleDemo(presetName, presetEmail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim().includes('@')) {
      setError('Please enter a valid Google email address.');
      return;
    }
    await handleContinue(name.trim() || email.split('@')[0], email.trim());
  };

  const firebaseSettingsUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

  return (
    <Modal
      open={authModalOpen}
      onClose={closeAuthModal}
      title="Sign in with Google"
      subtitle={`Connected to Firebase project ${firebaseConfig.projectId}.`}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-5">
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={handleFirebaseGoogle}
            className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black transition-transform hover:scale-[1.01] disabled:opacity-60"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            {loading ? 'Connecting to Google…' : 'Continue with Google'}
          </button>

          {unauthorizedHost && (
            <div className="space-y-3 rounded-2xl border border-[#FF5A1F]/40 bg-[#FF5A1F]/10 p-3.5 text-xs text-[#F4F1EA]">
              <p className="font-semibold text-[#F8F81A]">
                One-time Firebase Console step needed for Google popup
              </p>
              <p className="leading-relaxed text-[#F4F1EA]/85">
                Firebase blocks Google OAuth on new domains until you authorize them. Copy this
                domain and add it under{' '}
                <span className="font-medium text-white">
                  Authentication → Settings → Authorized domains
                </span>
                :
              </p>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-black/60 px-3 py-2">
                <code className="truncate font-mono-code text-[11px] text-[#19F0E0]">
                  {unauthorizedHost}
                </code>
                <button
                  type="button"
                  onClick={handleCopyHost}
                  className="flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#19F0E0] hover:text-black"
                >
                  {copiedHost ? (
                    <>
                      <Check className="h-3 w-3" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={firebaseSettingsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-white/20"
                >
                  Open Firebase Settings
                  <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleContinue('Gaurav', 'gaurav1012viper@gmail.com')}
                  className="min-h-[36px] rounded-lg bg-[#19F0E0] px-3 py-1.5 text-[11px] font-bold text-black hover:bg-[#19F0E0]/90"
                >
                  Continue in preview now
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-white/10" />
          <span className="mx-3 text-xs text-[#F4F1EA]/50">or sign in with email</span>
          <div className="flex-grow border-t border-white/10" />
        </div>

        <form onSubmit={handleCustomSubmit} className="space-y-3">
          <div>
            <label htmlFor="auth-name" className="block text-xs text-[#F4F1EA]/75">
              Display name
            </label>
            <input
              id="auth-name"
              type="text"
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Aarav Shah"
              className="mt-1 w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#F4F1EA]/40"
            />
          </div>
          <div>
            <label htmlFor="auth-email" className="block text-xs text-[#F4F1EA]/75">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              maxLength={100}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@gmail.com"
              className="mt-1 w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#F4F1EA]/40"
            />
          </div>

          {error && !unauthorizedHost && (
            <p className="rounded-xl border border-[#FF5A1F]/40 bg-[#FF5A1F]/10 p-2.5 text-xs leading-relaxed text-[#F4F1EA]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] w-full rounded-xl border border-[#19F0E0]/50 bg-[#19F0E0]/15 px-4 py-2.5 text-sm font-semibold text-[#19F0E0] hover:bg-[#19F0E0]/25 disabled:opacity-60"
          >
            {loading ? 'Signing in…' : 'Sign in with email'}
          </button>
        </form>
      </div>
    </Modal>
  );
}
