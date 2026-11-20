import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, ShoppingBag, Receipt, UtensilsCrossed, Settings } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useShop } from '../../contexts/ShopContext';

interface MobileNavProps {
  onOpenMoreMenu: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = () => {
  const { t } = useLanguage();
  const { pendingOrderCount } = useShop();

  const links = [
    { to: '/', label: t.navDashboard, icon: LayoutDashboard },
    { to: '/orders', label: t.navIncomingOrders, icon: ShoppingBag, badge: pendingOrderCount },
    { to: '/invoices', label: t.navBillsInvoices, icon: Receipt },
    { to: '/products', label: t.navProductsPackages, icon: UtensilsCrossed },
    { to: '/settings', label: t.navSettings, icon: Settings },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-neutral-200 shadow-lg pb-safe"
    >
      <div className="grid grid-cols-5 h-16">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center relative py-1 text-xs font-semibold transition ${
                  isActive ? 'text-raakky-red' : 'text-neutral-500 hover:text-neutral-900'
                }`
              }
            >
              <div className="relative">
                <Icon className="w-5 h-5 mb-0.5" />
                {link.badge && link.badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 flex items-center justify-center min-w-4 h-4 px-1 bg-raakky-red text-white text-[10px] font-black rounded-full animate-pulse shadow-sm">
                    {link.badge}
                  </span>
                ) : null}
              </div>
              <span className="text-[10px] truncate max-w-[64px] font-sans">
                {link.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
