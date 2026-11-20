import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  Clock,
  CheckCircle,
  Truck,
  Store,
  XCircle,
  IndianRupee,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  RefreshCw,
  PackageCheck,
  ChevronRight,
  Phone,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useShop } from '../contexts/ShopContext';
import { useNotification } from '../contexts/NotificationContext';
import { api } from '../services/api';
import { ReportPeriod, Order } from '../types';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export const Dashboard: React.FC = () => {
  const { t, language } = useLanguage();
  const { settings, refreshOrders } = useShop();
  const { addToast, showConfirmDialog } = useNotification();

  const [period, setPeriod] = useState<ReportPeriod>('today');
  const [isLoading, setIsLoading] = useState(true);
  const [data, setData] = useState<{
    counts: Record<string, number>;
    finances: {
      confirmedOrderValue: number;
      collectedAmount: number;
      outstandingPayment: number;
      refundedAmount: number;
    };
    recentOrders: Order[];
  } | null>(null);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.getDashboard(period);
      setData(res);
    } catch (err) {
      console.error('Failed to load dashboard', err);
    } finally {
      setIsLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleQuickAccept = (order: Order) => {
    showConfirmDialog({
      titleEn: `Accept Order ${order.orderNumber}?`,
      titleTa: `ஆர்டர் ${order.orderNumber} ஏற்கவா?`,
      messageEn: `Accept order for ${order.customerName} (₹${order.finalTotal}). This creates the sequential invoice and moves the order to preparation.`,
      messageTa: `${order.customerName} அவர்களின் ஆர்டரை ஏற்கவும் (₹${order.finalTotal}).`,
      confirmLabelEn: 'Accept Order',
      confirmLabelTa: 'ஆர்டரை ஏற்றுக்கொள்',
      onConfirm: async () => {
        try {
          const res = await api.acceptOrder(order.id);
          addToast(
            'success',
            'Order Accepted',
            'ஆர்டர் ஏற்றுக்கொள்ளப்பட்டது',
            `Invoice ${res.invoice.invoiceNumber} created.`,
            `ரசீது ${res.invoice.invoiceNumber} உருவாக்கப்பட்டது.`
          );
          await fetchDashboardData();
          await refreshOrders();
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to accept order';
          addToast('error', 'Accept Failed', 'ஆர்டரை ஏற்க முடியவில்லை', msg, msg);
        }
      },
    });
  };

  const periods: { key: ReportPeriod; label: string }[] = [
    { key: 'today', label: t.periodToday },
    { key: 'yesterday', label: t.periodYesterday },
    { key: 'this_week', label: t.periodThisWeek },
    { key: 'this_month', label: t.periodThisMonth },
  ];

  if (isLoading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" label={t.loading} />
      </div>
    );
  }

  const counts = data?.counts || {
    pending: 0,
    accepted: 0,
    preparing: 0,
    readyForPickup: 0,
    outForDelivery: 0,
    completed: 0,
    rejected: 0,
    cancelled: 0,
  };

  const finances = data?.finances || {
    confirmedOrderValue: 0,
    collectedAmount: 0,
    outstandingPayment: 0,
    refundedAmount: 0,
  };

  // Extract pending orders for urgent action center
  const pendingOrders = (data?.recentOrders || []).filter((o) => o.status === 'PENDING');
  const activeOrdersCount = counts.accepted + counts.preparing + counts.outForDelivery + counts.readyForPickup;

  return (
    <div className="space-y-6">
      {/* Top Banner & Timeframe Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-neutral-200 shadow-sm">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading uppercase tracking-wide text-neutral-900">
            {t.todayOverview}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-sans mt-0.5">
            Operational dashboard for online order fulfillment
          </p>
        </div>

        {/* Quick Period Filter Pill Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {periods.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                period === p.key
                  ? 'bg-neutral-900 text-white shadow-sm'
                  : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
              }`}
            >
              {p.label}
            </button>
          ))}
          <button
            onClick={() => {
              fetchDashboardData();
              refreshOrders();
            }}
            title={t.refresh}
            className="p-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-600 transition"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* URGENT ACTION CENTER: Pending Orders requiring Acceptance/Rejection */}
      {counts.pending > 0 && (
        <div className="bg-amber-50 border-2 border-amber-400 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-600"></span>
              </span>
              <h2 className="font-heading font-black text-lg uppercase tracking-wide text-amber-950">
                Action Required: {counts.pending} Incoming Order{counts.pending > 1 ? 's' : ''} Awaiting Review
              </h2>
            </div>
            <Link
              to="/orders?status=PENDING"
              className="text-xs font-bold text-amber-900 hover:underline flex items-center gap-1"
            >
              <span>Manage in Orders View</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <p className="text-xs text-amber-800 mb-4">
            Customers have submitted these orders via App B. Review cuts, package sizes, and accept to create invoices and start cutting.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingOrders.slice(0, 4).map((pOrder) => (
              <div
                key={pOrder.id}
                className="bg-white rounded-lg p-4 border border-amber-300 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                    <span className="font-mono font-black text-sm text-neutral-900">
                      {pOrder.orderNumber}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                      {pOrder.orderType === 'DELIVERY' ? 'Home Delivery' : 'Pickup'}
                    </span>
                  </div>

                  <div className="mt-2 text-xs">
                    <div className="font-bold text-neutral-900">{pOrder.customerName}</div>
                    <div className="text-neutral-500 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-neutral-400" />
                      <span>{pOrder.customerPhone}</span>
                    </div>
                  </div>

                  <div className="mt-2.5 py-1.5 px-2 bg-neutral-50 rounded text-xs text-neutral-700">
                    <span className="font-semibold">{pOrder.items.length} item(s): </span>
                    <span className="text-neutral-600">
                      {pOrder.items.map((i) => `${i.productNameEn} (${i.weightLabelEn})`).join(', ')}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between">
                  <div className="font-heading font-black text-base text-neutral-900">
                    ₹{pOrder.finalTotal}
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to="/orders?status=PENDING"
                      className="px-3 py-1.5 border border-neutral-200 hover:bg-neutral-50 text-neutral-700 text-xs font-semibold rounded-lg transition"
                    >
                      Details
                    </Link>
                    <button
                      onClick={() => handleQuickAccept(pOrder)}
                      className="px-4 py-1.5 bg-raakky-green hover:bg-green-700 text-white text-xs font-bold rounded-lg transition shadow-sm active:scale-95 flex items-center gap-1"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Accept</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Financial Health KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Confirmed Order Value */}
        <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              {t.confirmedOrderValue}
            </span>
            <div className="w-8 h-8 rounded-lg bg-orange-100 text-raakky-orange-dark flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-black font-heading text-neutral-900 tracking-tight">
              ₹{finances.confirmedOrderValue.toLocaleString('en-IN')}
            </span>
          </div>
          <p className="text-[11px] text-neutral-400 mt-1 font-sans">
            Accepted & fulfilling orders only
          </p>
        </div>

        {/* Collected Cash */}
        <div className="bg-white p-5 rounded-xl border border-green-200 bg-gradient-to-br from-white to-green-50/30 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-green-800">
              {t.collectedCash}
            </span>
            <div className="w-8 h-8 rounded-lg bg-green-100 text-green-700 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-black font-heading text-green-700 tracking-tight">
              ₹{finances.collectedAmount.toLocaleString('en-IN')}
            </span>
          </div>
          <p className="text-[11px] text-green-600 mt-1 font-sans">
            Verified cash in shop till
          </p>
        </div>

        {/* Outstanding Payment */}
        <div className="bg-white p-5 rounded-xl border border-amber-200 bg-gradient-to-br from-white to-amber-50/30 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              {t.outstandingPayments}
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-black font-heading text-amber-700 tracking-tight">
              ₹{finances.outstandingPayment.toLocaleString('en-IN')}
            </span>
          </div>
          <p className="text-[11px] text-amber-600 mt-1 font-sans">
            COD & pickup cash pending collection
          </p>
        </div>

        {/* Counter Operational State */}
        <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Counter State
            </span>
            <Store className="w-5 h-5 text-neutral-400" />
          </div>
          <div className="mt-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                settings?.orderAcceptancePaused
                  ? 'bg-amber-100 text-amber-800'
                  : settings?.isOpen
                  ? 'bg-green-100 text-green-800'
                  : 'bg-neutral-100 text-neutral-700'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  settings?.orderAcceptancePaused
                    ? 'bg-amber-500 animate-pulse'
                    : settings?.isOpen
                    ? 'bg-green-600'
                    : 'bg-neutral-400'
                }`}
              />
              {settings?.orderAcceptancePaused
                ? t.shopPaused
                : settings?.isOpen
                ? t.shopOpen
                : t.shopClosed}
            </span>
          </div>
          <p className="text-[11px] text-neutral-400 mt-1.5 font-sans truncate">
            {activeOrdersCount} active order(s) in kitchen
          </p>
        </div>
      </div>

      {/* Operational Stage Pipeline Cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold font-heading uppercase tracking-wide text-neutral-800">
            Order Fulfillment Pipeline
          </h2>
          <Link
            to="/orders"
            className="text-xs font-bold text-raakky-red hover:underline flex items-center gap-1"
          >
            <span>Open Orders Grid</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {/* Pending */}
          <Link
            to="/orders?status=PENDING"
            className={`p-3.5 rounded-xl border transition group shadow-2xs flex flex-col justify-between ${
              counts.pending > 0
                ? 'bg-amber-50/70 border-amber-300 ring-2 ring-amber-300/30'
                : 'bg-white border-neutral-200 hover:border-raakky-red'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider truncate">
                {t.statusPending}
              </span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-black font-heading text-neutral-900 group-hover:text-raakky-red transition">
              {counts.pending}
            </div>
          </Link>

          {/* Accepted */}
          <Link
            to="/orders?status=ACCEPTED"
            className="bg-white p-3.5 rounded-xl border border-neutral-200 hover:border-blue-500 transition group shadow-2xs flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider truncate">
                {t.statusAccepted}
              </span>
              <PackageCheck className="w-4 h-4 text-blue-500" />
            </div>
            <div className="mt-2 text-2xl font-black font-heading text-neutral-900 group-hover:text-blue-600 transition">
              {counts.accepted}
            </div>
          </Link>

          {/* Preparing */}
          <Link
            to="/orders?status=PREPARING"
            className="bg-white p-3.5 rounded-xl border border-neutral-200 hover:border-orange-500 transition group shadow-2xs flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider truncate">
                {t.statusPreparing}
              </span>
              <ShoppingBag className="w-4 h-4 text-orange-500" />
            </div>
            <div className="mt-2 text-2xl font-black font-heading text-neutral-900 group-hover:text-orange-600 transition">
              {counts.preparing}
            </div>
          </Link>

          {/* Ready for Pickup */}
          <Link
            to="/orders?status=READY_FOR_PICKUP"
            className="bg-white p-3.5 rounded-xl border border-neutral-200 hover:border-purple-500 transition group shadow-2xs flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider truncate">
                {t.statusReadyForPickup}
              </span>
              <Store className="w-4 h-4 text-purple-500" />
            </div>
            <div className="mt-2 text-2xl font-black font-heading text-neutral-900 group-hover:text-purple-600 transition">
              {counts.readyForPickup}
            </div>
          </Link>

          {/* Out for Delivery */}
          <Link
            to="/orders?status=OUT_FOR_DELIVERY"
            className="bg-white p-3.5 rounded-xl border border-neutral-200 hover:border-indigo-500 transition group shadow-2xs flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider truncate">
                {t.statusOutForDelivery}
              </span>
              <Truck className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="mt-2 text-2xl font-black font-heading text-neutral-900 group-hover:text-indigo-600 transition">
              {counts.outForDelivery}
            </div>
          </Link>

          {/* Completed */}
          <Link
            to="/orders?status=COMPLETED"
            className="bg-white p-3.5 rounded-xl border border-neutral-200 hover:border-green-600 transition group shadow-2xs flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider truncate">
                {t.statusCompleted}
              </span>
              <CheckCircle className="w-4 h-4 text-green-600" />
            </div>
            <div className="mt-2 text-2xl font-black font-heading text-neutral-900 group-hover:text-green-600 transition">
              {counts.completed}
            </div>
          </Link>

          {/* Rejected */}
          <Link
            to="/orders?status=REJECTED"
            className="bg-white p-3.5 rounded-xl border border-neutral-200 hover:border-red-600 transition group shadow-2xs flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider truncate">
                {t.statusRejected}
              </span>
              <XCircle className="w-4 h-4 text-red-500" />
            </div>
            <div className="mt-2 text-2xl font-black font-heading text-neutral-900 group-hover:text-red-600 transition">
              {counts.rejected}
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Incoming Orders Feed */}
      <div className="bg-white rounded-xl border border-neutral-200 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-neutral-100">
          <div>
            <h3 className="font-heading font-extrabold uppercase tracking-wide text-lg text-neutral-900">
              {t.recentIncomingOrders}
            </h3>
            <p className="text-xs text-neutral-500">Live order activity from App B</p>
          </div>
          <Link
            to="/orders"
            className="text-xs font-bold text-raakky-red hover:underline flex items-center gap-1"
          >
            <span>View All Orders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {data?.recentOrders && data.recentOrders.length > 0 ? (
          <div className="divide-y divide-neutral-100">
            {data.recentOrders.map((ord) => (
              <div key={ord.id} className="py-3.5 flex items-center justify-between gap-3 hover:bg-neutral-50/50 rounded-lg px-2 transition">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs sm:text-sm text-neutral-900">
                      {ord.orderNumber}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        ord.status === 'PENDING'
                          ? 'bg-amber-100 text-amber-800'
                          : ord.status === 'ACCEPTED'
                          ? 'bg-blue-100 text-blue-800'
                          : ord.status === 'PREPARING'
                          ? 'bg-orange-100 text-orange-800'
                          : ord.status === 'COMPLETED'
                          ? 'bg-green-100 text-green-800'
                          : ord.status === 'REJECTED'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      {ord.status}
                    </span>
                    <span className="text-[11px] text-neutral-400 hidden sm:inline">
                      {ord.orderType === 'DELIVERY' ? 'Home Delivery' : 'Pickup'}
                    </span>
                  </div>
                  <div className="text-xs text-neutral-600 mt-1 truncate">
                    <strong className="text-neutral-800">{ord.customerName}</strong> ({ord.customerPhone}) • {ord.items.length} item(s) • {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>

                <div className="text-right flex-shrink-0 flex items-center gap-3">
                  <div>
                    <div className="font-heading font-black text-base text-neutral-900">
                      ₹{ord.finalTotal}
                    </div>
                    <span
                      className={`text-[10px] font-semibold ${
                        ord.paymentStatus === 'PAID' ? 'text-green-600' : 'text-amber-600'
                      }`}
                    >
                      {ord.paymentStatus === 'PAID' ? 'Paid' : 'Unpaid'}
                    </span>
                  </div>
                  <Link
                    to="/orders"
                    className="p-1.5 rounded-lg hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700"
                    title="View details"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-sm text-neutral-500 font-sans">
            No orders received in this timeframe.
          </div>
        )}
      </div>
    </div>
  );
};
