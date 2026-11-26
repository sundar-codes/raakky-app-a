import React from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { History, Settings, ShoppingBag } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useShop } from '../../contexts/ShopContext';

export const MobileNav: React.FC = () => {
  const { t } = useLanguage();
  const { pendingOrderCount } = useShop();

  const items = [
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
    <nav
      aria-label="Mobile Bottom Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface-card/95 backdrop-blur-md border-t border-line shadow-nav-bottom pb-safe"
    >
      <div className="grid grid-cols-3 h-16 max-w-md mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-0.5 text-xs font-semibold transition ${
                  isActive ? 'text-raakky-red' : 'text-ink-muted hover:text-ink-primary'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="mobile-nav-indicator"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      className="absolute top-0 w-10 h-0.5 rounded-full bg-raakky-red"
                    />
                  )}
                  <div className="relative">
                    <Icon className="w-5 h-5" />
                    {item.badge !== null && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-raakky-red text-white text-[10px] font-extrabold flex items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] leading-none mt-0.5">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
