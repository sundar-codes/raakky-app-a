import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Phone,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Order } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  formatClockTime,
  getEffectivePaymentVerificationStatus,
  getPaymentBadgeMeta,
} from '../../utils/orderUi';

interface UpiVerificationPanelProps {
  order: Order;
  isOffline: boolean;
  isBusy: boolean;
  compact?: boolean;
  onVerifyPayment: (
    order: Order,
    decision: 'paid' | 'unpaid' | 'failed',
    options?: { paymentReference?: string; notes?: string }
  ) => Promise<void> | void;
}

export const UpiVerificationPanel: React.FC<UpiVerificationPanelProps> = ({
  order,
  isOffline,
  isBusy,
  compact = false,
  onVerifyPayment,
}) => {
  const { language } = useLanguage();
  const verificationStatus = getEffectivePaymentVerificationStatus(order);
  const paymentMeta = getPaymentBadgeMeta(
    order.paymentStatus,
    order.paymentMethod,
    verificationStatus
  );

  const [utrInput, setUtrInput] = useState(order.paymentReference || '');
  const [notesInput, setNotesInput] = useState('');
  const [showNotReceivedChoices, setShowNotReceivedChoices] = useState(false);

  const isTerminalCancelled = order.status === 'REJECTED' || order.status === 'CANCELLED';
  const canVerifyOrRetry =
    !isTerminalCancelled &&
    verificationStatus !== 'paid' &&
    order.paymentStatus !== 'PAID';

  const deliveryAddressText = order.deliveryAddress
    ? `${order.deliveryAddress.flatNumber}, ${order.deliveryAddress.streetAddress}${
        order.deliveryAddress.localityName ? `, ${order.deliveryAddress.localityName}` : ''
      } - ${order.deliveryAddress.pincode}`
    : 'Store Pickup (Press Colony Counter)';

  return (
    <div className="rounded-2xl border border-line bg-surface-subtle/50 p-3.5 sm:p-4 space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <QrCode className="w-4 h-4 text-raakky-red shrink-0" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-ink-primary">
            UPI Payment Verification
          </span>
        </div>

        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-bold"
          style={paymentMeta.style}
        >
          <span>{verificationStatus}</span>
          <span>·</span>
          <span>{language === 'ta' ? paymentMeta.labelTa : paymentMeta.labelEn}</span>
        </span>
      </div>

      {/* Required Order & Customer Verification Snapshot */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-surface-card rounded-xl border border-line p-3">
        <div>
          <span className="text-[10px] font-bold uppercase text-ink-muted block">Order ID</span>
          <span className="font-mono font-bold text-ink-primary">{order.orderNumber}</span>
        </div>
        <div className="sm:text-right">
          <span className="text-[10px] font-bold uppercase text-ink-muted block">Order Total</span>
          <span className="font-heading font-extrabold text-base text-raakky-red">
            ₹{order.finalTotal.toFixed(2)}
          </span>
        </div>

        <div>
          <span className="text-[10px] font-bold uppercase text-ink-muted block">Customer</span>
          <span className="font-bold text-ink-primary block">{order.customerName}</span>
          <a
            href={`tel:${order.customerPhone}`}
            className="inline-flex items-center gap-1 font-mono text-[11px] text-raakky-red hover:underline mt-0.5"
          >
            <Phone className="w-3 h-3" />
            <span>{order.customerPhone}</span>
          </a>
        </div>

        <div className="sm:text-right">
          <span className="text-[10px] font-bold uppercase text-ink-muted block">Created Time</span>
          <span className="font-mono text-ink-secondary">
            {new Date(order.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
            })}{' '}
            · {formatClockTime(order.createdAt)}
          </span>
          <span className="text-[11px] text-ink-muted block mt-0.5">{paymentMeta.methodLabel}</span>
        </div>

        {!compact && (
          <div className="sm:col-span-2 pt-1 border-t border-line flex items-start gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-ink-muted shrink-0 mt-0.5" />
            <div>
              <span className="text-[10px] font-bold uppercase text-ink-muted block">
                {order.orderType === 'DELIVERY' ? 'Delivery Address' : 'Pickup Point'}
              </span>
              <span className="text-ink-primary font-medium">{deliveryAddressText}</span>
            </div>
          </div>
        )}
      </div>

      {/* Verification Status & Timestamps */}
      {order.paymentConfirmationRequestedAt && verificationStatus === 'verification_pending' && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/35 p-2.5 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2">
          <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Customer marked UPI payment completed</p>
            <p className="text-[11px] opacity-85 font-mono">
              Requested at {formatClockTime(order.paymentConfirmationRequestedAt)}
            </p>
          </div>
        </div>
      )}

      {verificationStatus === 'paid' && (
        <div className="rounded-xl border border-emerald-300 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
          <div className="flex items-center gap-1.5 font-bold">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>UPI Payment Verified Received (paid)</span>
          </div>
          {order.paymentVerifiedAt && (
            <p className="text-[11px] font-mono">
              Verified at {formatClockTime(order.paymentVerifiedAt)}
            </p>
          )}
          {order.paymentVerifiedBy && (
            <p className="text-[11px]">Verified by: {order.paymentVerifiedBy}</p>
          )}
        </div>
      )}

      {canVerifyOrRetry && (
        <div className="space-y-3">
          {/* Mandatory Bank / UPI App Credit Reminder */}
          <div className="rounded-xl border border-red-200 dark:border-red-800/50 bg-red-50/70 dark:bg-red-950/25 p-2.5 text-[11px] text-red-900 dark:text-red-200 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-raakky-red shrink-0 mt-0.5" />
            <span>
              Check actual incoming funds to <strong>8838868286@okbizaxis</strong> in your merchant UPI app or bank statement before clicking{' '}
              <strong>Confirm Payment Received</strong>. Delivery cannot be completed while payment is unpaid.
            </span>
          </div>

          {!compact && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                disabled={isOffline || isBusy}
                value={utrInput}
                onChange={(e) => setUtrInput(e.target.value)}
                placeholder="UTR / UPI Ref (optional)"
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-surface-card border border-line-strong text-xs text-ink-primary font-mono"
              />
              <input
                type="text"
                disabled={isOffline || isBusy}
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Verification note (optional)"
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-surface-card border border-line-strong text-xs text-ink-primary"
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              disabled={isOffline || isBusy}
              onClick={() =>
                onVerifyPayment(order, 'paid', {
                  paymentReference: utrInput.trim() || undefined,
                  notes: notesInput.trim() || undefined,
                })
              }
              className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-raakky-green hover:bg-emerald-700 disabled:opacity-45 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition"
            >
              {isBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>Confirm Payment Received</span>
            </button>

            <button
              type="button"
              disabled={isOffline || isBusy}
              onClick={() => setShowNotReceivedChoices((prev) => !prev)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-red-300 dark:border-red-800/70 bg-surface-card hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-45 text-raakky-red text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
            >
              <XCircle className="w-4 h-4" />
              <span>Payment Not Received</span>
            </button>
          </div>

          {showNotReceivedChoices && (
            <div className="rounded-xl border border-line-strong bg-surface-card p-3 space-y-2 text-xs">
              <p className="font-bold text-ink-primary flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>Choose how to handle missing UPI payment:</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isOffline || isBusy}
                  onClick={() => {
                    setShowNotReceivedChoices(false);
                    onVerifyPayment(order, 'unpaid', {
                      notes: notesInput.trim() || 'Payment not received yet; kept unpaid for retry',
                    });
                  }}
                  className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-xs transition"
                >
                  Keep Unpaid (Allow Retry)
                </button>
                <button
                  type="button"
                  disabled={isOffline || isBusy}
                  onClick={() => {
                    setShowNotReceivedChoices(false);
                    onVerifyPayment(order, 'failed', {
                      notes: notesInput.trim() || 'Payment not received; marked failed for customer retry',
                    });
                  }}
                  className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl bg-red-100 hover:bg-red-200 text-red-900 font-bold text-xs transition"
                >
                  Mark Payment Failed
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
