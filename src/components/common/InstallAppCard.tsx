import React, { useState } from 'react';
import { CheckCircle2, Download, ExternalLink, QrCode } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

const APP_A_URL = 'https://raakky-app-a.pages.dev';

interface InstallAppCardProps {
  compact?: boolean;
}

export const InstallAppCard: React.FC<InstallAppCardProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isInstalling, isIOS, promptInstall } = usePWAInstall();
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(!compact);

  const handleInstallClick = async () => {
    setFallbackNotice(null);
    const outcome = await promptInstall();
    if (outcome === 'unavailable') {
      setFallbackNotice(
        isIOS
          ? 'In Safari, tap Share and choose "Add to Home Screen".'
          : 'If your browser does not prompt automatically, open the browser menu and select "Install app".'
      );
    }
  };

  if (compact && isInstalled) {
    return null;
  }

  if (compact) {
    return (
      <div className="w-full max-w-md rounded-2xl border border-neutral-500/25 bg-neutral-500/5 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink-primary truncate">
              The Raakky Chicken App
            </p>
            <p className="text-[11px] text-ink-muted truncate">
              Quick home-screen access on staff devices
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowQr((prev) => !prev)}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-neutral-500/30 text-xs font-medium text-ink-primary hover:bg-neutral-500/10 inline-flex items-center gap-1.5 transition"
              aria-expanded={showQr}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>QR</span>
            </button>
            <button
              type="button"
              onClick={handleInstallClick}
              disabled={isInstalling}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 transition shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isInstalling ? 'Installing...' : 'Install App'}</span>
            </button>
          </div>
        </div>

        {fallbackNotice && (
          <p className="text-xs text-ink-muted leading-relaxed">{fallbackNotice}</p>
        )}

        {showQr && (
          <div className="pt-2 border-t border-neutral-500/20 flex flex-col items-center gap-2 text-center">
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
    <div className="rounded-2xl border border-neutral-500/25 bg-neutral-500/5 p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <img
            src="/images/raakky-brand-badge.png"
            alt="The Raakky Chicken"
            className="w-11 h-11 rounded-xl object-contain bg-white p-1 border border-neutral-200 shrink-0"
          />
          <div>
            <h3 className="text-base font-bold text-ink-primary">
              Install The Raakky Chicken App
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Install the Shop Operations PWA for instant home-screen and desktop launch.
            </p>
          </div>
        </div>

        <div className="shrink-0">
          {isInstalled ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" />
              <span>App Installed</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={handleInstallClick}
              disabled={isInstalling}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>{isInstalling ? 'Installing...' : 'Install App'}</span>
            </button>
          )}
        </div>
      </div>

      {!isInstalled && !isInstallable && fallbackNotice && (
        <p className="text-xs text-ink-muted bg-neutral-500/10 rounded-xl px-3 py-2">
          {fallbackNotice}
        </p>
      )}

      <div className="pt-3 border-t border-neutral-500/20 flex flex-col sm:flex-row items-center gap-4">
        <div className="bg-white p-2.5 rounded-xl border border-neutral-200 shadow-sm shrink-0">
          <img
            src="/images/raakky-app-a-qr.png"
            alt="Scan QR code to open The Raakky Chicken Shop Operations"
            className="w-36 h-36 object-contain"
          />
        </div>
        <div className="space-y-1.5 text-center sm:text-left">
          <p className="text-sm font-semibold text-ink-primary">
            Scan QR on Staff Phone or Tablet
          </p>
          <p className="text-xs text-ink-muted leading-relaxed">
            Scan with any camera or QR scanner to open The Raakky Chicken Operations directly on another device.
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
