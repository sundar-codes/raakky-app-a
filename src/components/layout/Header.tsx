import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BellRing, Download, PauseCircle, PlayCircle, Volume2, VolumeX, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLanguage } from '../../contexts/LanguageContext';
import { useNotification } from '../../contexts/NotificationContext';
import { useShop } from '../../contexts/ShopContext';
import { useConnection } from '../../contexts/ConnectionContext';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { BrandLogo } from '../common/BrandLogo';
import { ConnectionBadge } from '../common/ConnectionBadge';

export const Header: React.FC = () => {
  const { language, t } = useLanguage();
  const { prefs, updatePrefs } = useNotification();
  const { settings, pendingOrderCount, latestIncomingAlert, dismissIncomingAlert, togglePause } = useShop();
  const { isOffline } = useConnection();
  const { isInstallable, isInstalled, promptInstall } = usePWAInstall();
  const navigate = useNavigate();
  const location = useLocation();

  const handleInstallAction = async () => {
    if (isInstallable) {
      const outcome = await promptInstall();
      if (outcome !== 'unavailable') return;
    }
    navigate('/install');
  };

  const handleQuickPauseToggle = () => {
    if (!settings || isOffline) return;
    if (settings.orderAcceptancePaused) {
      togglePause(false);
    } else {
      navigate('/settings');
    }
  };

  const showFloatingBanner =
    latestIncomingAlert &&
    !location.pathname.includes(latestIncomingAlert.orderId);

  return (
    <>
      <header className="sticky top-0 z-30 bg-surface-header text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
          {/* Left: Brand Identity */}
          <Link to="/orders" className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size="sm" />
            <div className="flex flex-col min-w-0">
              <span className="font-heading font-extrabold text-lg sm:text-xl tracking-wide uppercase leading-none text-white truncate">
                {t.brandName}
              </span>
              <span className="text-[10px] font-medium text-white/65 tracking-wider uppercase truncate hidden sm:inline">
                {t.appTitle}
              </span>
            </div>
          </Link>

          {/* Right: Shop Status + Connection Indicator */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
            {settings && (
              <button
                type="button"
                onClick={handleQuickPauseToggle}
                disabled={isOffline}
                title={
                  settings.orderAcceptancePaused
                    ? 'Orders Paused — Tap to Resume'
                    : 'Shop Open — Configure in Settings'
                }
                className={`items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border transition disabled:opacity-50 ${
                  settings.orderAcceptancePaused
                    ? 'inline-flex bg-amber-500/20 border-amber-400/50 text-amber-300'
                    : settings.isOpen
                    ? 'hidden sm:inline-flex bg-white/10 border-white/15 text-white/90 hover:bg-white/15'
                    : 'inline-flex bg-zinc-800 border-zinc-700 text-zinc-300'
                }`}
              >
                {settings.orderAcceptancePaused ? (
                  <>
                    <PlayCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{t.shopPaused}</span>
                  </>
                ) : (
                  <>
                    <PauseCircle className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                    <span className="hidden md:inline">{t.shopOpen}</span>
                  </>
                )}
              </button>
            )}

            <ConnectionBadge />

            {!isInstalled && (
              <button
                type="button"
                onClick={handleInstallAction}
                title={language === 'ta' ? 'செயலியை நிறுவு' : 'Install The Raakky Chicken App'}
                aria-label={language === 'ta' ? 'செயலியை நிறுவு' : 'Install App'}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-white/10 border border-white/15 text-white hover:bg-white/20 transition"
              >
                <Download className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="hidden sm:inline">
                  {language === 'ta' ? 'நிறுவு' : 'Install App'}
                </span>
                <span className="sm:hidden">
                  {language === 'ta' ? 'நிறுவு' : 'Install'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
              title={`${t.soundAlerts}: ${prefs.soundEnabled ? 'On' : 'Off'}`}
              aria-label={`${t.soundAlerts}: ${prefs.soundEnabled ? 'On' : 'Off'}`}
              className={`p-1.5 rounded-full border transition ${
                prefs.soundEnabled
                  ? 'bg-white/10 border-white/15 text-white hover:bg-white/15'
                  : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {prefs.soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
            </button>

            {/* Incoming badge shortcut */}
            {pendingOrderCount > 0 && (
              <Link
                to="/orders"
                aria-label={`${pendingOrderCount} ${t.incomingOrders}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-raakky-red text-white text-xs font-bold shadow-sm hover:bg-raakky-red-dark transition"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>{pendingOrderCount}</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Live New Order Notification Strip (visible across tabs with View Order + See All) */}
      <AnimatePresence>
        {showFloatingBanner && latestIncomingAlert && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-amber-50 dark:bg-amber-950/50 border-b border-amber-300 dark:border-amber-700/60 overflow-hidden z-20"
          >
            <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0 text-amber-950 dark:text-amber-100">
                <span className="w-2 h-2 rounded-full bg-raakky-red animate-pulse flex-shrink-0" />
                <span className="font-bold truncate">
                  {language === 'ta' ? 'புதிய ஆர்டர்' : 'New Order'}: {latestIncomingAlert.orderNumber} ·{' '}
                  {latestIncomingAlert.customerName} (₹{latestIncomingAlert.finalTotal})
                </span>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    navigate(`/orders/${latestIncomingAlert.orderId}`);
                    dismissIncomingAlert();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-raakky-red hover:bg-raakky-red-dark text-white font-bold transition"
                >
                  {language === 'ta' ? 'ஆர்டரைப் பார்' : 'View Order'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/orders');
                    dismissIncomingAlert();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-surface-card border border-line-strong text-ink-primary font-semibold transition"
                >
                  {t.seeAll}
                </button>
                <button
                  type="button"
                  onClick={dismissIncomingAlert}
                  className="p-1 text-amber-800 dark:text-amber-200 hover:bg-amber-200/40 rounded-lg"
                  aria-label={t.close}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
