import React from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useConnection } from '../../contexts/ConnectionContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { formatRelativeTime } from '../../utils/orderUi';

interface ConnectionBadgeProps {
  compact?: boolean;
  variant?: 'header' | 'surface';
}

export const ConnectionBadge: React.FC<ConnectionBadgeProps> = ({
  compact = false,
  variant = 'header',
}) => {
  const { state, isOffline, isReconnecting, lastSyncedAt, attemptReconnect } = useConnection();
  const { t } = useLanguage();

  const lastSyncedText = lastSyncedAt
    ? `${t.lastSynced}: ${formatRelativeTime(lastSyncedAt)}`
    : t.connectionOffline;

  const isHeader = variant === 'header';

  if (isReconnecting) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold whitespace-nowrap transition-colors ${
          isHeader
            ? 'bg-amber-500/15 border-amber-400/35 text-amber-300'
            : 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700/60 text-amber-800 dark:text-amber-300'
        }`}
      >
        <RefreshCw className="w-3.5 h-3.5 animate-spin flex-shrink-0" />
        <span>{t.connectionReconnecting}</span>
      </div>
    );
  }

  if (isOffline) {
    return (
      <button
        type="button"
        onClick={() => attemptReconnect()}
        title={`${lastSyncedText} — Tap to reconnect`}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold transition whitespace-nowrap ${
          isHeader
            ? 'bg-red-500/20 border-red-400/40 text-red-200 hover:bg-red-500/30'
            : 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-800/70 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/70'
        }`}
      >
        <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
        <WifiOff className="w-3 h-3 sm:hidden flex-shrink-0" />
        <span>{t.connectionOffline}</span>
        {!compact && lastSyncedAt && (
          <span className="hidden md:inline text-[11px] opacity-85 font-normal tabular-nums">
            · {formatRelativeTime(lastSyncedAt)}
          </span>
        )}
      </button>
    );
  }

  return (
    <div
      role="status"
      aria-label={t.connectionOnline}
      title={lastSyncedAt ? `${t.lastSynced}: ${new Date(lastSyncedAt).toLocaleTimeString()}` : t.connectionOnline}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold whitespace-nowrap transition-colors ${
        isHeader
          ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
          : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-300'
      }`}
    >
      <span className="relative flex h-2 w-2 flex-shrink-0">
        {state === 'online' && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60" />
        )}
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
      </span>
      <span>{t.connectionOnline}</span>
      {!compact && lastSyncedAt && (
        <span className="hidden md:inline text-[11px] opacity-85 font-normal tabular-nums">
          · {formatRelativeTime(lastSyncedAt)}
        </span>
      )}
    </div>
  );
};
