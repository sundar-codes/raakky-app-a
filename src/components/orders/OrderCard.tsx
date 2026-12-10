import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Check,
  ChevronRight,
  Clock,
  Store,
  Truck,
  X,
  ArrowRight,
  WifiOff,
  Loader2,
} from 'lucide-react';
import { Order, OrderStatus } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  formatClockTime,
  formatItemsSummary,
  formatRelativeTime,
  getNextActionForOrder,
  getOrderStatusMeta,
  getPaymentBadgeMeta,
} from '../../utils/orderUi';

interface OrderCardProps {
  order: Order;
  isOffline: boolean;
  busyOrderId: string | null;
  detailOrigin?: 'orders' | 'history';
  onAccept?: (order: Order) => void;
  onRejectPrompt?: (order: Order) => void;
  onAdvanceStatus?: (order: Order, nextStatus: OrderStatus) => void;
}

export const OrderCard: React.FC<OrderCardProps> = ({
  order,
  isOffline,
  busyOrderId,
  detailOrigin = 'orders',
  onAccept,
  onRejectPrompt,
  onAdvanceStatus,
}) => {
  const { language, t } = useLanguage();
  const navigate = useNavigate();

  const statusMeta = getOrderStatusMeta(order.status);
  const paymentMeta = getPaymentBadgeMeta(
    order.paymentStatus,
    order.paymentMethod,
    order.paymentVerificationStatus
  );
  const nextAction = getNextActionForOrder(order);
  const isBusy = busyOrderId === order.id;
  const isNew = order.status === 'PENDING';

  const openDetails = () => {
    navigate(`/orders/${order.id}${detailOrigin === 'history' ? '?from=history' : ''}`);
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.18 }}
      className="bg-surface-card rounded-2xl border border-line shadow-card overflow-hidden flex flex-col justify-between transition hover:border-line-strong"
      style={{
        borderLeftWidth: '4px',
        borderLeftColor: statusMeta.accentColor,
      }}
    >
      {/* Top Content */}
      <div className="p-4 space-y-3">
        {/* Row 1: Order # + Type + Semantic Status */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono font-bold text-sm sm:text-base text-ink-primary tracking-tight">
                {order.orderNumber}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-subtle border border-line text-[11px] font-semibold text-ink-secondary">
                {order.orderType === 'DELIVERY' ? (
                  <>
                    <Truck className="w-3 h-3" />
                    <span>{t.delivery}</span>
                  </>
                ) : (
                  <>
                    <Store className="w-3 h-3" />
                    <span>{t.pickup}</span>
                  </>
                )}
              </span>
            </div>

            <div className="flex items-center gap-1.5 mt-1 text-xs text-ink-muted font-medium">
              <Clock className="w-3 h-3 flex-shrink-0" />
              <span>{formatRelativeTime(order.createdAt)}</span>
              <span>·</span>
              <span className="font-mono">{formatClockTime(order.createdAt)}</span>
            </div>
          </div>

          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold flex-shrink-0"
            style={statusMeta.badgeStyle}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${isNew ? 'animate-pulse' : ''}`}
              style={{ backgroundColor: statusMeta.dotColor }}
            />
            <span>{language === 'ta' ? statusMeta.labelTa : statusMeta.labelEn}</span>
          </span>
        </div>

        {/* Row 2: Customer + Amount + Payment Status */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink-primary truncate">{order.customerName}</p>
            <p className="text-xs text-ink-secondary font-mono">{order.customerPhone}</p>
          </div>

          <div className="text-right flex-shrink-0">
            <div className="font-heading font-extrabold text-xl text-ink-primary leading-none">
              ₹{order.finalTotal.toLocaleString('en-IN')}
            </div>
            <span
              className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md border text-[11px] font-bold"
              style={paymentMeta.style}
            >
              <span>
                {paymentMeta.methodLabel} · {language === 'ta' ? paymentMeta.labelTa : paymentMeta.labelEn}
              </span>
            </span>
          </div>
        </div>

        {/* Row 3: Compact Items Summary */}
        <div className="rounded-xl bg-surface-subtle px-3 py-2.5 border border-line/60">
          <p className="text-xs text-ink-secondary leading-relaxed line-clamp-2">
            <strong className="text-ink-primary">
              {order.items.length}{' '}
              {language === 'ta'
                ? order.items.length === 1
                  ? 'பொருள்'
                  : 'பொருட்கள்'
                : order.items.length === 1
                ? 'item'
                : 'items'}
              :
            </strong>{' '}
            {formatItemsSummary(order, language)}
          </p>
        </div>
      </div>

      {/* Bottom Action Row (Large Mobile Touch Targets) */}
      <div className="px-4 py-3 bg-surface-subtle/50 border-t border-line flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={openDetails}
          className="min-h-[44px] flex-1 sm:flex-none px-3.5 py-2 rounded-xl border border-line-strong bg-surface-card hover:bg-surface-subtle text-ink-primary text-xs font-bold inline-flex items-center justify-center gap-1.5 transition active:scale-98"
        >
          <span>{t.viewDetails}</span>
          <ChevronRight className="w-4 h-4 text-ink-muted" />
        </button>

        {isNew && onRejectPrompt && onAccept && (
          <>
            <button
              type="button"
              disabled={isOffline || isBusy}
              onClick={() => onRejectPrompt(order)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-red-300 dark:border-red-800/70 bg-surface-card hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-45 disabled:cursor-not-allowed text-raakky-red text-xs font-bold inline-flex items-center justify-center gap-1 transition active:scale-98"
              title={isOffline ? t.offlineActionDisabled : t.rejectOrder}
            >
              <X className="w-4 h-4" />
              <span>{t.rejectOrder}</span>
            </button>

            <button
              type="button"
              disabled={isOffline || isBusy}
              onClick={() => onAccept(order)}
              className="min-h-[44px] flex-1 px-4 py-2 rounded-xl bg-raakky-green hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition active:scale-98"
              title={isOffline ? t.offlineActionDisabled : t.acceptOrder}
            >
              {isBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isOffline ? (
                <WifiOff className="w-4 h-4" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>{t.acceptOrder}</span>
            </button>
          </>
        )}

        {!isNew && nextAction && onAdvanceStatus && (
          <button
            type="button"
            disabled={isOffline || isBusy || Boolean(nextAction.blockedReasonEn)}
            onClick={() => onAdvanceStatus(order, nextAction.nextStatus)}
            className="min-h-[44px] flex-1 px-4 py-2 rounded-xl bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition active:scale-98"
            title={
              isOffline
                ? t.offlineActionDisabled
                : nextAction.blockedReasonEn || nextAction.labelEn
            }
          >
            {isBusy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isOffline ? (
              <WifiOff className="w-4 h-4" />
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
    </motion.article>
  );
};
