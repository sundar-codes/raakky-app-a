import React, { useEffect } from 'react';
import { Outlet, Navigate, useNavigate } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { ToastContainer } from '../notifications/ToastContainer';
import { ConfirmationModal } from '../dialogs/ConfirmationModal';
import { useAuth } from '../../contexts/AuthContext';
import { BrandLogo } from '../common/BrandLogo';

export const AppLayout: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

  // Handle Service Worker / Notification click deep links cleanly
  useEffect(() => {
    const onOpenOrder = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (detail) navigate(detail);
    };
    const onSwMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === 'NAVIGATE_ORDER' && typeof e.data.url === 'string') {
        navigate(e.data.url);
      }
    };

    window.addEventListener('raakky_open_order', onOpenOrder);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', onSwMessage);
    }
    return () => {
      window.removeEventListener('raakky_open_order', onOpenOrder);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', onSwMessage);
      }
    };
  }, [navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-bg flex flex-col items-center justify-center gap-3">
        <BrandLogo size="lg" className="animate-pulse" />
        <p className="text-xs font-semibold text-ink-muted tracking-wider uppercase">
          Loading Raakky Operations...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-surface-bg text-ink-primary flex flex-col font-sans antialiased">
      <Header />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar />

        <main className="flex-1 min-w-0 px-3 py-4 sm:p-6 pb-24 lg:pb-8">
          <Outlet />
        </main>
      </div>

      <MobileNav />
      <ToastContainer />
      <ConfirmationModal />
    </div>
  );
};
