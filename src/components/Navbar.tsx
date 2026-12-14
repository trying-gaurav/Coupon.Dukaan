import { Compass, LogOut, PlusCircle, Search, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { BRAND_CONFIG } from '../types/coupon';
import { ThemeBulb } from './ThemeBulb';

interface NavbarProps {
  onOpenSubmit: () => void;
}

/**
 * 3-Zone Top Bar Contract:
 * Zone 1: Brand wordmark (1 line)
 * Zone 2: 4 concise single-line text nav links
 * Zone 3: 1 primary action (Sign in / Account)
 * Plus interactive hanging bulb fixture suspended below the top-right edge
 * and compact mobile thumb-zone bottom bar (total sticky height <= 15% viewport).
 */
export function Navbar({ onOpenSubmit }: NavbarProps) {
  const { pathname, navigate } = useRouter();
  const { user, openAuthModal, signOut } = useAuth();

  const navLinks = [
    { label: 'Discover', href: '/' },
    { label: 'Search', href: '/search' },
    { label: 'Leaderboard', href: '/leaderboard' },
    { label: 'About', href: '/about' },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 h-14 w-full border-b border-slate-900/10 bg-[#F7F5F0]/95 backdrop-blur-sm dark:border-white/10 dark:bg-black/90">
        <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:gap-8 lg:px-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-brand heading-milk text-xl sm:text-2xl lg:text-[1.65rem] whitespace-nowrap shrink-0"
          >
            {BRAND_CONFIG.appName}
          </button>

          {/* Zone 2: 4 clean single-line text links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-3.5 text-xs font-medium text-slate-600 dark:text-[#F4F1EA]/75 md:flex lg:gap-6 lg:text-sm"
          >
            {navLinks.map((item) => {
              const active = pathname === item.href;
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => navigate(item.href)}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 hover:underline underline-offset-4 dark:hover:text-white ${
                    active ? 'text-teal-700 dark:text-[#19F0E0]' : ''
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex min-w-0 items-center shrink-0">
            {user ? (
              <div className="flex min-w-0 items-center gap-1 sm:gap-2">
                <button
                  type="button"
                  onClick={() =>
                    navigate(user.role === 'admin' ? '/admin' : '/leaderboard')
                  }
                  className="liquid-glass flex min-h-[36px] items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium text-slate-900 whitespace-nowrap shrink-0 sm:min-h-[38px] sm:gap-2 sm:px-3 dark:text-[#F4F1EA]"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-600/15 text-[10px] font-bold text-teal-800 sm:h-6 sm:w-6 sm:text-[11px] dark:bg-[#19F0E0]/20 dark:text-[#19F0E0]">
                    {user.avatar}
                  </span>
                  <span className="max-w-[64px] truncate sm:max-w-[96px] lg:max-w-[120px]">
                    {user.name}
                  </span>
                  <span className="tabular-nums text-amber-700 dark:text-[#F8F81A]">
                    {user.points}p
                  </span>
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  aria-label="Sign out"
                  title="Sign out"
                  className="flex min-h-[34px] min-w-[34px] shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-900/10 hover:text-slate-950 sm:min-h-[38px] sm:min-w-[38px] dark:text-[#F4F1EA]/60 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                className="liquid-glass min-h-[36px] rounded-full px-3 py-1.5 text-xs font-semibold text-slate-900 transition-colors hover:border-teal-600/50 hover:text-slate-950 whitespace-nowrap shrink-0 sm:min-h-[38px] sm:px-4 dark:text-[#F4F1EA] dark:hover:border-[#19F0E0]/60 dark:hover:text-white"
              >
                Sign in
              </button>
            )}
          </div>
        </div>

        {/* Interactive Hanging Light Bulb for Dark / Light Mode */}
        <ThemeBulb />
      </header>

      {/* Mobile thumb-zone bottom bar (compact 56px, <=15% combined sticky height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-14 grid-cols-4 border-t border-slate-900/10 bg-[#F7F5F0]/96 backdrop-blur-sm dark:border-white/10 dark:bg-black/92 md:hidden"
      >
        <button
          type="button"
          onClick={() => navigate('/')}
          className={`flex flex-col items-center justify-center text-[10px] font-medium ${
            pathname === '/'
              ? 'text-teal-700 dark:text-[#19F0E0]'
              : 'text-slate-600 dark:text-[#F4F1EA]/70'
          }`}
        >
          <Compass className="h-5 w-5" />
          <span className="mt-0.5">Discover</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/search')}
          className={`flex flex-col items-center justify-center text-[10px] font-medium ${
            pathname === '/search'
              ? 'text-teal-700 dark:text-[#19F0E0]'
              : 'text-slate-600 dark:text-[#F4F1EA]/70'
          }`}
        >
          <Search className="h-5 w-5" />
          <span className="mt-0.5">Search</span>
        </button>
        <button
          type="button"
          onClick={onOpenSubmit}
          className="flex flex-col items-center justify-center text-[10px] font-medium text-pink-700 dark:text-[#FF1FD0]"
        >
          <PlusCircle className="h-5 w-5" />
          <span className="mt-0.5">Share</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/leaderboard')}
          className={`flex flex-col items-center justify-center text-[10px] font-medium ${
            pathname === '/leaderboard'
              ? 'text-teal-700 dark:text-[#19F0E0]'
              : 'text-slate-600 dark:text-[#F4F1EA]/70'
          }`}
        >
          <Trophy className="h-5 w-5" />
          <span className="mt-0.5">Ranks</span>
        </button>
      </nav>
    </>
  );
}
