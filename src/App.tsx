import { Analytics } from '@vercel/analytics/react';
import React, { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { BuyCoffeeModal } from './components/BuyCoffeeModal';
import { Footer } from './components/Footer';
import { LiquidFilters } from './components/LiquidFilters';
import { Navbar } from './components/Navbar';
import { PourIntro } from './components/PourIntro';
import { ReportModal } from './components/ReportModal';
import { SearchOverlayModal } from './components/SearchOverlayModal';
import { SubmitCouponModal } from './components/SubmitCouponModal';
import { AuthProvider } from './context/AuthContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { ThemeProvider } from './context/ThemeContext';
import { fetchCoupons } from './lib/api';
import { AdminPage } from './pages/AdminPage';
import { CouponDetailPage } from './pages/CouponDetailPage';
import { HomePage } from './pages/HomePage';
import {
  AboutPage,
  ContactPage,
  NotFoundPage,
  PrivacyPage,
  TermsPage,
} from './pages/InfoPages';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { SearchPage } from './pages/SearchPage';
import { Coupon } from './types/coupon';

function AppShell() {
  const { pathname } = useRouter();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [introSettled, setIntroSettled] = useState(false);
  const [pourReplayKey, setPourReplayKey] = useState(0);

  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [coffeeModalOpen, setCoffeeModalOpen] = useState(false);
  const [reportingCoupon, setReportingCoupon] = useState<Coupon | null>(null);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchCoupons({ sort: 'newest' });
      setCoupons(list);
    } catch {
      setCoupons([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCoupons();
  }, [loadCoupons]);

  const handleCouponUpdated = useCallback((updated: Coupon) => {
    setCoupons((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }, []);

  const handleSubmitted = useCallback((created: Coupon) => {
    setCoupons((prev) => [created, ...prev]);
  }, []);

  const couponDetailMatch = pathname.match(/^\/coupon\/([^/]+)$/);

  let pageView: React.ReactNode;
  if (pathname === '/') {
    pageView = (
      <HomePage
        coupons={coupons}
        loading={loading}
        introSettled={introSettled}
        onReplayPour={() => {
          setIntroSettled(false);
          setPourReplayKey((k) => k + 1);
        }}
        onOpenSearch={() => setSearchModalOpen(true)}
        onOpenSubmit={() => setSubmitModalOpen(true)}
        onOpenCoffee={() => setCoffeeModalOpen(true)}
        onCouponUpdated={handleCouponUpdated}
        onReport={setReportingCoupon}
      />
    );
  } else if (pathname === '/search') {
    pageView = <SearchPage onReport={setReportingCoupon} />;
  } else if (couponDetailMatch) {
    pageView = (
      <CouponDetailPage
        couponId={decodeURIComponent(couponDetailMatch[1])}
        onReport={setReportingCoupon}
      />
    );
  } else if (pathname === '/leaderboard') {
    pageView = <LeaderboardPage />;
  } else if (pathname === '/about') {
    pageView = <AboutPage />;
  } else if (pathname === '/privacy') {
    pageView = <PrivacyPage />;
  } else if (pathname === '/terms') {
    pageView = <TermsPage />;
  } else if (pathname === '/contact') {
    pageView = <ContactPage />;
  } else if (pathname === '/admin') {
    pageView = <AdminPage />;
  } else {
    pageView = <NotFoundPage />;
  }

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-[#F7F5F0] text-[#12161C] dark:bg-black dark:text-[#F4F1EA]">
      <LiquidFilters />
      <PourIntro replayKey={pourReplayKey} onComplete={() => setIntroSettled(true)} />
      <Navbar onOpenSubmit={() => setSubmitModalOpen(true)} />
      <div className="w-full flex-1">{pageView}</div>
      <Footer />

      {/* Glass Overlays & Modals */}
      <SearchOverlayModal
        open={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        onReport={setReportingCoupon}
      />
      <SubmitCouponModal
        open={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        onSubmitted={handleSubmitted}
      />
      <BuyCoffeeModal
        open={coffeeModalOpen}
        onClose={() => setCoffeeModalOpen(false)}
      />
      <ReportModal
        coupon={reportingCoupon}
        onClose={() => setReportingCoupon(null)}
      />
      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RouterProvider>
          <AppShell />
        </RouterProvider>
        <Analytics />
      </AuthProvider>
    </ThemeProvider>
  );
}
