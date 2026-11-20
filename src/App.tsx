import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './contexts/LanguageContext';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { ShopProvider } from './contexts/ShopContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';

import { AppLayout } from './components/layout/AppLayout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { IncomingOrders } from './pages/IncomingOrders';
import { BillsInvoices } from './pages/BillsInvoices';
import { ProductsPackages } from './pages/ProductsPackages';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { NotFound } from './pages/NotFound';

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <NotificationProvider>
            <ShopProvider>
              <BrowserRouter>
                <Routes>
                  {/* Public Staff Login */}
                  <Route path="/login" element={<Login />} />

                  {/* Protected Operational Routes */}
                  <Route element={<AppLayout />}>
                    <Route index element={<Dashboard />} />
                    <Route path="orders" element={<IncomingOrders />} />
                    <Route path="invoices" element={<BillsInvoices />} />
                    <Route path="products" element={<ProductsPackages />} />
                    <Route path="reports" element={<Reports />} />
                    <Route path="settings" element={<Settings />} />
                    <Route path="*" element={<NotFound />} />
                  </Route>
                </Routes>
              </BrowserRouter>
            </ShopProvider>
          </NotificationProvider>
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
};

export default App;
