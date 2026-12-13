import React, { useState } from 'react';
import Ballpit from '../components/Ballpit';
import { useRouter } from '../context/RouterContext';
import { BRAND_CONFIG } from '../types/coupon';

export function AboutPage() {
  return (
    <main className="w-full overflow-x-clip">
      <section className="relative flex min-h-[500px] w-full items-center justify-center overflow-hidden bg-slate-200/75 py-12 dark:bg-black sm:py-16">
        <div
          aria-hidden="true"
          className="absolute inset-0 h-full w-full overflow-hidden"
        >
          <Ballpit
            count={200}
            colors={['#ffffff']}
            material="satin"
            gravity={0}
            drift={0.4}
            followCursor
            grab
            clickEffect="burst"
          />
        </div>

        <div className="pointer-events-none relative z-10 mx-auto w-full max-w-3xl px-4 sm:px-6">
          <div className="pointer-events-auto liquid-glass rounded-3xl p-7 sm:p-10 space-y-5">
            <h1 className="font-display heading-milk text-4xl sm:text-5xl">
              About {BRAND_CONFIG.appName}
            </h1>
            <p className="text-sm leading-relaxed text-slate-700 sm:text-base dark:text-[#F4F1EA]/85">
              Every day, millions of reward scratch cards and promo codes sit unused inside GPay,
              PhonePe, Paytm, and brand apps until they silently expire. {BRAND_CONFIG.appName}{' '}
              turns those wasted codes into shared savings.
            </p>
            <h2 className="pt-2 text-lg font-semibold text-pink-800 dark:text-[#F2C4CE]">
              How trust works
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-[#F4F1EA]/80">
              Every revealed coupon can be voted &ldquo;It worked&rdquo; or &ldquo;Didn&apos;t
              work&rdquo; once per person. Coupons automatically expire past their deadline or drop
              off when failure reports cross our safety threshold. Automated filters also block phone
              numbers, card numbers, and UPI handles before submission.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

export function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="liquid-glass rounded-3xl p-7 sm:p-10 space-y-5">
        <h1 className="font-display heading-milk text-4xl">Privacy Policy</h1>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-[#F4F1EA]/80">
          We collect only your display name and email when you sign in to prevent spam, track
          leaderboard points, and enforce rate limits. We never ask for bank details, UPI PINs,
          OTPs, or passwords, and our submission scanner actively rejects personal phone numbers
          or payment handles.
        </p>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-[#F4F1EA]/80">
          To request deletion of your account or shared coupons, reach out through the Contact
          page.
        </p>
      </div>
    </main>
  );
}

export function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="liquid-glass rounded-3xl p-7 sm:p-10 space-y-5">
        <h1 className="font-display heading-milk text-4xl">Terms of Use</h1>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-[#F4F1EA]/80">
          {BRAND_CONFIG.disclaimer}
        </p>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-[#F4F1EA]/80">
          By sharing a coupon code, you confirm it is a publicly redeemable promotional code and
          does not contain personal, private, or copyrighted credentials. Moderators reserve the
          right to remove expired, misleading, or reported listings.
        </p>
      </div>
    </main>
  );
}

export function ContactPage() {
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSent(true);
    setMessage('');
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="liquid-glass rounded-3xl p-7 sm:p-10">
        <h1 className="font-display heading-milk text-4xl">Contact Us</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-[#F4F1EA]/75">
          Brand takedown requests, bug reports, or feedback? Send us a note below or email{' '}
          <a
            href="mailto:gaurav1012viper@gmail.com?subject=Coupon.Dukaan%20Feedback"
            className="font-medium text-teal-700 underline underline-offset-4 dark:text-[#19F0E0]"
          >
            gaurav1012viper@gmail.com
          </a>
          .
        </p>

        {sent ? (
          <div className="mt-6 rounded-2xl border border-teal-700/40 bg-teal-600/10 p-5 text-sm text-teal-800 dark:border-[#19F0E0]/40 dark:bg-[#19F0E0]/10 dark:text-[#19F0E0]">
            Thanks for reaching out! We&apos;ve logged your message for our moderation team.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="contact-email"
                className="block text-xs text-slate-600 dark:text-[#F4F1EA]/75"
              >
                Your email
              </label>
              <input
                id="contact-email"
                type="email"
                required
                placeholder="you@example.com"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-900/15 bg-white/85 px-3.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/60 dark:text-[#F4F1EA]"
              />
            </div>
            <div>
              <label
                htmlFor="contact-msg"
                className="block text-xs text-slate-600 dark:text-[#F4F1EA]/75"
              >
                Message
              </label>
              <textarea
                id="contact-msg"
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can we help?"
                className="mt-1.5 w-full rounded-xl border border-slate-900/15 bg-white/85 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/60 dark:text-[#F4F1EA]"
              />
            </div>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-bold text-white dark:bg-[#19F0E0] dark:text-black"
            >
              Send message
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export function NotFoundPage() {
  const { navigate } = useRouter();
  return (
    <main className="mx-auto max-w-xl px-4 py-20 text-center">
      <div className="liquid-glass rounded-3xl p-8 sm:p-12">
        <p className="font-display heading-milk text-6xl">404</p>
        <h1 className="mt-3 text-xl font-semibold text-slate-900 dark:text-[#F4F1EA]">
          This coupon aisle doesn&apos;t exist
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-[#F4F1EA]/70">
          The page you&apos;re looking for expired or moved. Head back to browse fresh drops.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-6 min-h-[44px] rounded-xl bg-gradient-to-r from-[#19F0E0] to-[#FF1FD0] px-6 py-2.5 text-sm font-bold text-black"
        >
          Go home
        </button>
      </div>
    </main>
  );
}
