export type Language = 'en' | 'ta';

export type StaffRole = 'OWNER' | 'MANAGER' | 'STAFF';

export interface StaffUser {
  id: string;
  username: string;
  fullName: string;
  phone: string;
  role: StaffRole;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
}

export interface AuthSession {
  token: string;
  user: StaffUser;
}

export interface ShopSettings {
  id?: number;
  isOpen: boolean;
  orderAcceptancePaused: boolean;
  pauseReasonEn: string;
  pauseReasonTa: string;
  minOrderAmount: number;
  deliveryFee: number;
  freeDeliveryThreshold?: number;
  storePhone: string;
  storeAddressEn: string;
  storeAddressTa: string;
  storeMapUrl: string;
  deliveryRadiusKm: number;
  estimatedDeliveryMins: number;
  estimatedPickupMins: number;
  bannerMessageEn?: string;
  bannerMessageTa?: string;
  retentionDaysOrders: number;
  retentionDaysNotifications: number;
  retentionDaysSessions: number;
  updatedAt?: string;
}

export interface DeliveryLocality {
  id: string;
  nameEn: string;
  nameTa: string;
  isAvailable: boolean;
  defaultPincode: string;
}

export interface Category {
  id: string;
  slug: string;
  nameEn: string;
  nameTa: string;
  descriptionEn: string;
  descriptionTa: string;
  iconName: string;
  displayOrder: number;
}

export type CutType =
  | 'curry_medium'
  | 'curry_small'
  | 'chukka_cut'
  | 'fry_bite_size'
  | 'drumstick_cut'
  | 'wings_cut'
  | 'thigh_cut'
  | 'boneless_cubes'
  | 'fillet_whole'
  | 'standard_cut'
  | 'biryani_large'
  | 'lollipop_cut'
  | 'keema_mince';

export type SkinType = 'skin_off' | 'skin_on';

export interface ProductVariant {
  id: string;
  productId: string;
  weightGrams: number;
  weightLabelEn: string;
  weightLabelTa: string;
  price: number;
  originalPrice?: number;
  isAvailable: boolean;
  stockCount: number;
  lowStockThreshold?: number;
}

export interface Product {
  id: string;
  categoryId: string;
  categoryNameEn?: string;
  categoryNameTa?: string;
  slug: string;
  nameEn: string;
  nameTa: string;
  shortDescEn?: string;
  shortDescTa?: string;
  descriptionEn: string;
  descriptionTa: string;
  imageUrl: string;
  isAvailable: boolean;
  isFeatured?: boolean;
  isPopular?: boolean;
  allowSkinSelection: boolean;
  defaultSkinType?: 'skin_on' | 'skin_off' | string;
  bonelessType?: string;
  supportedCuts: CutType[] | string[];
  displayOrder?: number;
  variants: ProductVariant[];
  searchAliases?: string[];
  storageTipsEn?: string;
  storageTipsTa?: string;
  approxWeightPerPiece?: {
    minGrams: number;
    maxGrams: number;
    noteEn?: string;
    noteTa?: string;
  };
  approxPieceCount?: {
    [weightGrams: number]: { min: number; max: number };
  };
  createdAt?: string;
  updatedAt?: string;
}

export type OrderType = 'DELIVERY' | 'PICKUP';

export type OrderStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'OUT_FOR_DELIVERY'
  | 'COMPLETED'
  | 'CANCELLED';

export type PaymentMethod =
  | 'CASH_ON_DELIVERY'
  | 'PAY_AT_STORE'
  | 'PAY_ONLINE'
  | 'UPI_GPAY'
  | 'UPI_PHONEPE'
  | 'UPI_PAYTM'
  | 'UPI_QR'
  | 'UPI_ID';

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export type PaymentVerificationStatus =
  | 'unpaid'
  | 'verification_pending'
  | 'paid'
  | 'failed';

export interface CustomerAddress {
  id?: string;
  label?: 'Home' | 'Work' | 'Other';
  recipientName: string;
  recipientPhone: string;
  localityId?: string;
  localityName?: string;
  flatNumber: string;
  streetAddress: string;
  landmark?: string;
  pincode: string;
  deliveryNotes?: string;
}

export interface OrderItemRecord {
  id: string;
  productId: string;
  variantId: string;
  productNameEn: string;
  productNameTa: string;
  imageUrl: string;
  weightGrams: number;
  weightLabelEn: string;
  weightLabelTa: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  cutType: CutType | string;
  skinType?: SkinType;
  specialInstructions?: string;
}

export interface OrderStatusTimelineEntry {
  status: OrderStatus;
  timestamp: string;
  changedBy: string;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  invoiceNumber?: string;
  invoiceId?: string;
  customerId: string;
  firebaseUid?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  source?: string;
  orderType: OrderType;
  status: OrderStatus;
  rejectionReason?: string;
  cancellationReason?: string;
  deliveryAddress?: CustomerAddress;
  items: OrderItemRecord[];
  itemTotal: number;
  deliveryFee: number;
  packagingFee: number;
  discount: number;
  finalTotal: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentVerificationStatus?: PaymentVerificationStatus;
  paymentReference?: string;
  paymentInitiatedAt?: string;
  paymentConfirmationRequestedAt?: string;
  paymentVerifiedAt?: string;
  paymentVerifiedBy?: string;
  upiTransactionId?: string;
  upiApp?: string;
  estimatedTime?: string;
  notes?: string;
  acceptedBy?: string;
  acceptedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  statusTimeline: OrderStatusTimelineEntry[];
}

export interface Invoice {
  id: string;
  invoiceNumber: string; // Format: RK-2026-000001
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  orderType: OrderType;
  deliveryAddress?: string;
  itemTotal: number;
  deliveryFee: number;
  discount: number;
  finalTotal: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  itemsSnapshot: OrderItemRecord[];
  issuedBy: string;
  isVoid: boolean;
  voidReason?: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  phone: string;
  name: string;
  email?: string;
  isPhoneVerified: boolean;
  totalOrdersCompleted: number;
  totalSpent: number;
  lastOrderDate?: string;
  addresses: CustomerAddress[];
  createdAt: string;
}

export type ReportPeriod =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month'
  | 'custom';

export interface ReportSummary {
  period: ReportPeriod;
  dateRange: { from: string; to: string };
  metrics: {
    ordersReceived: number;
    ordersAccepted: number;
    ordersRejected: number;
    ordersCompleted: number;
    ordersCancelled: number;
    confirmedOrderValue: number;
    collectedCash: number;
    outstandingCollections: number;
    refundedAmount: number;
    averageCompletedOrderValue: number;
  };
  fulfillmentSplit: {
    deliveryCount: number;
    pickupCount: number;
    deliveryValue: number;
    pickupValue: number;
  };
  paymentMethodSplit: {
    cashOnDelivery: number;
    payAtStore: number;
    onlineUPI: number;
  };
  popularProducts: {
    productId: string;
    productNameEn: string;
    productNameTa: string;
    totalQuantityKg: number;
    ordersCount: number;
    revenue: number;
  }[];
  packageSales: {
    weightLabelEn: string;
    weightLabelTa: string;
    count: number;
    revenue: number;
  }[];
}

export interface InventoryLog {
  id: string;
  variantId: string;
  productId: string;
  productNameEn: string;
  weightLabelEn: string;
  changeType: 'ORDER_RESERVED' | 'ORDER_DEDUCTED' | 'ORDER_RELEASED' | 'MANUAL_ADJUSTMENT' | 'RESTOCK';
  quantityChanged: number;
  balanceAfter: number;
  referenceOrderId?: string;
  performedBy: string;
  reason?: string;
  createdAt: string;
}

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export type ConnectionState = 'online' | 'offline' | 'reconnecting';

export interface DeviceSession {
  id: string;
  deviceId: string;
  deviceLabel: string;
  userAgent?: string;
  isCurrent: boolean;
  lastSeenAt: string;
  createdAt: string;
  expiresAt: string;
}

export type BuiltinNotificationSoundId =
  | 'kitchen-chime'
  | 'counter-bell'
  | 'urgent-alert'
  | 'soft-melody'
  | 'door-chime'
  | 'digital-beep';

export interface CustomNotificationAudioMeta {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

export interface NotificationPreferences {
  enabled: boolean;
  soundEnabled: boolean;
  browserNotificationsEnabled: boolean;
  soundId: string;
}

export interface ToastNotification {
  id: string;
  type: ToastType;
  titleEn: string;
  titleTa: string;
  messageEn?: string;
  messageTa?: string;
  duration?: number;
  actionLabelEn?: string;
  actionLabelTa?: string;
  actionPath?: string;
  secondaryLabelEn?: string;
  secondaryLabelTa?: string;
  secondaryPath?: string;
}

export interface ConfirmationDialogOptions {
  isOpen: boolean;
  titleEn: string;
  titleTa: string;
  messageEn: string;
  messageTa: string;
  confirmLabelEn?: string;
  confirmLabelTa?: string;
  cancelLabelEn?: string;
  cancelLabelTa?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
}
