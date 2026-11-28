import React, { useState } from 'react';
import { CheckCircle2, Download, ExternalLink, QrCode } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useLanguage } from '../../contexts/LanguageContext';

const APP_A_URL = 'https://raakky-app-a.pages.dev';

interface InstallAppCardProps {
  compact?: boolean;
}

export const InstallAppCard: React.FC<InstallAppCardProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isInstalling, isIOS, promptInstall } = usePWAInstall();
  const { language } = useLanguage();
  const isTamil = language === 'ta';
  const [showInstallFallback, setShowInstallFallback] = useState(false);
  const [showQr, setShowQr] = useState(!compact);

  const handleInstallAction = async () => {
    if (isInstallable) {
      const outcome = await promptInstall();
      if (outcome !== 'unavailable') return;
    }
    setShowInstallFallback((prev) => !prev);
  };

  if (compact && isInstalled) {
    return null;
  }

  if (compact) {
    return (
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface-card p-3.5 space-y-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink-primary truncate">
              {isTamil ? 'தி ராக்கி சிக்கன் செயலி' : 'The Raakky Chicken App'}
            </p>
            <p className="text-[11px] text-ink-muted truncate">
              {isTamil
                ? 'உங்கள் சாதனத்தில் நேரடியாக நிறுவுங்கள்'
                : 'Quick home-screen access on staff devices'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowQr((prev) => !prev)}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-line text-xs font-medium text-ink-primary hover:bg-surface-subtle inline-flex items-center gap-1.5 transition"
              aria-expanded={showQr}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>QR</span>
            </button>
            <button
              type="button"
              onClick={handleInstallAction}
              disabled={isInstalling}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 transition shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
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
          </div>
        </div>

        {!isInstalled && !isInstallable && showInstallFallback && (
          <p className="text-xs text-ink-muted leading-relaxed">
            {isIOS
              ? isTamil
                ? 'Safari-இல் Share (⎋) → "Add to Home Screen" என்பதைத் தட்டவும்.'
                : 'In Safari, tap Share (⎋) and select "Add to Home Screen".'
              : isTamil
                ? 'உலாவி மெனுவில் "Install app" அல்லது "Add to Home screen" என்பதைத் தேர்ந்தெடுக்கவும்.'
                : 'Use your browser menu → "Install app", or scan with your phone camera.'}
          </p>
        )}

        {showQr && (
          <div className="pt-2 border-t border-line flex flex-col items-center gap-2 text-center">
            <div className="bg-white p-2 rounded-xl border border-neutral-200 shadow-sm">
              <img
                src="/images/raakky-app-a-qr.png"
                alt="QR code to open The Raakky Chicken Shop Operations app"
                className="w-32 h-32 object-contain"
              />
            </div>
            <a
              href={APP_A_URL}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] font-medium text-raakky-red hover:underline inline-flex items-center gap-1"
            >
              <span>{APP_A_URL}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-surface-card p-5 space-y-4 shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <img
            src="/images/raakky-brand-badge.png"
            alt="The Raakky Chicken"
            className="w-11 h-11 rounded-xl object-contain bg-white p-1 border border-neutral-200 shrink-0"
          />
          <div>
            <h3 className="text-base font-bold text-ink-primary">
              {isTamil ? 'தி ராக்கி சிக்கன் செயலியை நிறுவுங்கள்' : 'Install The Raakky Chicken App'}
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              {isTamil
                ? 'கடை செயல்பாடுகளை உடனுக்குடன் பார்க்க முகப்புத் திரையில் நிறுவுங்கள்.'
                : 'Install the Shop Operations PWA for instant home-screen and desktop launch.'}
            </p>
          </div>
        </div>

        <div className="shrink-0">
          {isInstalled ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" />
              <span>{isTamil ? 'நிறுவப்பட்டது' : 'Installed'}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={handleInstallAction}
              disabled={isInstalling}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition shadow-sm"
            >
              <Download className="w-4 h-4" />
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
        </div>
      </div>

      {!isInstalled && !isInstallable && showInstallFallback && (
        <p className="text-xs text-ink-muted bg-surface-subtle border border-line rounded-xl px-3 py-2">
          {isIOS
            ? isTamil
              ? 'Safari-இல் Share (⎋) → "Add to Home Screen" என்பதைத் தட்டவும்.'
              : 'In Safari, tap Share (⎋) and select "Add to Home Screen".'
            : isTamil
              ? 'உலாவி மெனுவில் "Install app" என்பதைத் தேர்ந்தெடுக்கவும் அல்லது மொபைலில் ஸ்கேன் செய்யவும்.'
              : 'Use your browser menu → "Install app", or scan with your phone camera.'}
        </p>
      )}

      <div className="pt-3 border-t border-line flex flex-col sm:flex-row items-center gap-4">
        <div className="bg-white p-2.5 rounded-xl border border-neutral-200 shadow-sm shrink-0">
          <img
            src="/images/raakky-app-a-qr.png"
            alt="Scan QR code to open The Raakky Chicken Shop Operations"
            className="w-36 h-36 object-contain"
          />
        </div>
        <div className="space-y-1.5 text-center sm:text-left">
          <p className="text-sm font-semibold text-ink-primary">
            {isTamil ? 'மொபைலில் ஸ்கேன் செய்து திறக்கவும்' : 'Scan QR on Staff Phone or Tablet'}
          </p>
          <p className="text-xs text-ink-muted leading-relaxed">
            {isTamil
              ? 'உங்கள் போன் கேமரா மூலம் ஸ்கேன் செய்து நேரடியாகத் திறந்து நிறுவுங்கள்.'
              : 'Scan with any camera or QR scanner to open The Raakky Chicken Operations directly on another device.'}
          </p>
          <a
            href={APP_A_URL}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-raakky-red hover:underline inline-flex items-center gap-1 pt-0.5"
          >
            <span>{APP_A_URL}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
