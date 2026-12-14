import { Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { BRAND_CONFIG } from '../types/coupon';

export function Footer() {
  const { navigate } = useRouter();
  const { user } = useAuth();

  const links = [
    { label: 'About', href: '/about' },
    { label: 'Leaderboard', href: '/leaderboard' },
    { label: 'Privacy', href: '/privacy' },
    { label: 'Terms', href: '/terms' },
    { label: 'Contact', href: '/contact' },
    ...(user?.role === 'admin' ? [{ label: 'Moderator', href: '/admin' }] : []),
  ];

  return (
    <footer className="mt-16 border-t border-slate-900/10 bg-[#F2EFE8] pb-20 pt-10 md:pb-12 dark:border-white/10 dark:bg-black">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <span className="font-brand heading-milk text-2xl sm:text-3xl">{BRAND_CONFIG.appName}</span>
            <p className="mt-1 text-xs text-slate-600 dark:text-[#F4F1EA]/65">
              {BRAND_CONFIG.tagline}
            </p>
          </div>
          <nav aria-label="Footer links" className="flex flex-wrap gap-x-6 gap-y-2">
            {links.map((l) => (
              <button
                key={l.href}
                type="button"
                onClick={() => navigate(l.href)}
                className="min-h-[36px] text-xs text-slate-600 transition-colors hover:text-teal-700 whitespace-nowrap dark:text-[#F4F1EA]/70 dark:hover:text-[#19F0E0]"
              >
                {l.label}
              </button>
            ))}
          </nav>
        </div>

        <p className="mt-8 border-t border-slate-900/10 pt-6 text-xs leading-relaxed text-slate-500 dark:border-white/10 dark:text-[#F4F1EA]/55">
          {BRAND_CONFIG.disclaimer}
        </p>
        <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-[11px] text-slate-500 dark:text-[#F4F1EA]/45">
            © {new Date().getFullYear()} {BRAND_CONFIG.appName}. Built for community savings.
          </p>
          <a
            href="mailto:coupondukaan1@gmail.com?subject=Coupon.Dukaan%20Feedback"
            className="inline-flex min-h-[36px] items-center gap-2 text-xs text-slate-700 transition-colors hover:text-teal-700 dark:text-[#F4F1EA]/80 dark:hover:text-[#19F0E0]"
          >
            <Mail className="h-3.5 w-3.5 text-teal-700 dark:text-[#19F0E0]" />
            <span>
              Feedback:{' '}
              <span className="font-medium underline underline-offset-4">
                coupondukaan1@gmail.com
              </span>
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
