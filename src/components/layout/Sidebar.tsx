import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Receipt,
  UtensilsCrossed,
  BarChart3,
  Settings,
  ChevronRight,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useShop } from '../../contexts/ShopContext';

interface SidebarProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isMobileOpen, onCloseMobile }) => {
  const { t } = useLanguage();
  const { pendingOrderCount } = useShop();

  const navItems = [
    {
      to: '/',
      label: t.navDashboard,
      icon: LayoutDashboard,
      badge: null,
    },
    {
      to: '/orders',
      label: t.navIncomingOrders,
      icon: ShoppingBag,
      badge: pendingOrderCount > 0 ? pendingOrderCount : null,
    },
    {
      to: '/invoices',
      label: t.navBillsInvoices,
      icon: Receipt,
      badge: null,
    },
    {
      to: '/products',
      label: t.navProductsPackages,
      icon: UtensilsCrossed,
      badge: null,
    },
    {
      to: '/reports',
      label: t.navReports,
      icon: BarChart3,
      badge: null,
    },
    {
      to: '/settings',
      label: t.navSettings,
      icon: Settings,
      badge: null,
    },
  ];

  const content = (
    <aside className="w-64 bg-white border-r border-neutral-200 flex flex-col h-full shadow-sm">
      <div className="p-4 border-b border-neutral-100 flex items-center justify-between">
        <span className="text-xs font-bold text-neutral-400 uppercase tracking-widest">
          Operations Menu
        </span>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `group flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-raakky-red text-white shadow-sm'
                    : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-5 h-5 flex-shrink-0 ${
                        isActive ? 'text-white' : 'text-neutral-500 group-hover:text-raakky-red'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>

                  {item.badge !== null ? (
                    <span
                      className={`flex items-center justify-center min-w-5 h-5 px-1.5 text-xs font-bold rounded-full ${
                        isActive
                          ? 'bg-white text-raakky-red'
                          : 'bg-raakky-red text-white animate-pulse'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : (
                    <ChevronRight
                      className={`w-4 h-4 opacity-0 group-hover:opacity-100 transition ${
                        isActive ? 'text-white/70 opacity-100' : 'text-neutral-400'
                      }`}
                    />
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Info */}
      <div className="p-3 border-t border-neutral-100 text-[11px] text-neutral-500 bg-neutral-50">
        <div className="font-semibold text-neutral-700">The Raakky Chicken</div>
        <div className="text-neutral-400">Coimbatore • Press Colony</div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-[calc(100vh-53px)] sticky top-[53px]">
        {content}
      </div>

      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white z-50">
            {content}
          </div>
        </div>
      )}
    </>
  );
};
