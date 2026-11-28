import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from './contexts/ThemeContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { ConnectionProvider } from './contexts/ConnectionContext';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { ShopProvider } from './contexts/ShopContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { OrdersListSkeleton } from './components/common/LoadingSkeletons';

import { AppLayout } from './components/layout/AppLayout';
import { Login } from './pages/Login';
import { OrdersPage } from './pages/OrdersPage';

const OrderDetailPage = lazy(() =>
  import('./pages/OrderDetailPage').then((m) => ({ default: m.OrderDetailPage }))
);
const HistoryPage = lazy(() =>
  import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const InstallApp = lazy(() =>
  import('./pages/InstallApp').then((m) => ({ default: m.InstallApp }))
);
const NotFound = lazy(() => import('./pages/NotFound').then((m) => ({ default: m.NotFound })));

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <LanguageProvider>
            <ConnectionProvider>
              <AuthProvider>
                <NotificationProvider>
                  <ShopProvider>
                    <BrowserRouter>
                      <Suspense fallback={<OrdersListSkeleton count={3} />}>
                        <Routes>
                          <Route path="/login" element={<Login />} />
                          <Route path="/install" element={<InstallApp />} />
                          <Route path="/download" element={<InstallApp />} />

                          <Route element={<AppLayout />}>
                            <Route index element={<Navigate to="/orders" replace />} />
                            <Route path="orders" element={<OrdersPage />} />
                            <Route path="orders/:id" element={<OrderDetailPage />} />
                            <Route path="history" element={<HistoryPage />} />
                            <Route path="settings" element={<SettingsPage />} />
                            <Route path="dashboard" element={<Navigate to="/orders" replace />} />
                            <Route path="*" element={<NotFound />} />
                          </Route>
                        </Routes>
                      </Suspense>
                    </BrowserRouter>
                  </ShopProvider>
                </NotificationProvider>
              </AuthProvider>
            </ConnectionProvider>
          </LanguageProvider>
        </ThemeProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
};

export default App;
