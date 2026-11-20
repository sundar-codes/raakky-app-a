import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Languages,
  LogOut,
  PauseCircle,
  PlayCircle,
  Menu,
  Clock,
  Store,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { useShop } from '../../contexts/ShopContext';
import { useNotification } from '../../contexts/NotificationContext';

interface HeaderProps {
  onToggleMobileMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleMobileMenu }) => {
  const { language, setLanguage, t } = useLanguage();
  const { user, logout } = useAuth();
  const { settings, pendingOrderCount, togglePause, lastPolledAt } = useShop();
  const { showConfirmDialog } = useNotification();
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [pauseReasonEn, setPauseReasonEn] = useState(settings?.pauseReasonEn || 'Heavy morning rush at counter. Resuming soon.');
  const [pauseReasonTa, setPauseReasonTa] = useState(settings?.pauseReasonTa || 'கடையில் தற்போது கூட்டம் அதிகமாக உள்ளது. விரைவில் தொடங்கும்.');

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ta' : 'en');
  };

  const handlePauseToggle = () => {
    if (!settings) return;
    if (settings.orderAcceptancePaused) {
      showConfirmDialog({
        titleEn: 'Resume Order Acceptance?',
        titleTa: 'ஆர்டர்களை மீண்டும் தொடங்கவா?',
        messageEn: 'Customers on App B will be able to submit fresh orders immediately.',
        messageTa: 'App B வாடிக்கையாளர்கள் உடனடியாக புதிய ஆர்டர்களை சமர்ப்பிக்க முடியும்.',
        confirmLabelEn: 'Resume Orders',
        confirmLabelTa: 'மீண்டும் தொடங்கு',
        onConfirm: () => togglePause(false),
      });
    } else {
      setShowPauseModal(true);
    }
  };

  const submitPause = async (e: React.FormEvent) => {
    e.preventDefault();
    await togglePause(true, pauseReasonEn, pauseReasonTa);
    setShowPauseModal(false);
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-neutral-900 border-b border-neutral-800 text-white shadow-sm">
        <div className="flex items-center justify-between px-4 sm:px-6 py-2.5">
          {/* Left: Mobile Menu button & Branding */}
          <div className="flex items-center gap-3">
            <button
              onClick={onToggleMobileMenu}
              className="lg:hidden p-2 text-neutral-400 hover:text-white rounded-lg focus:outline-none"
              aria-label="Toggle navigation drawer"
            >
              <Menu className="w-6 h-6" />
            </button>

            <Link to="/" className="flex items-center gap-2.5 group">
              <img src="/logo.svg" alt="Raakky Logo" className="w-8 h-8 rounded drop-shadow" />
              <div className="flex flex-col">
                <span className="font-heading font-black tracking-wider text-xl uppercase leading-tight text-white group-hover:text-raakky-orange transition">
                  {t.brandName}
                </span>
                <span className="text-[10px] font-medium text-raakky-orange uppercase tracking-widest hidden sm:inline">
                  {t.appTitle}
                </span>
              </div>
            </Link>
          </div>

          {/* Middle: Shop Operational Status Badge & Pause Switch */}
          <div className="flex items-center gap-2">
            {settings?.orderAcceptancePaused ? (
              <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/15 border border-amber-500/30 rounded-full text-amber-400 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                <span className="hidden sm:inline">{t.shopPaused}</span>
                <span className="sm:hidden">Paused</span>
              </div>
            ) : settings?.isOpen ? (
              <div className="flex items-center gap-1.5 px-3 py-1 bg-green-500/15 border border-green-500/30 rounded-full text-green-400 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-green-500" />
                <span className="hidden sm:inline">{t.shopOpen}</span>
                <span className="sm:hidden">Open</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-3 py-1 bg-neutral-800 border border-neutral-700 rounded-full text-neutral-400 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-neutral-500" />
                <span>{t.shopClosed}</span>
              </div>
            )}

            {/* Quick Pause/Resume button */}
            <button
              onClick={handlePauseToggle}
              title={settings?.orderAcceptancePaused ? t.shopResumePrompt : t.shopPausePrompt}
              className={`p-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 transition ${
                settings?.orderAcceptancePaused
                  ? 'border-green-600/50 bg-green-950/40 text-green-300 hover:bg-green-900/60'
                  : 'border-amber-600/50 bg-amber-950/40 text-amber-300 hover:bg-amber-900/60'
              }`}
            >
              {settings?.orderAcceptancePaused ? (
                <>
                  <PlayCircle className="w-4 h-4 text-green-400" />
                  <span className="hidden md:inline">{t.shopResumePrompt}</span>
                </>
              ) : (
                <>
                  <PauseCircle className="w-4 h-4 text-amber-400" />
                  <span className="hidden md:inline">{t.shopPausePrompt}</span>
                </>
              )}
            </button>
          </div>

          {/* Right: Sync Status, Orders Link, Language & Logout */}
          <div className="flex items-center gap-2 sm:gap-3">
            {lastPolledAt && (
              <div
                title={`Last synchronized: ${lastPolledAt.toLocaleTimeString()}`}
                className="hidden xl:flex items-center gap-1 text-[11px] text-neutral-400 font-mono"
              >
                <Clock className="w-3.5 h-3.5 text-neutral-500" />
                <span>Live Sync</span>
              </div>
            )}

            {/* Incoming Orders Link with Badge */}
            <Link
              to="/orders"
              className="relative p-2 text-neutral-300 hover:text-white hover:bg-neutral-800 rounded-lg transition"
              aria-label="Incoming Orders"
            >
              <Bell className="w-5 h-5" />
              {pendingOrderCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-5 h-5 px-1 bg-raakky-red text-white text-[11px] font-black rounded-full shadow-sm animate-pulse">
                  {pendingOrderCount}
                </span>
              )}
            </Link>

            {/* Language Toggle */}
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold transition"
              title="Change Language"
            >
              <Languages className="w-4 h-4 text-raakky-yellow" />
              <span>{language === 'en' ? 'தமிழ்' : 'English'}</span>
            </button>

            {/* Staff / Shop Manager Info */}
            <div className="hidden sm:flex items-center gap-2 border-l border-neutral-800 pl-3">
              <span className="text-xs font-bold text-neutral-200">
                {user?.fullName || 'Shop Manager'}
              </span>
            </div>

            <button
              onClick={logout}
              title={t.logout}
              className="p-2 text-neutral-400 hover:text-raakky-red hover:bg-neutral-800 rounded-lg transition"
              aria-label="Log Out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Modal: Pause Order Acceptance */}
      {showPauseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 text-neutral-900 border border-neutral-200">
            <h3 className="text-xl font-bold font-heading uppercase tracking-wide text-amber-700 mb-1">
              {t.shopPausePrompt}
            </h3>
            <p className="text-xs text-neutral-600 mb-4">
              Enter the reason shown to customers on App B when they attempt to browse or checkout.
            </p>
            <form onSubmit={submitPause} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-neutral-700 uppercase mb-1">
                  Reason in English
                </label>
                <input
                  type="text"
                  required
                  value={pauseReasonEn}
                  onChange={(e) => setPauseReasonEn(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 uppercase mb-1">
                  காரணம் (தமிழ்)
                </label>
                <input
                  type="text"
                  required
                  value={pauseReasonTa}
                  onChange={(e) => setPauseReasonTa(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPauseModal(false)}
                  className="px-4 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-100 rounded-lg"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg shadow-sm"
                >
                  {t.shopPausePrompt}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
