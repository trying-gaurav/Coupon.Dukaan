import { Compass, LogOut, PlusCircle, Search, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { BRAND_CONFIG } from '../types/coupon';

interface NavbarProps {
  onOpenSubmit: () => void;
}

/**
 * 3-Zone Top Bar Contract:
 * Zone 1: Brand wordmark (1 line)
 * Zone 2: 4 concise single-line text nav links
 * Zone 3: 1 primary action (Sign in / Account)
 * Plus compact mobile thumb-zone bottom bar (total sticky height <= 15% viewport).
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
      <header className="sticky top-0 z-40 h-14 border-b border-white/10 bg-black/75 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-display heading-milk text-2xl whitespace-nowrap shrink-0"
          >
            {BRAND_CONFIG.appName}
          </button>

          {/* Zone 2: 4 clean single-line text links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-medium text-[#F4F1EA]/75 md:flex"
          >
            {navLinks.map((item) => {
              const active = pathname === item.href;
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => navigate(item.href)}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-white hover:underline underline-offset-4 ${
                    active ? 'text-[#19F0E0]' : ''
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    navigate(user.role === 'admin' ? '/admin' : '/leaderboard')
                  }
                  className="liquid-glass flex min-h-[38px] items-center gap-2 rounded-full px-3 py-1 text-xs font-medium text-[#F4F1EA] whitespace-nowrap shrink-0"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#19F0E0]/20 text-[11px] font-bold text-[#19F0E0]">
                    {user.avatar}
                  </span>
                  <span className="max-w-[100px] truncate">{user.name}</span>
                  <span className="tabular-nums text-[#F8F81A]">{user.points}p</span>
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  aria-label="Sign out"
                  title="Sign out"
                  className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full text-[#F4F1EA]/60 hover:bg-white/10 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                className="liquid-glass min-h-[38px] rounded-full px-4 py-1.5 text-xs font-semibold text-[#F4F1EA] transition-colors hover:border-[#19F0E0]/60 hover:text-white whitespace-nowrap shrink-0"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile thumb-zone bottom bar (compact 56px, <=15% combined sticky height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-14 grid-cols-4 border-t border-white/10 bg-black/88 backdrop-blur-xl md:hidden"
      >
        <button
          type="button"
          onClick={() => navigate('/')}
          className={`flex flex-col items-center justify-center text-[10px] font-medium ${
            pathname === '/' ? 'text-[#19F0E0]' : 'text-[#F4F1EA]/70'
          }`}
        >
          <Compass className="h-5 w-5" />
          <span className="mt-0.5">Discover</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/search')}
          className={`flex flex-col items-center justify-center text-[10px] font-medium ${
            pathname === '/search' ? 'text-[#19F0E0]' : 'text-[#F4F1EA]/70'
          }`}
        >
          <Search className="h-5 w-5" />
          <span className="mt-0.5">Search</span>
        </button>
        <button
          type="button"
          onClick={onOpenSubmit}
          className="flex flex-col items-center justify-center text-[10px] font-medium text-[#FF1FD0]"
        >
          <PlusCircle className="h-5 w-5" />
          <span className="mt-0.5">Share</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/leaderboard')}
          className={`flex flex-col items-center justify-center text-[10px] font-medium ${
            pathname === '/leaderboard' ? 'text-[#19F0E0]' : 'text-[#F4F1EA]/70'
          }`}
        >
          <Trophy className="h-5 w-5" />
          <span className="mt-0.5">Ranks</span>
        </button>
      </nav>
    </>
  );
}
