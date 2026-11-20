import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShoppingBag,
  Clock,
  CheckCircle,
  XCircle,
  Truck,
  Store,
  Phone,
  MapPin,
  AlertTriangle,
  Receipt,
  Search,
  Filter,
  RefreshCw,
  FileText,
  IndianRupee,
  ChevronDown,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useShop } from '../contexts/ShopContext';
import { useNotification } from '../contexts/NotificationContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { Order, OrderStatus } from '../types';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export const IncomingOrders: React.FC = () => {
  const { t, language } = useLanguage();
  const { refreshOrders } = useShop();
  const { addToast, showConfirmDialog } = useNotification();
  const { isOwner, isManager, isStaff, canRecordPayment } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | 'ALL'>(
    (searchParams.get('status') as OrderStatus) || 'ALL'
  );

  // Rejection Dialog State
  const [rejectingOrderId, setRejectingOrderId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Record Payment Dialog State
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [collectedAmount, setCollectedAmount] = useState<number>(0);
  const [paymentNote, setPaymentNote] = useState('');

  const fetchOrders = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await api.getOrders({
        status: selectedStatus === 'ALL' ? undefined : selectedStatus,
        search: searchQuery.trim() || undefined,
      });
      setOrders(data);
    } catch (err) {
      console.error('Failed to load orders', err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedStatus, searchQuery]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleStatusFilterChange = (status: OrderStatus | 'ALL') => {
    setSelectedStatus(status);
    if (status === 'ALL') {
      searchParams.delete('status');
    } else {
      searchParams.set('status', status);
    }
    setSearchParams(searchParams);
  };

  // ACCEPT ORDER HANDLER
  const handleAcceptOrder = (order: Order) => {
    showConfirmDialog({
      titleEn: `${t.confirmAcceptTitle} (${order.orderNumber})`,
      titleTa: `${t.confirmAcceptTitle} (${order.orderNumber})`,
      messageEn: `${t.confirmAcceptMsg} Total: ₹${order.finalTotal}`,
      messageTa: `${t.confirmAcceptMsg} மொத்தம்: ₹${order.finalTotal}`,
      confirmLabelEn: t.acceptOrderBtn,
      confirmLabelTa: t.acceptOrderBtn,
      onConfirm: async () => {
        try {
          const res = await api.acceptOrder(order.id);
          addToast(
            'success',
            'Order Accepted',
            'ஆர்டர் ஏற்றுக்கொள்ளப்பட்டது',
            `Invoice ${res.invoice.invoiceNumber} created. Stock reserved.`,
            `ரசீது ${res.invoice.invoiceNumber} உருவாக்கப்பட்டது. இருப்பு ஒதுக்கப்பட்டது.`
          );
          await fetchOrders();
          await refreshOrders();
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to accept order';
          addToast('error', 'Accept Failed', 'ஆர்டரை ஏற்க முடியவில்லை', msg, msg);
        }
      },
    });
  };

  // REJECT ORDER HANDLER
  const submitRejection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingOrderId || !rejectionReason.trim()) return;

    try {
      await api.rejectOrder(rejectingOrderId, rejectionReason.trim());
      addToast(
        'warning',
        'Order Rejected',
        'ஆர்டர் நிராகரிக்கப்பட்டது',
        'Customer has been informed with rejection reason.',
        'காரணத்துடன் வாடிக்கையாளருக்கு தகவல் தெரிவிக்கப்பட்டுள்ளது.'
      );
      setRejectingOrderId(null);
      setRejectionReason('');
      await fetchOrders();
      await refreshOrders();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reject order';
      addToast('error', 'Rejection Error', 'நிராகரிப்பில் பிழை', msg, msg);
    }
  };

  // ADVANCE ORDER STATUS HANDLER
  const handleAdvanceStatus = (order: Order, nextStatus: OrderStatus) => {
    const nextStatusName = language === 'ta' ? t[`status${nextStatus.charAt(0) + nextStatus.slice(1).toLowerCase().replace(/_([a-z])/g, (_, g) => g.toUpperCase())}` as keyof typeof t] || nextStatus : nextStatus;

    showConfirmDialog({
      titleEn: `Update Status to ${nextStatus}?`,
      titleTa: `நிலையை ${nextStatusName} என மாற்றவா?`,
      messageEn: `Update order ${order.orderNumber} to ${nextStatus}. The customer will see live progression on App B.`,
      messageTa: `ஆர்டர் ${order.orderNumber} நிலையை மாற்றவும். வாடிக்கையாளர் App B இல் பார்க்கலாம்.`,
      confirmLabelEn: 'Update Status',
      confirmLabelTa: 'நிலையைப் புதுப்பி',
      onConfirm: async () => {
        try {
          await api.updateOrderStatus(order.id, nextStatus);
          addToast(
            'success',
            'Status Updated',
            'நிலை புதுப்பிக்கப்பட்டது',
            `Order ${order.orderNumber} is now ${nextStatus}.`,
            `ஆர்டர் நிலை மாற்றப்பட்டது.`
          );
          await fetchOrders();
          await refreshOrders();
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to update order status';
          addToast('error', 'Update Failed', 'நிலையை மாற்ற முடியவில்லை', msg, msg);
        }
      },
    });
  };

  // RECORD PAYMENT HANDLER
  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingOrderId) return;

    try {
      await api.recordPayment(payingOrderId, {
        amountCollected: collectedAmount,
        paymentMethod: 'CASH_ON_DELIVERY',
        notes: paymentNote,
      });
      addToast(
        'success',
        'Payment Recorded',
        'பணம் வசூலிக்கப்பட்டது',
        t.paymentRecordedSuccess,
        t.paymentRecordedSuccess
      );
      setPayingOrderId(null);
      await fetchOrders();
      await refreshOrders();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to record payment';
      addToast('error', 'Payment Error', 'பணம் பதிவதில் பிழை', msg, msg);
    }
  };

  const getNextStatuses = (order: Order): OrderStatus[] => {
    if (order.status === 'ACCEPTED') return ['PREPARING'];
    if (order.status === 'PREPARING') {
      return order.orderType === 'DELIVERY' ? ['OUT_FOR_DELIVERY'] : ['READY_FOR_PICKUP'];
    }
    if (order.status === 'OUT_FOR_DELIVERY' || order.status === 'READY_FOR_PICKUP') {
      return ['COMPLETED'];
    }
    return [];
  };

  const statusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300 animate-pulse">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>{t.statusPending}</span>
          </span>
        );
      case 'ACCEPTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-100 text-blue-900 border border-blue-200">
            <CheckCircle className="w-3.5 h-3.5 text-blue-600" />
            <span>{t.statusAccepted}</span>
          </span>
        );
      case 'PREPARING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-orange-100 text-orange-900 border border-orange-200">
            <ShoppingBag className="w-3.5 h-3.5 text-orange-600" />
            <span>{t.statusPreparing}</span>
          </span>
        );
      case 'READY_FOR_PICKUP':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-purple-100 text-purple-900 border border-purple-200">
            <Store className="w-3.5 h-3.5 text-purple-600" />
            <span>{t.statusReadyForPickup}</span>
          </span>
        );
      case 'OUT_FOR_DELIVERY':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-100 text-indigo-900 border border-indigo-200">
            <Truck className="w-3.5 h-3.5 text-indigo-600" />
            <span>{t.statusOutForDelivery}</span>
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-green-100 text-green-900 border border-green-200">
            <CheckCircle className="w-3.5 h-3.5 text-green-600" />
            <span>{t.statusCompleted}</span>
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-red-100 text-red-900 border border-red-200">
            <XCircle className="w-3.5 h-3.5 text-red-600" />
            <span>{t.statusRejected}</span>
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-neutral-200 text-neutral-800">
            <span>{t.statusCancelled}</span>
          </span>
        );
    }
  };

  const statusFilterTabs: { key: OrderStatus | 'ALL'; label: string }[] = [
    { key: 'ALL', label: t.all },
    { key: 'PENDING', label: t.statusPending },
    { key: 'ACCEPTED', label: t.statusAccepted },
    { key: 'PREPARING', label: t.statusPreparing },
    { key: 'OUT_FOR_DELIVERY', label: t.statusOutForDelivery },
    { key: 'READY_FOR_PICKUP', label: t.statusReadyForPickup },
    { key: 'COMPLETED', label: t.statusCompleted },
    { key: 'REJECTED', label: t.statusRejected },
  ];

  return (
    <div className="space-y-6">
      {/* Header and Search */}
      <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading uppercase tracking-wide text-neutral-900">
              {t.ordersHeading}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 font-sans mt-0.5">
              {t.ordersSubheading}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                fetchOrders();
                refreshOrders();
              }}
              className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 transition flex items-center gap-1.5 text-xs font-semibold"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">{t.refresh}</span>
            </button>
          </div>
        </div>

        {/* Search Bar & Status Tabs */}
        <div className="mt-5 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by order #, customer name, or phone (+91...)"
              className="w-full bg-neutral-50 border border-neutral-200 rounded-lg pl-9 pr-3 py-2 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-raakky-red/20 focus:border-raakky-red"
            />
          </div>

          {/* Horizontal Status Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {statusFilterTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => handleStatusFilterChange(tab.key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                  selectedStatus === tab.key
                    ? 'bg-neutral-900 text-white shadow-sm'
                    : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Orders Grid / Stacked Cards */}
      {isLoading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <LoadingSpinner size="lg" label="Loading Orders..." />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-xl border border-neutral-200 p-12 text-center">
          <ShoppingBag className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-neutral-800 uppercase font-heading">
            No Orders Found
          </h3>
          <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto font-sans">
            No orders match the current search or status filter. Incoming orders from App B will appear automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {orders.map((order) => {
            const nextStatuses = getNextStatuses(order);

            return (
              <div
                key={order.id}
                className={`bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col justify-between transition ${
                  order.status === 'PENDING'
                    ? 'border-amber-400 ring-2 ring-amber-400/20'
                    : 'border-neutral-200 hover:border-neutral-300'
                }`}
              >
                <div>
                  {/* Order Card Top Bar */}
                  <div className="p-4 sm:p-5 border-b border-neutral-100 flex flex-wrap items-center justify-between gap-3 bg-neutral-50/50">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-black text-sm sm:text-base text-neutral-900">
                        {order.orderNumber}
                      </span>
                      {statusBadge(order.status)}
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold ${
                          order.orderType === 'DELIVERY'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-purple-50 text-purple-700 border border-purple-200'
                        }`}
                      >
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

                    <div className="flex items-center gap-2 text-xs text-neutral-500 font-mono">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      <span>•</span>
                      <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Customer and Delivery Details */}
                  <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 border-b border-neutral-100 text-xs">
                    <div>
                      <span className="font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                        {t.customerInfo}
                      </span>
                      <div className="font-semibold text-sm text-neutral-900">
                        {order.customerName}
                      </div>
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="inline-flex items-center gap-1.5 mt-1 text-raakky-red font-semibold hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{order.customerPhone}</span>
                      </a>
                    </div>

                    {order.deliveryAddress ? (
                      <div>
                        <span className="font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                          Delivery Address
                        </span>
                        <div className="flex items-start gap-1.5 text-neutral-700">
                          <MapPin className="w-3.5 h-3.5 text-neutral-400 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="font-medium">
                              {order.deliveryAddress.flatNumber}, {order.deliveryAddress.streetAddress}
                            </p>
                            <p className="text-neutral-500">
                              {order.deliveryAddress.localityName || 'Press Colony'} - {order.deliveryAddress.pincode}
                            </p>
                            {order.deliveryAddress.deliveryNotes && (
                              <p className="mt-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                Note: {order.deliveryAddress.deliveryNotes}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <span className="font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                          Pickup Location
                        </span>
                        <p className="text-neutral-700 font-medium">
                          Shop Counter Pickup (81, Thiruvalluvar Nagar, Press Colony)
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Ordered Items List (Immutable Price and Cut Snapshot) */}
                  <div className="p-4 sm:p-5 space-y-3">
                    <span className="font-bold uppercase tracking-wider text-neutral-400 text-xs block mb-1">
                      {t.itemsList} ({order.items.length})
                    </span>

                    <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-lg overflow-hidden">
                      {order.items.map((item) => (
                        <div
                          key={item.id}
                          className="p-3 sm:p-3.5 flex items-center justify-between gap-3 bg-white hover:bg-neutral-50/50"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {item.imageUrl && (
                              <img
                                src={item.imageUrl}
                                alt={item.productNameEn}
                                className="w-11 h-11 object-cover rounded-md border border-neutral-200 flex-shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-neutral-900 truncate">
                                {language === 'ta' ? item.productNameTa : item.productNameEn}
                              </div>
                              <div className="text-xs text-neutral-500 flex flex-wrap gap-x-2 gap-y-0.5 mt-0.5">
                                <span className="font-semibold text-neutral-700">
                                  {language === 'ta' ? item.weightLabelTa : item.weightLabelEn}
                                </span>
                                <span>•</span>
                                <span>Cut: <strong className="text-neutral-800">{item.cutType.replace(/_/g, ' ')}</strong></span>
                                {item.skinType && (
                                  <>
                                    <span>•</span>
                                    <span>Skin: <strong className="text-neutral-800">{item.skinType === 'skin_on' ? t.skinOn : t.skinOff}</strong></span>
                                  </>
                                )}
                              </div>
                              {item.specialInstructions && (
                                <p className="text-[11px] text-amber-700 font-medium mt-0.5">
                                  Instructions: {item.specialInstructions}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="text-right flex-shrink-0">
                            <span className="text-xs text-neutral-500 block">
                              ₹{item.unitPrice} × {item.quantity}
                            </span>
                            <span className="font-heading font-black text-sm text-neutral-900">
                              ₹{item.subtotal}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Financial Summary & Rejection Reason (if rejected) */}
                <div className="px-4 sm:px-5 py-3 bg-neutral-50 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 text-xs">
                      <div>
                        <span className="text-neutral-500 mr-1.5">{t.paymentMethod}:</span>
                        <strong className="text-neutral-800">
                          {order.paymentMethod === 'CASH_ON_DELIVERY'
                            ? 'COD'
                            : order.paymentMethod === 'PAY_AT_STORE'
                            ? 'Pay at Store'
                            : order.paymentMethod}
                        </strong>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-neutral-500">{t.paymentStatus}:</span>
                        <span
                          className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                            order.paymentStatus === 'PAID'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {order.paymentStatus === 'PAID' ? t.paymentPaid : t.paymentUnpaid}
                        </span>
                      </div>

                      {order.status === 'REJECTED' && order.rejectionReason && (
                        <div className="text-raakky-red font-semibold">
                          Rejection: {order.rejectionReason}
                        </div>
                      )}
                    </div>

                    <div className="flex items-baseline gap-2">
                      <span className="text-xs text-neutral-500">{t.grandTotal}:</span>
                      <span className="text-xl sm:text-2xl font-black font-heading text-neutral-900">
                        ₹{order.finalTotal}
                      </span>
                    </div>
                  </div>

                {/* Operations Action Bar */}
                <div className="p-4 sm:p-5 bg-white border-t border-neutral-100 flex flex-wrap items-center justify-end gap-2.5">
                  {/* PENDING ACTIONS: Accept or Reject */}
                  {order.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingOrderId(order.id);
                          setRejectionReason('');
                        }}
                        className="px-4 py-2 border border-red-300 hover:bg-red-50 text-raakky-red text-xs font-bold rounded-lg transition"
                      >
                        {t.rejectOrderBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAcceptOrder(order)}
                        className="px-6 py-2 bg-raakky-green hover:bg-green-700 text-white text-xs font-bold rounded-lg transition shadow-sm active:scale-95 flex items-center gap-1.5"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>{t.acceptOrderBtn}</span>
                      </button>
                    </>
                  )}

                  {/* ACTIVE PROGRESSION ACTIONS */}
                  {nextStatuses.map((nxt) => (
                    <button
                      key={nxt}
                      type="button"
                      onClick={() => handleAdvanceStatus(order, nxt)}
                      className="px-4 py-2 bg-neutral-900 hover:bg-black text-white text-xs font-bold rounded-lg transition shadow-sm active:scale-95 flex items-center gap-1.5"
                    >
                      <Truck className="w-4 h-4" />
                      <span>
                        Advance to {nxt.replace(/_/g, ' ')}
                      </span>
                    </button>
                  ))}

                  {/* CASH PAYMENT COLLECTION BUTTON */}
                  {order.status !== 'PENDING' && order.status !== 'REJECTED' && order.status !== 'CANCELLED' && order.paymentStatus !== 'PAID' && canRecordPayment && (
                    <button
                      type="button"
                      onClick={() => {
                        setPayingOrderId(order.id);
                        setCollectedAmount(order.finalTotal);
                        setPaymentNote('');
                      }}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg transition shadow-sm active:scale-95 flex items-center gap-1.5"
                    >
                      <IndianRupee className="w-3.5 h-3.5" />
                      <span>{t.markAsPaid}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reject Order Modal with Mandatory Reason */}
      {rejectingOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl border border-red-200 max-w-md w-full p-6 text-neutral-900">
            <div className="flex items-center gap-3 text-raakky-red mb-3">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="font-heading font-black text-xl uppercase tracking-wide">
                {t.rejectionReasonPrompt}
              </h3>
            </div>
            <p className="text-xs text-neutral-600 mb-4 font-sans leading-relaxed">
              {t.rejectionReasonRequired}
            </p>
            <form onSubmit={submitRejection} className="space-y-4">
              <div>
                <textarea
                  required
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder={t.rejectionReasonPlaceholder}
                  className="w-full p-3 border border-neutral-300 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setRejectingOrderId(null)}
                  className="px-4 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-100 rounded-lg"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={!rejectionReason.trim()}
                  className="px-5 py-2 text-sm font-bold bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-50 text-white rounded-lg shadow-sm"
                >
                  {t.rejectOrderBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Collection Modal */}
      {payingOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl border border-green-200 max-w-md w-full p-6 text-neutral-900">
            <div className="flex items-center gap-3 text-green-700 mb-3">
              <CheckCircle className="w-6 h-6" />
              <h3 className="font-heading font-black text-xl uppercase tracking-wide">
                {t.confirmMarkPaidTitle}
              </h3>
            </div>
            <p className="text-xs text-neutral-600 mb-4 font-sans leading-relaxed">
              {t.confirmMarkPaidMsg}
            </p>
            <form onSubmit={submitPayment} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                  Cash Amount Collected (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={collectedAmount}
                  onChange={(e) => setCollectedAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 border rounded-lg text-sm font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                  Collection Note (e.g. Received by delivery rider Murugan)
                </label>
                <input
                  type="text"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="Optional note"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPayingOrderId(null)}
                  className="px-4 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-100 rounded-lg"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-bold bg-green-600 hover:bg-green-700 text-white rounded-lg shadow-sm"
                >
                  Confirm Paid
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
