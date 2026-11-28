import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  QrCode,
  ShoppingBag,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';

export const InstallApp: React.FC = () => {
  const { isInstallable, isInstalled, isInstalling, isIOS, promptInstall } = usePWAInstall();
  const { language } = useLanguage();
  const { isAuthenticated } = useAuth();
  const isTamil = language === 'ta';
  const [showFallbackHint, setShowFallbackHint] = useState(false);

  const handleInstallClick = async () => {
    if (isInstallable) {
      const outcome = await promptInstall();
      if (outcome === 'unavailable') {
        setShowFallbackHint(true);
      }
      return;
    }
    setShowFallbackHint((prev) => !prev);
  };

  return (
    <div className="min-h-screen bg-surface-bg text-ink-primary py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to={isAuthenticated ? '/orders' : '/login'}
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-muted hover:text-ink-primary transition-colors"
          >
            <ArrowLeft size={16} />
            <span>
              {isAuthenticated
                ? isTamil
                  ? 'ஆர்டர்களுக்குச் செல்'
                  : 'Back to Orders'
                : isTamil
                  ? 'உள்நுழைவுக்குச் செல்'
                  : 'Back to Sign In'}
            </span>
          </Link>
          <span className="text-[11px] font-bold uppercase tracking-widest text-raakky-red bg-raakky-red/10 px-3 py-1 rounded-full">
            The Raakky Chicken · Ops
          </span>
        </div>

        <div className="rounded-3xl bg-surface-card border border-line p-6 sm:p-8 shadow-sm text-center space-y-5 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-raakky-red via-red-600 to-raakky-red-dark" />

          <img
            src="/images/raakky-brand-badge.png"
            alt="The Raakky Chicken"
            className="w-20 h-20 mx-auto object-contain rounded-full shadow-sm bg-white p-1 border border-neutral-200"
          />

          <div>
            <h1 className="font-heading font-black text-2xl sm:text-3xl tracking-tight text-ink-primary uppercase">
              {isTamil ? 'தி ராக்கி சிக்கன் — கடை செயலி' : 'The Raakky Chicken'}
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-ink-muted max-w-md mx-auto">
              {isTamil
                ? 'உங்கள் கடை சாதனத்தில் நேரடியாக நிறுவி ஆர்டர்களை விரைவாக நிர்வகிக்கவும்.'
                : 'Shop Operations — install directly to your device home screen for fast order management.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            {isInstalled ? (
              <div className="inline-flex items-center gap-2 bg-emerald-600 text-white px-6 py-3.5 rounded-2xl font-heading font-black text-xs uppercase tracking-wider shadow-sm">
                <CheckCircle2 size={18} />
                <span>{isTamil ? 'செயலி நிறுவப்பட்டது' : 'App Installed'}</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleInstallClick}
                disabled={isInstalling}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-60 text-white px-8 py-3.5 rounded-2xl font-heading font-black text-sm uppercase tracking-wider shadow-sm active:scale-95 transition-all"
              >
                <Download size={18} />
                <span>
                  {isInstalling
                    ? isTamil
                      ? 'நிறுவப்படுகிறது...'
                      : 'Installing...'
                    : isTamil
                      ? 'செயலியை நிறுவு'
                      : 'Install App'}
                </span>
              </button>
            )}

            <Link
              to={isAuthenticated ? '/orders' : '/login'}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-surface-subtle hover:bg-line text-ink-primary px-6 py-3.5 rounded-2xl font-heading font-bold text-xs uppercase tracking-wider transition-colors border border-line"
            >
              <ShoppingBag size={16} />
              <span>
                {isAuthenticated
                  ? isTamil
                    ? 'ஆர்டர்கள்'
                    : 'Open Orders'
                  : isTamil
                    ? 'உள்நுழைக'
                    : 'Staff Sign In'}
              </span>
            </Link>
          </div>

          {!isInstalled && !isInstallable && showFallbackHint && (
            <p className="text-xs text-ink-muted bg-surface-subtle border border-line rounded-2xl px-4 py-3 max-w-md mx-auto">
              {isIOS
                ? isTamil
                  ? 'Safari-இல் Share (⎋) → "Add to Home Screen" என்பதைத் தட்டவும்.'
                  : 'In Safari, tap Share (⎋) and select "Add to Home Screen".'
                : isTamil
                  ? 'உலாவி மெனுவில் "Install app" அல்லது "Add to Home screen" என்பதைத் தேர்ந்தெடுக்கவும்.'
                  : 'Use your browser menu and choose "Install app" or "Add to Home screen".'}
            </p>
          )}

          <div className="pt-4 border-t border-line flex flex-col items-center">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-raakky-red mb-3">
              <QrCode size={14} />
              <span>{isTamil ? 'ஸ்கேன் செய்து திறக்கவும்' : 'Scan to Open Directly'}</span>
            </div>
            <div className="p-2.5 bg-white rounded-2xl border border-neutral-200 shadow-sm">
              <img
                src="/images/raakky-app-a-qr.png"
                alt="The Raakky Chicken Shop Operations QR Code"
                className="w-44 h-44 object-contain rounded-xl"
              />
            </div>
            <a
              href="https://raakky-app-a.pages.dev"
              className="mt-2.5 text-[11px] font-mono text-ink-muted hover:text-raakky-red"
            >
              https://raakky-app-a.pages.dev
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
