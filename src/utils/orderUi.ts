import { Order, OrderStatus, PaymentMethod, PaymentStatus, PaymentVerificationStatus } from '../types';

export function isUpiOrder(order: Pick<Order, 'paymentMethod'>): boolean {
  const m = String(order.paymentMethod || '').trim().toUpperCase();
  return (
    m === 'UPI_QR' ||
    m === 'UPI_ID' ||
    m === 'UPI_GPAY' ||
    m === 'UPI_PHONEPE' ||
    m === 'UPI_PAYTM' ||
    m === 'UPI' ||
    m === 'UPI_PAYMENT'
  );
}

export function getEffectivePaymentVerificationStatus(
  order: Pick<Order, 'paymentStatus' | 'paymentVerificationStatus'>
): PaymentVerificationStatus {
  if (order.paymentVerificationStatus) return order.paymentVerificationStatus;
  if (order.paymentStatus === 'PAID') return 'paid';
  if (order.paymentStatus === 'FAILED') return 'failed';
  return 'unpaid';
}

export interface StatusStyleMeta {
  labelEn: string;
  labelTa: string;
  badgeStyle: React.CSSProperties;
  accentColor: string;
  dotColor: string;
  isUrgent?: boolean;
}

export function getOrderStatusMeta(status: OrderStatus): StatusStyleMeta {
  switch (status) {
    case 'PENDING':
      return {
        labelEn: 'New Order',
        labelTa: 'புதிய ஆர்டர்',
        badgeStyle: {
          backgroundColor: 'var(--rk-state-new-bg)',
          borderColor: 'var(--rk-state-new-border)',
          color: 'var(--rk-state-new-text)',
        },
        accentColor: '#d97706',
        dotColor: '#f59e0b',
        isUrgent: true,
      };
    case 'ACCEPTED':
      return {
        labelEn: 'Accepted',
        labelTa: 'ஏற்றுக்கொள்ளப்பட்டது',
        badgeStyle: {
          backgroundColor: 'var(--rk-state-accepted-bg)',
          borderColor: 'var(--rk-state-accepted-border)',
          color: 'var(--rk-state-accepted-text)',
        },
        accentColor: '#2563eb',
        dotColor: '#3b82f6',
      };
    case 'PREPARING':
      return {
        labelEn: 'Preparing',
        labelTa: 'தயாராகிறது',
        badgeStyle: {
          backgroundColor: 'var(--rk-state-preparing-bg)',
          borderColor: 'var(--rk-state-preparing-border)',
          color: 'var(--rk-state-preparing-text)',
        },
        accentColor: '#ea580c',
        dotColor: '#f97316',
      };
    case 'READY_FOR_PICKUP':
      return {
        labelEn: 'Ready for Pickup',
        labelTa: 'பெறத் தயார்',
        badgeStyle: {
          backgroundColor: 'var(--rk-state-ready-bg)',
          borderColor: 'var(--rk-state-ready-border)',
          color: 'var(--rk-state-ready-text)',
        },
        accentColor: '#7c3aed',
        dotColor: '#8b5cf6',
      };
    case 'OUT_FOR_DELIVERY':
      return {
        labelEn: 'Out for Delivery',
        labelTa: 'டெலிவரிக்கு அனுப்பப்பட்டது',
        badgeStyle: {
          backgroundColor: 'var(--rk-state-ready-bg)',
          borderColor: 'var(--rk-state-ready-border)',
          color: 'var(--rk-state-ready-text)',
        },
        accentColor: '#4f46e5',
        dotColor: '#6366f1',
      };
    case 'COMPLETED':
      return {
        labelEn: 'Completed',
        labelTa: 'நிறைவடைந்தது',
        badgeStyle: {
          backgroundColor: 'var(--rk-state-completed-bg)',
          borderColor: 'var(--rk-state-completed-border)',
          color: 'var(--rk-state-completed-text)',
        },
        accentColor: '#15803d',
        dotColor: '#22c55e',
      };
    case 'REJECTED':
      return {
        labelEn: 'Rejected',
        labelTa: 'நிராகரிக்கப்பட்டது',
        badgeStyle: {
          backgroundColor: 'var(--rk-state-cancelled-bg)',
          borderColor: 'var(--rk-state-cancelled-border)',
          color: 'var(--rk-state-cancelled-text)',
        },
        accentColor: '#b91c1c',
        dotColor: '#ef4444',
      };
    case 'CANCELLED':
    default:
      return {
        labelEn: 'Cancelled',
        labelTa: 'ரத்து செய்யப்பட்டது',
        badgeStyle: {
          backgroundColor: 'var(--rk-surface-subtle)',
          borderColor: 'var(--rk-border-strong)',
          color: 'var(--rk-text-secondary)',
        },
        accentColor: '#71717a',
        dotColor: '#71717a',
      };
  }
}

export function getPaymentBadgeMeta(
  status: PaymentStatus,
  method: PaymentMethod,
  verificationStatus?: PaymentVerificationStatus
) {
  const methodShort =
    method === 'CASH_ON_DELIVERY'
      ? 'COD'
      : method === 'PAY_AT_STORE'
      ? 'Pay at Store'
      : method === 'UPI_QR' || method.startsWith('UPI')
      ? 'UPI Payment'
      : method.replace(/_/g, ' ');

  const effective =
    verificationStatus ||
    (status === 'PAID' ? 'paid' : status === 'FAILED' ? 'failed' : 'unpaid');

  if (effective === 'paid' || status === 'PAID') {
    return {
      labelEn: 'Paid',
      labelTa: 'செலுத்தப்பட்டது',
      methodLabel: methodShort,
      verificationState: 'paid' as PaymentVerificationStatus,
      isPaid: true,
      isFailed: false,
      isVerificationPending: false,
      style: {
        backgroundColor: 'var(--rk-state-completed-bg)',
        borderColor: 'var(--rk-state-completed-border)',
        color: 'var(--rk-state-completed-text)',
      },
    };
  }

  if (effective === 'verification_pending') {
    return {
      labelEn: 'Verification Pending',
      labelTa: 'சரிபார்ப்பு நிலுவை',
      methodLabel: methodShort,
      verificationState: 'verification_pending' as PaymentVerificationStatus,
      isPaid: false,
      isFailed: false,
      isVerificationPending: true,
      style: {
        backgroundColor: 'rgba(245, 158, 11, 0.16)',
        borderColor: 'rgba(217, 119, 6, 0.45)',
        color: '#92400e',
      },
    };
  }

  if (effective === 'failed' || status === 'FAILED') {
    return {
      labelEn: 'Payment Failed',
      labelTa: 'தோல்வி',
      methodLabel: methodShort,
      verificationState: 'failed' as PaymentVerificationStatus,
      isPaid: false,
      isFailed: true,
      isVerificationPending: false,
      style: {
        backgroundColor: 'var(--rk-state-cancelled-bg)',
        borderColor: 'var(--rk-state-cancelled-border)',
        color: 'var(--rk-state-cancelled-text)',
      },
    };
  }

  return {
    labelEn: 'Unpaid',
    labelTa: 'நிலுவை',
    methodLabel: methodShort,
    verificationState: 'unpaid' as PaymentVerificationStatus,
    isPaid: false,
    isFailed: false,
    isVerificationPending: false,
    style: {
      backgroundColor: 'var(--rk-state-new-bg)',
      borderColor: 'var(--rk-state-new-border)',
      color: 'var(--rk-state-new-text)',
    },
  };
}

export function formatCutLabel(cutType: string): string {
  const map: Record<string, string> = {
    curry_medium: 'Medium Curry Cut',
    curry_small: 'Small Curry Cut',
    biryani_large: 'Large Biryani Cut',
    boneless_cubes: 'Boneless Cubes',
    fillet_whole: 'Whole Fillet',
    drumstick_cut: 'Drumstick Cut',
    wings_cut: 'Wings Cut',
    thigh_bone_in: 'Thigh Bone-in',
    thigh_boneless: 'Thigh Boneless',
    thigh_cut: 'Thigh Cut',
    chukka_cut: 'Chukka Cut',
    fry_bite_size: '65 Fry Bite-Size',
    standard_cut: 'Standard Cut',
    lollipop_cut: 'Lollipop Cut',
    keema_mince: 'Keema Mince',
  };
  return map[cutType] || cutType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  if (Number.isNaN(diffMs)) return '';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatClockTime(isoDate: string): string {
  try {
    return new Date(isoDate).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '';
  }
}

export function isActiveOrderStatus(status: OrderStatus): boolean {
  return (
    status === 'PENDING' ||
    status === 'ACCEPTED' ||
    status === 'PREPARING' ||
    status === 'READY_FOR_PICKUP' ||
    status === 'OUT_FOR_DELIVERY'
  );
}

export function isHistoryOrderStatus(status: OrderStatus): boolean {
  return status === 'COMPLETED' || status === 'CANCELLED' || status === 'REJECTED';
}

export function getNextActionForOrder(order: Order): {
  nextStatus: OrderStatus;
  labelEn: string;
  labelTa: string;
  blockedReasonEn?: string;
  blockedReasonTa?: string;
} | null {
  if (order.status === 'ACCEPTED') {
    return { nextStatus: 'PREPARING', labelEn: 'Mark as Preparing', labelTa: 'தயாரிக்கத் தொடங்கு' };
  }
  if (order.status === 'PREPARING') {
    return order.orderType === 'DELIVERY'
      ? { nextStatus: 'OUT_FOR_DELIVERY', labelEn: 'Out for Delivery', labelTa: 'டெலிவரிக்கு அனுப்பு' }
      : { nextStatus: 'READY_FOR_PICKUP', labelEn: 'Mark Ready', labelTa: 'தயாரானது எனக் குறி' };
  }
  if (order.status === 'READY_FOR_PICKUP' || order.status === 'OUT_FOR_DELIVERY') {
    const isUnpaidUpi =
      isUpiOrder(order) &&
      getEffectivePaymentVerificationStatus(order) !== 'paid' &&
      order.paymentStatus !== 'PAID';

    return {
      nextStatus: 'COMPLETED',
      labelEn: 'Mark Completed',
      labelTa: 'நிறைவு செய்',
      blockedReasonEn: isUnpaidUpi
        ? 'Verify UPI payment receipt before marking delivery completed.'
        : undefined,
      blockedReasonTa: isUnpaidUpi
        ? 'ஆர்டரை நிறைவு செய்வதற்கு முன் UPI பணவரவைச் சரிபார்க்கவும்.'
        : undefined,
    };
  }
  return null;
}

export function formatItemsSummary(order: Order, lang: 'en' | 'ta'): string {
  if (!order.items || order.items.length === 0) return 'No items';
  const parts = order.items.slice(0, 2).map((item) => {
    const name = lang === 'ta' ? item.productNameTa : item.productNameEn;
    return `${item.quantity}x ${name} (${item.weightGrams >= 1000 ? `${item.weightGrams / 1000}kg` : `${item.weightGrams}g`})`;
  });
  if (order.items.length > 2) {
    parts.push(`+${order.items.length - 2} more`);
  }
  return parts.join(' · ');
}
