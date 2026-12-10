import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  Check,
  Clock,
  IndianRupee,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Printer,
  Receipt,
  Scissors,
  ShieldCheck,
  Store,
  Truck,
  WifiOff,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useShop } from '../contexts/ShopContext';
import { useConnection } from '../contexts/ConnectionContext';
import { useNotification } from '../contexts/NotificationContext';
import { api, ApiClientError } from '../services/api';
import { offlineCache } from '../services/offlineCache';
import { Invoice, Order, OrderStatus } from '../types';
import { RejectOrderModal } from '../components/orders/RejectOrderModal';
import { UpiVerificationPanel } from '../components/orders/UpiVerificationPanel';
import { BrandLogo } from '../components/common/BrandLogo';
import {
  formatClockTime,
  formatCutLabel,
  getEffectivePaymentVerificationStatus,
  getNextActionForOrder,
  getOrderStatusMeta,
  getPaymentBadgeMeta,
  isUpiOrder,
} from '../utils/orderUi';

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const { orders, applyOrderUpdate } = useShop();
  const { isOffline } = useConnection();
  const { addToast, showConfirmDialog } = useNotification();

  const fromHistory = searchParams.get('from') === 'history';
  const backPath = fromHistory ? '/history' : '/orders';
  const backLabel = fromHistory ? t.navHistory : t.navOrders;

  const contextMatch = orders.find((o) => o.id === id || o.orderNumber === id) || null;
  const cachedMatch = id ? offlineCache.getOrderById(id) : null;

  const [order, setOrder] = useState<Order | null>(contextMatch || cachedMatch);
  const [isLoading, setIsLoading] = useState<boolean>(!contextMatch && !cachedMatch);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [showRejectModal, setShowRejectModal] = useState<boolean>(false);

  // Payment collection modal
  const [showPaymentModal, setShowPaymentModal] = useState<boolean>(false);
  const [collectedAmount, setCollectedAmount] = useState<number>(order?.finalTotal || 0);
  const [paymentNote, setPaymentNote] = useState<string>('');

  // Invoice preview modal
  const [invoiceModalData, setInvoiceModalData] = useState<Invoice | null>(null);
  const [loadingInvoice, setLoadingInvoice] = useState<boolean>(false);

  // Fetch freshest server state when online
  useEffect(() => {
    if (!id) return;
    let active = true;

    const loadOrder = async () => {
      if (isOffline) {
        const local = offlineCache.getOrderById(id);
        if (active && local) setOrder(local);
        if (active) setIsLoading(false);
        return;
      }
      try {
        const fresh = await api.getOrderById(id);
        if (!active) return;
        setOrder(fresh);
        applyOrderUpdate(fresh);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiClientError && err.isNetworkError) {
          const local = offlineCache.getOrderById(id);
          if (local) setOrder(local);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadOrder();
    return () => {
      active = false;
    };
  }, [id, isOffline]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep synced if background poll updates order in ShopContext
  useEffect(() => {
    if (contextMatch) {
      setOrder(contextMatch);
    }
  }, [contextMatch]);

  // Escape closes open Payment or Invoice modals cleanly
  useEffect(() => {
    if (!showPaymentModal && !invoiceModalData) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (invoiceModalData) setInvoiceModalData(null);
      else if (showPaymentModal && !isBusy) setShowPaymentModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showPaymentModal, invoiceModalData, isBusy]);

  const handleAccept = () => {
    if (!order || isOffline || isBusy) return;
    showConfirmDialog({
      titleEn: `${t.confirmAcceptTitle} (${order.orderNumber})`,
      titleTa: `${t.confirmAcceptTitle} (${order.orderNumber})`,
      messageEn: `${order.customerName} · ₹${order.finalTotal}. ${t.confirmAcceptMsg}`,
      messageTa: `${order.customerName} · ₹${order.finalTotal}. ${t.confirmAcceptMsg}`,
      confirmLabelEn: t.acceptOrder,
      confirmLabelTa: t.acceptOrder,
      onConfirm: async () => {
        setIsBusy(true);
        try {
          const res = await api.acceptOrder(order.id);
          setOrder(res.order);
          applyOrderUpdate(res.order);
          addToast(
            'success',
            `Accepted ${order.orderNumber}`,
            `ஏற்றுக்கொள்ளப்பட்டது ${order.orderNumber}`,
            res.invoice ? `Invoice ${res.invoice.invoiceNumber} created.` : undefined
          );
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Unable to accept order';
          addToast('error', 'Accept Failed', 'ஆர்டரை ஏற்க முடியவில்லை', msg, msg);
        } finally {
          setIsBusy(false);
        }
      },
    });
  };

  const handleConfirmReject = async (reason: string) => {
    if (!order || isOffline || isBusy) return;
    setIsBusy(true);
    try {
      const res = await api.rejectOrder(order.id, reason);
      setOrder(res.order);
      applyOrderUpdate(res.order);
      setShowRejectModal(false);
      addToast(
        'warning',
        `Rejected ${order.orderNumber}`,
        `நிராகரிக்கப்பட்டது ${order.orderNumber}`,
        'Order rejected and moved to History.'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reject order';
      addToast('error', 'Rejection Failed', 'நிராகரிப்பு தோல்வி', msg, msg);
    } finally {
      setIsBusy(false);
    }
  };

  const handleAdvanceStatus = (nextStatus: OrderStatus) => {
    if (!order || isOffline || isBusy) return;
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

    const run = async () => {
      setIsBusy(true);
      try {
        const res = await api.updateOrderStatus(order.id, nextStatus);
        setOrder(res.order);
        applyOrderUpdate(res.order);
        addToast(
          'success',
          `${order.orderNumber} Updated`,
          `${order.orderNumber} புதுப்பிக்கப்பட்டது`,
          `Status updated to ${nextStatus.replace(/_/g, ' ')}.`
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Status update failed';
        addToast('error', 'Update Failed', 'புதுப்பிப்பு தோல்வி', msg, msg);
      } finally {
        setIsBusy(false);
      }
    };

    if (nextStatus === 'COMPLETED' || nextStatus === 'CANCELLED') {
      const isCancel = nextStatus === 'CANCELLED';
      showConfirmDialog({
        titleEn: isCancel ? t.confirmCancelOrderTitle : `Complete ${order.orderNumber}?`,
        titleTa: isCancel ? t.confirmCancelOrderTitle : `${order.orderNumber} நிறைவு செய்யவா?`,
        messageEn: isCancel
          ? t.confirmCancelOrderMsg
          : `Confirm ${order.customerName}'s order was delivered / picked up.`,
        messageTa: isCancel
          ? t.confirmCancelOrderMsg
          : `${order.customerName} ஆர்டர் வழங்கப்பட்டது என உறுதிசெய்யவும்.`,
        confirmLabelEn: isCancel ? t.cancelOrder : t.markCompleted,
        confirmLabelTa: isCancel ? t.cancelOrder : t.markCompleted,
        isDestructive: isCancel,
        onConfirm: run,
      });
    } else {
      run();
    }
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || isOffline || isBusy) return;
    if (!Number.isFinite(collectedAmount) || collectedAmount <= 0) {
      addToast(
        'error',
        'Invalid Amount',
        'தவறான தொகை',
        'Enter a collected amount greater than ₹0.'
      );
      return;
    }
    setIsBusy(true);
    try {
      const res = await api.recordPayment(order.id, {
        amountCollected: collectedAmount,
        paymentMethod: order.paymentMethod,
        notes: paymentNote.trim() || undefined,
      });
      setOrder(res.order);
      applyOrderUpdate(res.order);
      setShowPaymentModal(false);
      setPaymentNote('');
      addToast(
        'success',
        'Payment Recorded',
        'பணம் வசூலிக்கப்பட்டது',
        `Payment recorded for ${order.orderNumber}.`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to record payment';
      addToast('error', 'Payment Failed', 'பணம் பதிவு தோல்வி', msg, msg);
    } finally {
      setIsBusy(false);
    }
  };

  const handleVerifyUpiPayment = (
    targetOrder: Order,
    decision: 'paid' | 'unpaid' | 'failed',
    options?: { paymentReference?: string; notes?: string }
  ) => {
    if (isOffline || isBusy) return;
    const isMarkingPaid = decision === 'paid';
    showConfirmDialog({
      titleEn: isMarkingPaid
        ? `Confirm UPI Payment Received (${targetOrder.orderNumber})?`
        : decision === 'failed'
        ? `Mark UPI Payment Failed (${targetOrder.orderNumber})?`
        : `Keep UPI Order Unpaid (${targetOrder.orderNumber})?`,
      titleTa: isMarkingPaid
        ? `UPI பணவரவை உறுதி செய்யவா (${targetOrder.orderNumber})?`
        : `UPI பணம் வரவில்லை எனப் பதியவா?`,
      messageEn: isMarkingPaid
        ? `Verify you see ₹${targetOrder.finalTotal.toFixed(2)} credited to 8838868286@okbizaxis before confirming.`
        : 'Customer will be able to retry UPI payment, and delivery cannot be marked complete until payment is verified.',
      messageTa: isMarkingPaid
        ? `₹${targetOrder.finalTotal.toFixed(2)} தொகை 8838868286@okbizaxis கணக்கில் வரவு வைக்கப்பட்டுள்ளதா எனச் சரிபார்க்கவும்.`
        : 'வாடிக்கையாளர் மீண்டும் UPI மூலம் பணம் செலுத்தலாம்.',
      confirmLabelEn: isMarkingPaid
        ? 'Confirm Payment Received'
        : decision === 'failed'
        ? 'Mark Failed'
        : 'Keep Unpaid',
      confirmLabelTa: isMarkingPaid ? 'பணம் பெற்றதை உறுதி செய்' : 'உறுதி செய்',
      isDestructive: !isMarkingPaid,
      onConfirm: async () => {
        setIsBusy(true);
        try {
          const res = await api.verifyUpiPayment(targetOrder.id, {
            decision,
            paymentReference: options?.paymentReference,
            notes: options?.notes,
          });
          setOrder(res.order);
          applyOrderUpdate(res.order);
          addToast(
            isMarkingPaid ? 'success' : 'warning',
            isMarkingPaid ? 'UPI Payment Verified' : 'UPI Verification Updated',
            isMarkingPaid ? 'UPI பணம் உறுதிசெய்யப்பட்டது' : 'UPI நிலை புதுப்பிக்கப்பட்டது',
            isMarkingPaid
              ? `Payment marked paid for ${targetOrder.orderNumber}.`
              : `Order ${targetOrder.orderNumber} remains ${decision} for retry.`
          );
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Unable to update payment verification';
          addToast('error', 'Verification Failed', 'சரிபார்ப்பு தோல்வி', msg, msg);
        } finally {
          setIsBusy(false);
        }
      },
    });
  };

  const handleOpenInvoice = async () => {
    if (!order || !order.invoiceId || isOffline || loadingInvoice) return;
    setLoadingInvoice(true);
    try {
      const inv = await api.getInvoiceById(order.invoiceId);
      setInvoiceModalData(inv);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to load invoice';
      addToast('error', 'Invoice Unavailable', 'ரசீது கிடைக்கவில்லை', msg, msg);
    } finally {
      setLoadingInvoice(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-12 bg-surface-card rounded-2xl border border-line" />
        <div className="h-44 bg-surface-card rounded-2xl border border-line" />
        <div className="h-56 bg-surface-card rounded-2xl border border-line" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-surface-card border border-line rounded-2xl p-8 text-center max-w-md mx-auto my-8">
        <p className="text-base font-bold text-ink-primary">Order Not Found</p>
        <p className="text-xs text-ink-muted mt-1">
          This order could not be loaded. It may require an active server connection.
        </p>
        <button
          type="button"
          onClick={() => navigate(backPath)}
          className="mt-5 min-h-[44px] px-5 py-2 rounded-xl bg-raakky-red text-white text-xs font-bold inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {backLabel}</span>
        </button>
      </div>
    );
  }

  const statusMeta = getOrderStatusMeta(order.status);
  const paymentMeta = getPaymentBadgeMeta(
    order.paymentStatus,
    order.paymentMethod,
    order.paymentVerificationStatus
  );
  const nextAction = getNextActionForOrder(order);
  const isUpiPayment = isUpiOrder(order);
  const canRecordPayment =
    !isUpiPayment &&
    order.paymentStatus !== 'PAID' &&
    order.status !== 'PENDING' &&
    order.status !== 'REJECTED' &&
    order.status !== 'CANCELLED';
  const canCancelActive =
    order.status === 'ACCEPTED' ||
    order.status === 'PREPARING' ||
    order.status === 'READY_FOR_PICKUP' ||
    order.status === 'OUT_FOR_DELIVERY';

  const hasBottomActions = order.status === 'PENDING' || Boolean(nextAction);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16 }}
      className={`space-y-4 ${hasBottomActions ? 'pb-40 sm:pb-6' : ''}`}
    >
      {/* Top Sticky Subheader */}
      <div className="bg-surface-card border border-line rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-card">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => navigate(backPath)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-line text-ink-primary text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{backLabel}</span>
          </button>

          <div className="min-w-0">
            <h1 className="font-mono font-extrabold text-base sm:text-lg text-ink-primary truncate">
              {order.orderNumber}
            </h1>
            <p className="text-[11px] text-ink-muted font-mono">
              {new Date(order.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}{' '}
              · {formatClockTime(order.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-subtle border border-line text-xs font-semibold text-ink-secondary">
            {order.orderType === 'DELIVERY' ? (
              <>
                <Truck className="w-3.5 h-3.5" />
                <span>{t.delivery}</span>
              </>
            ) : (
              <>
                <Store className="w-3.5 h-3.5" />
                <span>{t.pickup}</span>
              </>
            )}
          </span>

          <motion.div
            key={order.status}
            initial={{ scale: 0.94, opacity: 0.7 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.16 }}
            className="inline-flex"
          >
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold"
              style={statusMeta.badgeStyle}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${order.status === 'PENDING' ? 'animate-pulse' : ''}`}
                style={{ backgroundColor: statusMeta.dotColor }}
              />
              <span>{language === 'ta' ? statusMeta.labelTa : statusMeta.labelEn}</span>
            </span>
          </motion.div>
        </div>
      </div>

      {/* Offline Action Guard Notice */}
      {isOffline && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 p-3 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
          <WifiOff className="w-4 h-4 flex-shrink-0" />
          <span>{t.offlineActionDisabled}</span>
        </div>
      )}

      {/* Rejection / Cancellation Reason Alert */}
      {(order.rejectionReason || order.cancellationReason) && (
        <div className="rounded-2xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-800/60 p-4 text-xs text-red-900 dark:text-red-200">
          <p className="font-bold uppercase tracking-wider text-[11px] mb-0.5">
            {order.status === 'REJECTED' ? 'Rejection Reason' : 'Cancellation Reason'}
          </p>
          <p className="text-sm font-medium">{order.rejectionReason || order.cancellationReason}</p>
        </div>
      )}

      {/* Main Content Two-Column on Desktop, Single Stack on Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left/Top (2 cols on Desktop): Items & Pricing + Customer/Delivery */}
        <div className="lg:col-span-2 space-y-4">
          {/* Customer & Fulfillment Info Card */}
          <div className="bg-surface-card border border-line rounded-2xl p-4 sm:p-5 space-y-4 shadow-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-line">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted block">
                  {t.customerDetails}
                </span>
                <p className="text-base font-bold text-ink-primary mt-0.5">{order.customerName}</p>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                  <span className="font-mono font-semibold text-ink-secondary">{order.customerPhone}</span>
                  {order.phoneVerified && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      <ShieldCheck className="w-3 h-3" />
                      <span>Verified</span>
                    </span>
                  )}
                </div>
                {order.customerEmail && (
                  <div className="flex items-center gap-1.5 mt-1 text-xs text-ink-muted">
                    <Mail className="w-3.5 h-3.5" />
                    <span className="break-all">{order.customerEmail}</span>
                  </div>
                )}
              </div>

              <a
                href={`tel:${order.customerPhone}`}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-raakky-red-soft hover:bg-raakky-red hover:text-white text-raakky-red text-xs font-bold inline-flex items-center justify-center gap-2 transition flex-shrink-0"
              >
                <Phone className="w-4 h-4" />
                <span>{t.callCustomer}</span>
              </a>
            </div>

            {/* Delivery Address or Pickup */}
            {order.deliveryAddress ? (
              <div className="flex items-start gap-2.5 text-sm">
                <MapPin className="w-4 h-4 text-raakky-red flex-shrink-0 mt-1" />
                <div className="space-y-0.5 min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted block">
                    {t.deliveryAddress}
                  </span>
                  <p className="font-semibold text-ink-primary">
                    {order.deliveryAddress.flatNumber}, {order.deliveryAddress.streetAddress}
                  </p>
                  {order.deliveryAddress.landmark && (
                    <p className="text-xs text-ink-secondary">
                      Landmark: {order.deliveryAddress.landmark}
                    </p>
                  )}
                  <p className="text-xs text-ink-secondary">
                    {order.deliveryAddress.localityName || 'Press Colony'} · Pincode{' '}
                    <span className="font-mono">{order.deliveryAddress.pincode}</span>
                  </p>
                  {order.deliveryAddress.deliveryNotes && (
                    <p className="mt-1.5 inline-block text-xs font-semibold text-amber-800 dark:text-amber-200 bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 rounded-lg">
                      Note: {order.deliveryAddress.deliveryNotes}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 text-sm">
                <Store className="w-4 h-4 text-raakky-red flex-shrink-0 mt-1" />
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted block">
                    {t.storePickup}
                  </span>
                  <p className="font-semibold text-ink-primary">
                    The Raakky Chicken Counter · 81, Thiruvalluvar Nagar, Press Colony
                  </p>
                  {order.estimatedTime && (
                    <p className="text-xs text-ink-muted mt-0.5">Est. prep time: {order.estimatedTime}</p>
                  )}
                </div>
              </div>
            )}

            {order.notes && (
              <div className="rounded-xl bg-surface-subtle p-3 text-xs text-ink-secondary border border-line">
                <strong className="text-ink-primary">Customer Order Note:</strong> {order.notes}
              </div>
            )}
          </div>

          {/* Complete Ordered Items List */}
          <div className="bg-surface-card border border-line rounded-2xl overflow-hidden shadow-card">
            <div className="px-4 sm:px-5 py-3.5 border-b border-line flex items-center justify-between">
              <h2 className="font-heading font-bold text-lg uppercase tracking-wide text-ink-primary">
                {t.itemsList} ({order.items.length})
              </h2>
            </div>

            <div className="divide-y divide-line">
              {order.items.map((item) => (
                <div key={item.id} className="p-4 sm:px-5 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <img
                      src={item.imageUrl || '/images/products/chicken-curry-cut.jpg'}
                      alt={item.productNameEn}
                      loading="lazy"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/images/products/chicken-curry-cut.jpg';
                      }}
                      className="w-12 h-12 rounded-xl object-cover border border-line flex-shrink-0 bg-surface-subtle"
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="font-bold text-sm text-ink-primary leading-snug">
                        {language === 'ta' ? item.productNameTa : item.productNameEn}
                      </p>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="px-2 py-0.5 rounded-md bg-surface-subtle border border-line font-semibold text-ink-primary">
                          {language === 'ta' ? item.weightLabelTa : item.weightLabelEn}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-subtle border border-line text-ink-secondary font-medium">
                          <Scissors className="w-3 h-3" />
                          <span>{formatCutLabel(item.cutType)}</span>
                        </span>
                        {item.skinType && (
                          <span className="px-2 py-0.5 rounded-md bg-surface-subtle border border-line text-ink-secondary font-medium">
                            {item.skinType === 'skin_on' ? t.skinOn : t.skinOff}
                          </span>
                        )}
                      </div>

                      {item.specialInstructions && (
                        <p className="text-xs font-medium text-amber-800 dark:text-amber-200 bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 rounded-lg">
                          Instructions: {item.specialInstructions}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <div className="text-xs text-ink-muted font-mono">
                      ₹{item.unitPrice} × {item.quantity}
                    </div>
                    <div className="font-heading font-extrabold text-base text-ink-primary mt-0.5">
                      ₹{item.subtotal}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Totals Breakdown */}
            <div className="bg-surface-subtle/60 px-4 sm:px-5 py-4 border-t border-line space-y-1.5 text-sm">
              <div className="flex justify-between text-ink-secondary text-xs">
                <span>{t.subtotal}</span>
                <span className="font-mono font-semibold">₹{order.itemTotal}</span>
              </div>
              <div className="flex justify-between text-ink-secondary text-xs">
                <span>{t.deliveryFee}</span>
                <span className="font-mono font-semibold">
                  {order.deliveryFee === 0 ? 'Free' : `₹${order.deliveryFee}`}
                </span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400 text-xs">
                  <span>{t.discount}</span>
                  <span className="font-mono font-semibold">-₹{order.discount}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-2 border-t border-line-strong">
                <span className="font-bold text-ink-primary">{t.grandTotal}</span>
                <span className="font-heading font-extrabold text-2xl text-ink-primary">
                  ₹{order.finalTotal.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Payment, Invoice, Timeline & Desktop Actions */}
        <div className="space-y-4">
          {/* Payment & Invoice Card */}
          <div className="bg-surface-card border border-line rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-card">
            <h2 className="font-heading font-bold text-lg uppercase tracking-wide text-ink-primary">
              {t.paymentStatus}
            </h2>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-ink-muted">{t.paymentMethod}</span>
              <span className="font-bold text-ink-primary">{paymentMeta.methodLabel}</span>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-ink-muted">Collection</span>
              <span
                className="px-2.5 py-1 rounded-full border font-bold"
                style={paymentMeta.style}
              >
                {language === 'ta' ? paymentMeta.labelTa : paymentMeta.labelEn}
              </span>
            </div>

            {order.invoiceNumber && (
              <div className="flex items-center justify-between gap-2 text-xs pt-2 border-t border-line">
                <span className="text-ink-muted">Invoice #</span>
                <button
                  type="button"
                  disabled={isOffline || loadingInvoice}
                  onClick={handleOpenInvoice}
                  className="inline-flex items-center gap-1 font-mono font-bold text-raakky-red hover:underline disabled:opacity-50"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>{loadingInvoice ? 'Loading...' : order.invoiceNumber}</span>
                </button>
              </div>
            )}

            {isUpiPayment ? (
              <UpiVerificationPanel
                order={order}
                isOffline={isOffline}
                isBusy={isBusy}
                onVerifyPayment={handleVerifyUpiPayment}
              />
            ) : (
              canRecordPayment && (
                <button
                  type="button"
                  disabled={isOffline || isBusy}
                  onClick={() => {
                    setCollectedAmount(order.finalTotal);
                    setShowPaymentModal(true);
                  }}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-raakky-green hover:bg-emerald-700 disabled:opacity-45 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition"
                >
                  <IndianRupee className="w-4 h-4" />
                  <span>{t.recordPayment}</span>
                </button>
              )
            )}
          </div>

          {/* Desktop Action Box (mirrors bottom mobile sticky bar cleanly) */}
          {(hasBottomActions || canCancelActive) && (
            <div className="hidden sm:block bg-surface-card border border-line rounded-2xl p-4 sm:p-5 space-y-2.5 shadow-card">
              <h2 className="font-heading font-bold text-lg uppercase tracking-wide text-ink-primary mb-1">
                Order Actions
              </h2>

              {order.status === 'PENDING' && (
                <>
                  <button
                    type="button"
                    disabled={isOffline || isBusy}
                    onClick={handleAccept}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-raakky-green hover:bg-emerald-700 disabled:opacity-45 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition"
                  >
                    {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    <span>{t.acceptOrder}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isOffline || isBusy}
                    onClick={() => setShowRejectModal(true)}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-red-300 dark:border-red-800/70 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-45 text-raakky-red text-sm font-bold inline-flex items-center justify-center gap-2 transition"
                  >
                    <X className="w-4 h-4" />
                    <span>{t.rejectOrder}</span>
                  </button>
                </>
              )}

              {nextAction && (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    disabled={isOffline || isBusy || Boolean(nextAction.blockedReasonEn)}
                    onClick={() => handleAdvanceStatus(nextAction.nextStatus)}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition"
                  >
                    {isBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ArrowRight className="w-4 h-4" />
                    )}
                    <span>{language === 'ta' ? nextAction.labelTa : nextAction.labelEn}</span>
                  </button>
                  {nextAction.blockedReasonEn && (
                    <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                      {language === 'ta' ? nextAction.blockedReasonTa : nextAction.blockedReasonEn}
                    </p>
                  )}
                </div>
              )}

              {canCancelActive && (
                <button
                  type="button"
                  disabled={isOffline || isBusy}
                  onClick={() => handleAdvanceStatus('CANCELLED')}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-line-strong hover:bg-red-50 dark:hover:bg-red-950/30 text-ink-secondary hover:text-raakky-red disabled:opacity-45 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition active:scale-98"
                >
                  {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Ban className="w-3.5 h-3.5" />}
                  <span>{t.cancelOrder}</span>
                </button>
              )}
            </div>
          )}

          {/* Cancel shortcut visible on mobile inside details card too when active */}
          {canCancelActive && (
            <div className="sm:hidden bg-surface-card border border-line rounded-2xl p-4">
              <button
                type="button"
                disabled={isOffline || isBusy}
                onClick={() => handleAdvanceStatus('CANCELLED')}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-line-strong text-ink-secondary hover:text-raakky-red disabled:opacity-45 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition active:scale-98"
              >
                {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Ban className="w-4 h-4" />}
                <span>{t.cancelOrder}</span>
              </button>
            </div>
          )}

          {/* Status Timeline / Device Log */}
          <div className="bg-surface-card border border-line rounded-2xl p-4 sm:p-5 space-y-3 shadow-card">
            <h2 className="font-heading font-bold text-lg uppercase tracking-wide text-ink-primary">
              Order Activity
            </h2>

            {order.statusTimeline && order.statusTimeline.length > 0 ? (
              <div className="space-y-3">
                {order.statusTimeline.map((entry, idx) => (
                  <div key={`${entry.status}-${idx}`} className="flex items-start gap-3 text-xs">
                    <div className="mt-1 w-2 h-2 rounded-full bg-raakky-red flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-ink-primary">
                          {entry.status.replace(/_/g, ' ')}
                        </span>
                        <span className="font-mono text-[11px] text-ink-muted flex-shrink-0">
                          {formatClockTime(entry.timestamp)}
                        </span>
                      </div>
                      {entry.note && <p className="text-ink-secondary mt-0.5">{entry.note}</p>}
                      {entry.changedBy && (
                        <p className="text-[11px] text-ink-muted mt-0.5">By {entry.changedBy}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink-muted flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Created at {formatClockTime(order.createdAt)}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      {hasBottomActions && (
        <div className="sm:hidden fixed bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] left-0 right-0 z-20 bg-surface-card/95 backdrop-blur-md border-t border-line px-3 py-2.5 shadow-nav-bottom">
          <div className="flex items-center gap-2 max-w-md mx-auto">
            {order.status === 'PENDING' && (
              <>
                <button
                  type="button"
                  disabled={isOffline || isBusy}
                  onClick={() => setShowRejectModal(true)}
                  className="min-h-[48px] px-4 py-2 rounded-xl border border-red-300 dark:border-red-800/70 bg-surface-card text-raakky-red disabled:opacity-45 text-sm font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <X className="w-4 h-4" />
                  <span>{t.rejectOrder}</span>
                </button>
                <button
                  type="button"
                  disabled={isOffline || isBusy}
                  onClick={handleAccept}
                  className="min-h-[48px] flex-1 px-4 py-2 rounded-xl bg-raakky-green hover:bg-emerald-700 disabled:opacity-45 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm"
                >
                  {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>{t.acceptOrder}</span>
                </button>
              </>
            )}

            {nextAction && (
              <button
                type="button"
                disabled={isOffline || isBusy || Boolean(nextAction.blockedReasonEn)}
                onClick={() => handleAdvanceStatus(nextAction.nextStatus)}
                className="min-h-[48px] flex-1 px-4 py-2 rounded-xl bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm"
                title={nextAction.blockedReasonEn || nextAction.labelEn}
              >
                {isBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowRight className="w-4 h-4" />
                )}
                <span>
                  {nextAction.blockedReasonEn
                    ? language === 'ta'
                      ? 'UPI சரிபார் முதலில்'
                      : 'Verify UPI First'
                    : language === 'ta'
                    ? nextAction.labelTa
                    : nextAction.labelEn}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      <RejectOrderModal
        orderNumber={showRejectModal ? order.orderNumber : null}
        isSubmitting={isBusy}
        onClose={() => setShowRejectModal(false)}
        onConfirmReject={handleConfirmReject}
      />

      {/* Payment Collection Modal */}
      <AnimatePresence>
        {showPaymentModal && (
          <motion.div
            key="payment-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => {
              if (!isBusy) setShowPaymentModal(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs"
          >
            <motion.div
              key="payment-dialog"
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-surface-card border border-line-strong rounded-2xl shadow-elevated max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 text-ink-primary"
              role="dialog"
              aria-modal="true"
            >
              <h3 className="font-heading font-bold text-xl uppercase tracking-wide mb-1">
                {t.confirmMarkPaidTitle}
              </h3>
              <p className="text-xs text-ink-secondary mb-4">{t.confirmMarkPaidMsg}</p>

              <form onSubmit={handlePaymentSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-secondary mb-1">
                    Amount Collected (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={collectedAmount}
                    onChange={(e) => setCollectedAmount(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 py-2 bg-surface-bg border border-line-strong rounded-xl text-sm font-mono font-bold text-ink-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-ink-secondary mb-1">
                    Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                    placeholder="e.g., Cash received at counter"
                    className="w-full min-h-[44px] px-3 py-2 bg-surface-bg border border-line-strong rounded-xl text-sm text-ink-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setShowPaymentModal(false)}
                    className="min-h-[44px] px-4 py-2 text-sm font-semibold bg-surface-subtle hover:bg-line text-ink-primary rounded-xl transition active:scale-98"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={isBusy}
                    className="min-h-[44px] px-4 py-2 text-sm font-bold bg-raakky-green hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl transition active:scale-98"
                  >
                    {isBusy ? t.processing : t.confirm}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Printable Sequential Invoice Viewer Modal */}
      <AnimatePresence>
        {invoiceModalData && (
          <motion.div
            key="invoice-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setInvoiceModalData(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs print:p-0 print:bg-white print:static"
          >
            <motion.div
              key="invoice-dialog"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white text-neutral-900 rounded-2xl shadow-2xl border border-neutral-200 max-w-xl w-full max-h-[90dvh] overflow-y-auto print:max-w-none print:shadow-none print:border-none print:max-h-none"
              role="dialog"
              aria-modal="true"
            >
            <div className="sticky top-0 bg-neutral-900 text-white p-3.5 px-5 flex items-center justify-between print:hidden">
              <span className="font-mono font-bold text-sm">{invoiceModalData.invoiceNumber}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-raakky-red hover:bg-raakky-red-dark text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{t.printInvoice}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceModalData(null)}
                  className="p-1 text-neutral-400 hover:text-white"
                  aria-label={t.close}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5 text-xs">
              <div className="flex items-start justify-between border-b border-neutral-200 pb-4">
                <div className="flex items-center gap-3">
                  <BrandLogo size="md" />
                  <div>
                    <h3 className="font-heading font-extrabold text-xl uppercase text-neutral-950">
                      The Raakky Chicken
                    </h3>
                    <p className="text-neutral-600">Press Colony, Coimbatore 641019</p>
                    <p className="text-neutral-600">+91 98435 99030</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono font-bold text-sm text-neutral-900">
                    {invoiceModalData.invoiceNumber}
                  </div>
                  <div className="text-neutral-500 font-mono">
                    {new Date(invoiceModalData.createdAt).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div className="flex justify-between gap-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-neutral-400 block">Billed To</span>
                  <p className="font-bold text-neutral-900 text-sm">{invoiceModalData.customerName}</p>
                  <p className="text-neutral-600 font-mono">{invoiceModalData.customerPhone}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-neutral-400 block">Order #</span>
                  <p className="font-mono font-bold text-neutral-900">{invoiceModalData.orderNumber}</p>
                  <p className="text-neutral-600">Payment: {invoiceModalData.paymentStatus}</p>
                </div>
              </div>

              <div className="border border-neutral-200 rounded-xl overflow-hidden">
                <div className="bg-neutral-100 px-3 py-2 font-bold flex justify-between text-neutral-700">
                  <span>Item</span>
                  <span>Total</span>
                </div>
                <div className="divide-y divide-neutral-100">
                  {invoiceModalData.itemsSnapshot.map((it, i) => (
                    <div key={it.id || i} className="px-3 py-2 flex justify-between gap-2">
                      <div>
                        <span className="font-semibold text-neutral-900">{it.productNameEn}</span>
                        <span className="text-neutral-500 block">
                          {it.weightLabelEn} · {formatCutLabel(it.cutType)} × {it.quantity}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-neutral-900">₹{it.subtotal}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-neutral-200 pt-3 flex justify-between items-baseline text-sm">
                <span className="font-bold">Grand Total</span>
                <span className="font-heading font-extrabold text-xl">₹{invoiceModalData.finalTotal}</span>
              </div>
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
