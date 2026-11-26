import React from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { History, Settings, ShoppingBag } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useShop } from '../../contexts/ShopContext';
import { useAuth } from '../../contexts/AuthContext';

export const Sidebar: React.FC = () => {
  const { t } = useLanguage();
  const { pendingOrderCount } = useShop();
  const { user, deviceLabel } = useAuth();

  const navItems = [
    {
      to: '/orders',
      label: t.navOrders,
      icon: ShoppingBag,
      badge: pendingOrderCount > 0 ? pendingOrderCount : null,
    },
    {
      to: '/history',
      label: t.navHistory,
      icon: History,
      badge: null,
    },
    {
      to: '/settings',
      label: t.navSettings,
      icon: Settings,
      badge: null,
    },
  ];

  return (
    <aside
      aria-label="Primary Navigation"
      className="hidden lg:flex w-60 flex-col bg-surface-card border-r border-line h-[calc(100vh-56px)] sticky top-14"
    >
      <nav className="flex-1 p-3 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold transition ${
                  isActive
                    ? 'text-white'
                    : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-raakky-red rounded-xl shadow-sm"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-3">
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== null && (
                    <span
                      className={`relative z-10 min-w-6 h-6 px-1.5 rounded-full text-xs font-extrabold inline-flex items-center justify-center ${
                        isActive ? 'bg-white text-raakky-red' : 'bg-raakky-red text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Active Shared Shop Account + Device Footer */}
      <div className="p-3.5 m-3 rounded-xl bg-surface-subtle border border-line text-xs">
        <div className="font-bold text-ink-primary truncate">{t.brandName}</div>
        <div className="text-ink-muted truncate mt-0.5">
          {deviceLabel || user?.username || 'Shop Counter'}
        </div>
      </div>
    </aside>
  );
};
