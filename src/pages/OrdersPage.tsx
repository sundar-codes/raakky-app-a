import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  RefreshCw,
  Search,
  ShoppingBag,
  WifiOff,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useShop } from '../contexts/ShopContext';
import { useConnection } from '../contexts/ConnectionContext';
import { useNotification } from '../contexts/NotificationContext';
import { api } from '../services/api';
import { Order, OrderStatus } from '../types';
import { OrderCard } from '../components/orders/OrderCard';
import { RejectOrderModal } from '../components/orders/RejectOrderModal';
import { UpiVerificationPanel } from '../components/orders/UpiVerificationPanel';
import { OrdersListSkeleton } from '../components/common/LoadingSkeletons';
import {
  formatRelativeTime,
  getEffectivePaymentVerificationStatus,
  isUpiOrder,
} from '../utils/orderUi';

type OrderFilterKey = 'ALL' | 'PENDING' | 'ACCEPTED' | 'PREPARING' | 'READY' | 'UPI_VERIFY';

export const OrdersPage: React.FC = () => {
  const { language, t } = useLanguage();
  const {
    activeOrders,
    pendingOrderCount,
    isInitialLoading,
    isRefreshing,
    isUsingCachedData,
    syncError,
    refreshOrders,
    applyOrderUpdate,
  } = useShop();
  const { isOffline, lastSyncedAt, attemptReconnect } = useConnection();
  const { addToast, showConfirmDialog } = useNotification();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialFilter = (searchParams.get('filter')?.toUpperCase() as OrderFilterKey) || 'ALL';
  const [activeFilter, setActiveFilter] = useState<OrderFilterKey>(
    ['ALL', 'PENDING', 'ACCEPTED', 'PREPARING', 'READY', 'UPI_VERIFY'].includes(initialFilter)
      ? initialFilter
      : 'ALL'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [rejectTargetOrder, setRejectTargetOrder] = useState<Order | null>(null);

  const handleFilterChange = (next: OrderFilterKey) => {
    setActiveFilter(next);
    if (next === 'ALL') {
      searchParams.delete('filter');
    } else {
      searchParams.set('filter', next.toLowerCase());
    }
    setSearchParams(searchParams, { replace: true });
  };

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeOrders.filter((ord) => {
      if (activeFilter === 'PENDING' && ord.status !== 'PENDING') return false;
      if (activeFilter === 'ACCEPTED' && ord.status !== 'ACCEPTED') return false;
      if (activeFilter === 'PREPARING' && ord.status !== 'PREPARING') return false;
      if (
        activeFilter === 'READY' &&
        ord.status !== 'READY_FOR_PICKUP' &&
        ord.status !== 'OUT_FOR_DELIVERY'
      ) {
        return false;
      }
      if (
        activeFilter === 'UPI_VERIFY' &&
        (!isUpiOrder(ord) ||
          getEffectivePaymentVerificationStatus(ord) === 'paid' ||
          ord.paymentStatus === 'PAID')
      ) {
        return false;
      }

      if (q) {
        const matches =
          ord.orderNumber.toLowerCase().includes(q) ||
          ord.customerName.toLowerCase().includes(q) ||
          ord.customerPhone.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [activeOrders, activeFilter, searchQuery]);

  const incomingList = useMemo(
    () => filteredOrders.filter((o) => o.status === 'PENDING'),
    [filteredOrders]
  );
  const processingList = useMemo(
    () => filteredOrders.filter((o) => o.status !== 'PENDING'),
    [filteredOrders]
  );

  // Actions
  const handleAccept = (order: Order) => {
    if (isOffline) {
      addToast('warning', t.connectionOffline, t.connectionOffline, t.offlineActionDisabled);
      return;
    }

    showConfirmDialog({
      titleEn: `${t.confirmAcceptTitle} (${order.orderNumber})`,
      titleTa: `${t.confirmAcceptTitle} (${order.orderNumber})`,
      messageEn: `${order.customerName} · ₹${order.finalTotal}. ${t.confirmAcceptMsg}`,
      messageTa: `${order.customerName} · ₹${order.finalTotal}. ${t.confirmAcceptMsg}`,
      confirmLabelEn: t.acceptOrder,
      confirmLabelTa: t.acceptOrder,
      onConfirm: async () => {
        setBusyOrderId(order.id);
        try {
          const res = await api.acceptOrder(order.id);
          applyOrderUpdate(res.order);
          addToast(
            'success',
            `Accepted ${order.orderNumber}`,
            `ஏற்றுக்கொள்ளப்பட்டது ${order.orderNumber}`,
            res.invoice ? `Invoice ${res.invoice.invoiceNumber} created.` : 'Order moved to Accepted.',
            res.invoice ? `ரசீது ${res.invoice.invoiceNumber} உருவாக்கப்பட்டது.` : 'ஆர்டர் ஏற்றுக்கொள்ளப்பட்டது.'
          );
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Unable to accept order';
          addToast('error', 'Accept Failed', 'ஆர்டரை ஏற்க முடியவில்லை', msg, msg);
          refreshOrders(true);
        } finally {
          setBusyOrderId(null);
        }
      },
    });
  };

  const handleConfirmReject = async (reason: string) => {
    if (!rejectTargetOrder || isOffline) return;
    setBusyOrderId(rejectTargetOrder.id);
    try {
      const res = await api.rejectOrder(rejectTargetOrder.id, reason);
      applyOrderUpdate(res.order);
      addToast(
        'warning',
        `Rejected ${rejectTargetOrder.orderNumber}`,
        `நிராகரிக்கப்பட்டது ${rejectTargetOrder.orderNumber}`,
        'Order moved to History and customer notified.',
        'ஆர்டர் வரலாற்றுக்கு மாற்றப்பட்டது.'
      );
      setRejectTargetOrder(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reject order';
      addToast('error', 'Rejection Failed', 'நிராகரிப்பு தோல்வி', msg, msg);
      refreshOrders(true);
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleAdvanceStatus = (order: Order, nextStatus: OrderStatus) => {
    if (isOffline) {
      addToast('warning', t.connectionOffline, t.connectionOffline, t.offlineActionDisabled);
      return;
    }

    if (
      nextStatus === 'COMPLETED' &&
      isUpiOrder(order) &&
      getEffectivePaymentVerificationStatus(order) !== 'paid' &&
      order.paymentStatus !== 'PAID'
    ) {
      addToast(
        'warning',
        'Verify UPI Payment First',
        'முதலில் UPI பணத்தை சரிபார்க்கவும்',
        'Verify actual bank/UPI credit before marking delivery completed.'
      );
      return;
    }

    const executeUpdate = async () => {
      setBusyOrderId(order.id);
      try {
        const res = await api.updateOrderStatus(order.id, nextStatus);
        applyOrderUpdate(res.order);
        addToast(
          'success',
          `${order.orderNumber} Updated`,
          `${order.orderNumber} புதுப்பிக்கப்பட்டது`,
          `Status is now ${nextStatus.replace(/_/g, ' ')}.`,
          `ஆர்டர் நிலை மாற்றப்பட்டது.`
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Status update failed';
        addToast('error', 'Update Failed', 'புதுப்பிப்பு தோல்வி', msg, msg);
        refreshOrders(true);
      } finally {
        setBusyOrderId(null);
      }
    };

    if (nextStatus === 'COMPLETED') {
      showConfirmDialog({
        titleEn: `Complete ${order.orderNumber}?`,
        titleTa: `${order.orderNumber} நிறைவு செய்யவா?`,
        messageEn: `Confirm order for ${order.customerName} has been handed over / delivered.`,
        messageTa: `${order.customerName} ஆர்டர் வழங்கப்பட்டது என உறுதிசெய்யவும்.`,
        confirmLabelEn: t.markCompleted,
        confirmLabelTa: t.markCompleted,
        onConfirm: executeUpdate,
      });
    } else {
      executeUpdate();
    }
  };

  const handleVerifyUpiPayment = (
    order: Order,
    decision: 'paid' | 'unpaid' | 'failed',
    options?: { paymentReference?: string; notes?: string }
  ) => {
    if (isOffline) {
      addToast('warning', t.connectionOffline, t.connectionOffline, t.offlineActionDisabled);
      return;
    }

    const isMarkingPaid = decision === 'paid';
    showConfirmDialog({
      titleEn: isMarkingPaid
        ? `Confirm UPI Payment Received (${order.orderNumber})?`
        : decision === 'failed'
        ? `Mark UPI Payment Failed (${order.orderNumber})?`
        : `Keep UPI Order Unpaid (${order.orderNumber})?`,
      titleTa: isMarkingPaid
        ? `UPI பணவரவை உறுதி செய்யவா (${order.orderNumber})?`
        : `UPI பணம் வரவில்லை எனப் பதியவா?`,
      messageEn: isMarkingPaid
        ? `Confirm ₹${order.finalTotal.toFixed(2)} was actually credited to 8838868286@okbizaxis in your UPI app or bank account.`
        : 'Customer can retry UPI payment and delivery cannot be completed until payment is verified.',
      messageTa: isMarkingPaid
        ? `₹${order.finalTotal.toFixed(2)} தொகை 8838868286@okbizaxis கணக்கில் வரவு வைக்கப்பட்டுள்ளதா எனச் சரிபார்க்கவும்.`
        : 'வாடிக்கையாளர் மீண்டும் UPI மூலம் பணம் செலுத்தலாம்.',
      confirmLabelEn: isMarkingPaid
        ? 'Confirm Payment Received'
        : decision === 'failed'
        ? 'Mark Failed'
        : 'Keep Unpaid',
      confirmLabelTa: isMarkingPaid ? 'பணம் பெற்றதை உறுதி செய்' : 'உறுதி செய்',
      isDestructive: !isMarkingPaid,
      onConfirm: async () => {
        setBusyOrderId(order.id);
        try {
          const res = await api.verifyUpiPayment(order.id, {
            decision,
            paymentReference: options?.paymentReference,
            notes: options?.notes,
          });
          applyOrderUpdate(res.order);
          addToast(
            isMarkingPaid ? 'success' : 'warning',
            isMarkingPaid ? 'UPI Payment Verified' : 'UPI Verification Updated',
            isMarkingPaid ? 'UPI பணம் உறுதிசெய்யப்பட்டது' : 'UPI நிலை புதுப்பிக்கப்பட்டது',
            isMarkingPaid
              ? `Payment marked paid for ${order.orderNumber}.`
              : `Order ${order.orderNumber} updated to ${decision}.`
          );
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Payment verification update failed';
          addToast('error', 'Verification Failed', 'சரிபார்ப்பு தோல்வி', msg, msg);
          refreshOrders(true);
        } finally {
          setBusyOrderId(null);
        }
      },
    });
  };

  const acceptedCount = activeOrders.filter((o) => o.status === 'ACCEPTED').length;
  const preparingCount = activeOrders.filter((o) => o.status === 'PREPARING').length;
  const readyCount = activeOrders.filter(
    (o) => o.status === 'READY_FOR_PICKUP' || o.status === 'OUT_FOR_DELIVERY'
  ).length;
  const upiVerificationQueue = useMemo(
    () =>
      activeOrders
        .filter(
          (o) =>
            isUpiOrder(o) &&
            getEffectivePaymentVerificationStatus(o) !== 'paid' &&
            o.paymentStatus !== 'PAID'
        )
        .sort((a, b) => {
          const aPend = getEffectivePaymentVerificationStatus(a) === 'verification_pending' ? 0 : 1;
          const bPend = getEffectivePaymentVerificationStatus(b) === 'verification_pending' ? 0 : 1;
          if (aPend !== bPend) return aPend - bPend;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }),
    [activeOrders]
  );
  const upiPendingReviewList = useMemo(
    () =>
      upiVerificationQueue.filter(
        (o) => getEffectivePaymentVerificationStatus(o) === 'verification_pending'
      ),
    [upiVerificationQueue]
  );

  const filterChips: Array<{ key: OrderFilterKey; label: string; count: number }> = [
    { key: 'ALL', label: t.all, count: activeOrders.length },
    { key: 'PENDING', label: t.incomingOrders, count: pendingOrderCount },
    { key: 'ACCEPTED', label: t.statusAccepted, count: acceptedCount },
    { key: 'PREPARING', label: t.statusPreparing, count: preparingCount },
    { key: 'READY', label: t.filterReadyLabel, count: readyCount },
    { key: 'UPI_VERIFY', label: 'UPI Verify', count: upiVerificationQueue.length },
  ];

  const isFilteredView = activeFilter !== 'ALL' || searchQuery.trim().length > 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Offline / Cached Data Banner */}
      {(isOffline || isUsingCachedData) && (
        <div
          role="status"
          className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 p-3.5 flex flex-wrap items-center justify-between gap-2.5 text-xs text-amber-950 dark:text-amber-100"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <WifiOff className="w-4 h-4 text-amber-700 dark:text-amber-300 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">{t.offlineBannerNotice}</p>
              {lastSyncedAt && (
                <p className="text-[11px] opacity-80 mt-0.5 font-mono">
                  {t.lastSynced}: {new Date(lastSyncedAt).toLocaleTimeString()} ({formatRelativeTime(lastSyncedAt)})
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => attemptReconnect()}
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-amber-900 dark:bg-amber-600 text-white font-bold text-xs flex items-center gap-1.5 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.retry}</span>
          </button>
        </div>
      )}

      {syncError && !isOffline && (
        <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 p-3.5 flex items-center justify-between gap-2 text-xs text-red-900 dark:text-red-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-raakky-red flex-shrink-0" />
            <span>{syncError}</span>
          </div>
          <button
            type="button"
            onClick={() => refreshOrders(false)}
            className="px-3 py-1.5 rounded-lg bg-raakky-red text-white font-bold"
          >
            {t.retry}
          </button>
        </div>
      )}

      {/* Compact Incoming Preview Callout when viewing another filter & new orders wait */}
      {isFilteredView && activeFilter !== 'PENDING' && pendingOrderCount > 0 && (
        <div className="rounded-2xl bg-surface-card border border-amber-400 p-3.5 flex items-center justify-between gap-3 shadow-card">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-amber-500/15 text-amber-600 flex items-center justify-center flex-shrink-0">
              <BellRing className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink-primary truncate">
                {pendingOrderCount} {t.incomingOrders}
              </p>
              <p className="text-xs text-ink-muted truncate">Awaiting confirmation</p>
            </div>
          </div>
          <Link
            to="/orders"
            onClick={() => {
              setSearchQuery('');
              handleFilterChange('ALL');
            }}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-raakky-red hover:bg-raakky-red-dark text-white text-xs font-bold inline-flex items-center whitespace-nowrap transition"
          >
            {t.seeAll}
          </Link>
        </div>
      )}

      {/* Search + Sync Controls + Filter Bar */}
      <div className="bg-surface-card rounded-2xl border border-line p-3.5 sm:p-4 space-y-3 shadow-card">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchOrdersPlaceholder}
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

          <button
            type="button"
            disabled={isOffline || isRefreshing}
            onClick={() => refreshOrders(false)}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-line-strong bg-surface-bg hover:bg-surface-subtle disabled:opacity-50 text-ink-primary text-xs font-bold inline-flex items-center gap-1.5 transition flex-shrink-0"
            title={t.refresh}
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-raakky-red' : ''}`} />
            <span className="hidden sm:inline">{t.refresh}</span>
          </button>
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto sm:flex-wrap no-scrollbar pb-0.5">
          {filterChips.map((chip) => {
            const selected = activeFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => handleFilterChange(chip.key)}
                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition ${
                  selected
                    ? 'bg-raakky-red text-white shadow-2xs'
                    : 'bg-surface-subtle text-ink-secondary hover:text-ink-primary'
                }`}
              >
                <span>{chip.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                    selected ? 'bg-white/20 text-white' : 'bg-surface-card text-ink-primary'
                  }`}
                >
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Orders Sections */}
      {isInitialLoading ? (
        <OrdersListSkeleton count={4} />
      ) : (
        <div className="space-y-6">
          {/* SECTION 0: UPI PAYMENT VERIFICATION QUEUE */}
          {(activeFilter === 'UPI_VERIFY' || upiPendingReviewList.length > 0) && (
            <section aria-labelledby="upi-verify-heading" className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="flex items-center gap-2">
                  <h2
                    id="upi-verify-heading"
                    className="font-heading font-extrabold text-xl uppercase tracking-wide text-ink-primary"
                  >
                    UPI Payment Verification
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-800 dark:text-amber-300 text-xs font-extrabold">
                    {activeFilter === 'UPI_VERIFY'
                      ? upiVerificationQueue.length
                      : upiPendingReviewList.length}
                  </span>
                </div>
                {activeFilter !== 'UPI_VERIFY' && upiVerificationQueue.length > upiPendingReviewList.length && (
                  <button
                    type="button"
                    onClick={() => handleFilterChange('UPI_VERIFY')}
                    className="text-xs font-bold text-raakky-red hover:underline"
                  >
                    All Unpaid UPI ({upiVerificationQueue.length})
                  </button>
                )}
              </div>

              {(activeFilter === 'UPI_VERIFY' ? upiVerificationQueue : upiPendingReviewList).length === 0 ? (
                <div className="bg-surface-card border border-line rounded-2xl p-6 text-center text-xs text-ink-muted">
                  All active UPI orders have been verified.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
                  {(activeFilter === 'UPI_VERIFY' ? upiVerificationQueue : upiPendingReviewList).map(
                    (upiOrd) => (
                      <div
                        key={`verify-${upiOrd.id}`}
                        className="bg-surface-card rounded-2xl border border-amber-300/80 dark:border-amber-700/50 p-3.5 shadow-card space-y-2.5"
                      >
                        <UpiVerificationPanel
                          order={upiOrd}
                          isOffline={isOffline}
                          isBusy={busyOrderId === upiOrd.id}
                          onVerifyPayment={handleVerifyUpiPayment}
                        />
                        <div className="flex justify-end">
                          <Link
                            to={`/orders/${upiOrd.id}`}
                            className="text-xs font-bold text-raakky-red hover:underline"
                          >
                            Open Full Order Details →
                          </Link>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}
            </section>
          )}

          {/* SECTION 1: INCOMING ORDERS (PENDING) */}
          {(activeFilter === 'ALL' || activeFilter === 'PENDING') && (
            <section aria-labelledby="incoming-orders-heading" className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="flex items-center gap-2">
                  <h2
                    id="incoming-orders-heading"
                    className="font-heading font-extrabold text-xl uppercase tracking-wide text-ink-primary"
                  >
                    {t.incomingOrders}
                  </h2>
                  {incomingList.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-700 dark:text-amber-300 text-xs font-extrabold">
                      {incomingList.length}
                    </span>
                  )}
                </div>

                {activeFilter === 'PENDING' && activeOrders.length > incomingList.length && (
                  <button
                    type="button"
                    onClick={() => handleFilterChange('ALL')}
                    className="text-xs font-bold text-raakky-red hover:underline"
                  >
                    {t.seeAll}
                  </button>
                )}
              </div>

              {incomingList.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-surface-card border border-line rounded-2xl p-6 text-center"
                >
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-85" />
                  <p className="text-sm font-bold text-ink-primary">
                    {isFilteredView ? t.noMatchingOrders : t.noNewOrders}
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {language === 'ta'
                      ? 'App B வழியாக புதிய ஆர்டர்கள் வரும்போது உடனே காட்டப்படும்.'
                      : 'New customer orders from App B appear automatically.'}
                  </p>
                </motion.div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                  <AnimatePresence>
                    {incomingList.map((order) => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        isOffline={isOffline}
                        busyOrderId={busyOrderId}
                        onAccept={handleAccept}
                        onRejectPrompt={setRejectTargetOrder}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </section>
          )}

          {/* SECTION 2: ACTIVE ORDERS */}
          {activeFilter !== 'PENDING' && activeFilter !== 'UPI_VERIFY' && (
            <section aria-labelledby="active-orders-heading" className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="flex items-center gap-2">
                  <h2
                    id="active-orders-heading"
                    className="font-heading font-extrabold text-xl uppercase tracking-wide text-ink-primary"
                  >
                    {t.activeOrders}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-surface-subtle border border-line text-ink-secondary text-xs font-bold">
                    {processingList.length}
                  </span>
                </div>

                {isFilteredView && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      handleFilterChange('ALL');
                    }}
                    className="text-xs font-bold text-raakky-red hover:underline"
                  >
                    {t.seeAll}
                  </button>
                )}
              </div>

              {processingList.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-surface-card border border-line rounded-2xl p-8 text-center"
                >
                  <ShoppingBag className="w-9 h-9 text-ink-muted mx-auto mb-2 opacity-60" />
                  <p className="text-sm font-bold text-ink-primary">
                    {isFilteredView ? t.noMatchingOrders : t.noActiveOrders}
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {language === 'ta'
                      ? 'ஏற்றுக்கொள்ளப்பட்ட ஆர்டர்கள் இங்கே காட்டப்படும்.'
                      : 'Accepted orders in preparation or delivery appear here.'}
                  </p>
                </motion.div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                  <AnimatePresence>
                    {processingList.map((order) => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        isOffline={isOffline}
                        busyOrderId={busyOrderId}
                        onAdvanceStatus={handleAdvanceStatus}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* Reject Reason Modal */}
      <RejectOrderModal
        orderNumber={rejectTargetOrder ? rejectTargetOrder.orderNumber : null}
        isSubmitting={Boolean(rejectTargetOrder && busyOrderId === rejectTargetOrder.id)}
        onClose={() => setRejectTargetOrder(null)}
        onConfirmReject={handleConfirmReject}
      />
    </div>
  );
};
