import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, History as HistoryIcon, RefreshCw, Search, WifiOff, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useShop } from '../contexts/ShopContext';
import { useConnection } from '../contexts/ConnectionContext';
import { OrderCard } from '../components/orders/OrderCard';
import { OrdersListSkeleton } from '../components/common/LoadingSkeletons';
import { formatRelativeTime } from '../utils/orderUi';

type HistoryStatusFilter = 'ALL' | 'COMPLETED' | 'CANCELLED' | 'REJECTED';
type DateRangeFilter = 'all' | 'today' | '7d' | '30d';

export const HistoryPage: React.FC = () => {
  const { language, t } = useLanguage();
  const {
    historyOrders,
    isInitialLoading,
    isRefreshing,
    isUsingCachedData,
    refreshOrders,
  } = useShop();
  const { isOffline, lastSyncedAt, attemptReconnect } = useConnection();

  const [statusFilter, setStatusFilter] = useState<HistoryStatusFilter>('ALL');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    return historyOrders.filter((ord) => {
      if (statusFilter !== 'ALL' && ord.status !== statusFilter) return false;

      if (dateRange !== 'all') {
        const ts = new Date(ord.createdAt).getTime();
        if (dateRange === 'today' && ts < startOfToday.getTime()) return false;
        if (dateRange === '7d' && ts < now - 7 * 86400 * 1000) return false;
        if (dateRange === '30d' && ts < now - 30 * 86400 * 1000) return false;
      }

      if (q) {
        const hit =
          ord.orderNumber.toLowerCase().includes(q) ||
          ord.customerName.toLowerCase().includes(q) ||
          ord.customerPhone.toLowerCase().includes(q);
        if (!hit) return false;
      }

      return true;
    });
  }, [historyOrders, statusFilter, dateRange, searchQuery]);

  const completedCount = historyOrders.filter((o) => o.status === 'COMPLETED').length;
  const cancelledCount = historyOrders.filter((o) => o.status === 'CANCELLED').length;
  const rejectedCount = historyOrders.filter((o) => o.status === 'REJECTED').length;

  const statusTabs: Array<{ key: HistoryStatusFilter; label: string; count: number }> = [
    { key: 'ALL', label: t.all, count: historyOrders.length },
    { key: 'COMPLETED', label: t.completed, count: completedCount },
    { key: 'CANCELLED', label: t.cancelled, count: cancelledCount },
    { key: 'REJECTED', label: t.rejected, count: rejectedCount },
  ];

  const dateTabs: Array<{ key: DateRangeFilter; label: string }> = [
    { key: 'all', label: t.all },
    { key: 'today', label: language === 'ta' ? 'இன்று' : 'Today' },
    { key: '7d', label: language === 'ta' ? '7 நாட்கள்' : '7 Days' },
    { key: '30d', label: language === 'ta' ? '30 நாட்கள்' : '30 Days' },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-heading font-extrabold text-2xl uppercase tracking-wide text-ink-primary">
            {t.historyHeading}
          </h1>
          <p className="text-xs text-ink-muted tabular-nums">
            {completedCount} {t.completed} · {cancelledCount} {t.cancelled} · {rejectedCount}{' '}
            {t.rejected}
          </p>
        </div>

        <button
          type="button"
          disabled={isOffline || isRefreshing}
          onClick={() => refreshOrders(false)}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-line-strong bg-surface-card hover:bg-surface-subtle disabled:opacity-50 text-ink-primary text-xs font-bold inline-flex items-center gap-1.5 transition"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-raakky-red' : ''}`} />
          <span>{t.refresh}</span>
        </button>
      </div>

      {/* Offline Cached Data Notice */}
      {(isOffline || isUsingCachedData) && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950 dark:text-amber-100">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 flex-shrink-0" />
            <span>
              {t.connectionOffline}
              {lastSyncedAt ? ` · ${t.lastSynced}: ${formatRelativeTime(lastSyncedAt)}` : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={() => attemptReconnect()}
            className="px-3 py-1 rounded-lg bg-amber-900 dark:bg-amber-600 text-white font-bold"
          >
            {t.retry}
          </button>
        </div>
      )}

      {/* Search + Status & Date Filter Card */}
      <div className="bg-surface-card rounded-2xl border border-line p-3.5 sm:p-4 space-y-3 shadow-card">
        <div className="relative">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`${t.searchOrders} (#, name, phone)...`}
            className="w-full min-h-[42px] bg-surface-bg border border-line-strong rounded-xl pl-9 pr-8 py-2 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-raakky-red/20 focus:border-raakky-red transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink-primary"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Status Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {statusTabs.map((tab) => {
              const selected = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition ${
                    selected
                      ? 'bg-raakky-red text-white shadow-2xs'
                      : 'bg-surface-subtle text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                      selected ? 'bg-white/20 text-white' : 'bg-surface-card text-ink-primary'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Date Range Selector */}
          <div className="flex items-center gap-1 bg-surface-subtle p-1 rounded-xl border border-line">
            <Calendar className="w-3.5 h-3.5 text-ink-muted ml-1.5 mr-0.5" />
            {dateTabs.map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => setDateRange(d.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition whitespace-nowrap ${
                  dateRange === d.key
                    ? 'bg-surface-card text-ink-primary shadow-2xs'
                    : 'text-ink-muted hover:text-ink-primary'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results List */}
      {isInitialLoading ? (
        <OrdersListSkeleton count={4} />
      ) : filteredHistory.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-surface-card border border-line rounded-2xl p-10 text-center"
        >
          <HistoryIcon className="w-9 h-9 text-ink-muted mx-auto mb-2 opacity-60" />
          <p className="text-sm font-bold text-ink-primary">{t.noHistoryOrders}</p>
          <p className="text-xs text-ink-muted mt-0.5">
            Completed, cancelled and rejected orders appear here.
          </p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          <AnimatePresence>
            {filteredHistory.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                isOffline={isOffline}
                busyOrderId={null}
                detailOrigin="history"
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};
