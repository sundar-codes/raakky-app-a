import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  Download,
  Calendar,
  TrendingUp,
  CheckCircle,
  XCircle,
  Clock,
  Truck,
  Store,
  IndianRupee,
  RefreshCw,
  ShoppingBag,
  Layers,
  ArrowUpRight,
  PieChart,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../services/api';
import { ReportSummary, ReportPeriod } from '../types';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export const Reports: React.FC = () => {
  const { t, language } = useLanguage();
  const [period, setPeriod] = useState<ReportPeriod>('this_month');
  const [report, setReport] = useState<ReportSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchReports = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await api.getReports(period);
      setReport(data);
    } catch (err) {
      console.error('Failed to load reports', err);
    } finally {
      setIsLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const periods: { key: ReportPeriod; label: string }[] = [
    { key: 'today', label: t.periodToday },
    { key: 'yesterday', label: t.periodYesterday },
    { key: 'this_week', label: t.periodThisWeek },
    { key: 'last_week', label: t.periodLastWeek },
    { key: 'this_month', label: t.periodThisMonth },
    { key: 'last_month', label: t.periodLastMonth },
  ];

  const handleExportCsv = () => {
    if (!report) return;

    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += `The Raakky Chicken - Operational Sales Report (${report.period})\n`;
    csvContent += `Generated At,${new Date().toISOString()}\n\n`;

    csvContent += 'Operational Metrics,Value\n';
    csvContent += `Orders Received,${report.metrics.ordersReceived}\n`;
    csvContent += `Orders Accepted,${report.metrics.ordersAccepted}\n`;
    csvContent += `Orders Completed,${report.metrics.ordersCompleted}\n`;
    csvContent += `Orders Rejected,${report.metrics.ordersRejected}\n`;
    csvContent += `Orders Cancelled,${report.metrics.ordersCancelled}\n`;
    csvContent += `Confirmed Order Value (INR),${report.metrics.confirmedOrderValue}\n`;
    csvContent += `Collected Cash (INR),${report.metrics.collectedCash}\n`;
    csvContent += `Outstanding Payment (INR),${report.metrics.outstandingCollections}\n`;
    csvContent += `Average Completed Order Value (INR),${report.metrics.averageCompletedOrderValue}\n\n`;

    csvContent += 'Popular Cuts,Kilograms Sold,Orders Count,Revenue (INR)\n';
    for (const p of report.popularProducts) {
      csvContent += `"${p.productNameEn}",${p.totalQuantityKg},${p.ordersCount},${p.revenue}\n`;
    }

    csvContent += '\nPackage Sizes,Orders Count,Revenue (INR)\n';
    for (const pkg of report.packageSales) {
      csvContent += `"${pkg.weightLabelEn}",${pkg.count},${pkg.revenue}\n`;
    }

    csvContent += '\nFulfillment Mode,Orders Count,Value (INR)\n';
    csvContent += `Home Delivery,${report.fulfillmentSplit.deliveryCount},${report.fulfillmentSplit.deliveryValue}\n`;
    csvContent += `Store Pickup,${report.fulfillmentSplit.pickupCount},${report.fulfillmentSplit.pickupValue}\n`;

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `raakky-sales-report-${report.period}-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Visual calculations
  const totalValue = report ? Math.max(1, report.metrics.confirmedOrderValue) : 1;
  const collectedPct = report ? Math.round((report.metrics.collectedCash / totalValue) * 100) : 0;
  const outstandingPct = report ? Math.round((report.metrics.outstandingCollections / totalValue) * 100) : 0;

  const totalFulfillmentOrders = report
    ? Math.max(1, report.fulfillmentSplit.deliveryCount + report.fulfillmentSplit.pickupCount)
    : 1;
  const deliveryPct = report
    ? Math.round((report.fulfillmentSplit.deliveryCount / totalFulfillmentOrders) * 100)
    : 50;
  const pickupPct = 100 - deliveryPct;

  const maxCutKg = report && report.popularProducts.length > 0
    ? Math.max(...report.popularProducts.map((p) => p.totalQuantityKg), 1)
    : 10;

  const maxPkgCount = report && report.packageSales.length > 0
    ? Math.max(...report.packageSales.map((p) => p.count), 1)
    : 10;

  const acceptanceRate = report && report.metrics.ordersReceived > 0
    ? Math.round((report.metrics.ordersAccepted / report.metrics.ordersReceived) * 100)
    : 100;

  const completionRate = report && report.metrics.ordersAccepted > 0
    ? Math.round((report.metrics.ordersCompleted / report.metrics.ordersAccepted) * 100)
    : 100;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading uppercase tracking-wide text-neutral-900">
            {t.reportsHeading}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-sans mt-0.5">
            Visualized analytics & operational sales metrics
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={fetchReports}
            className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 transition"
            title={t.refresh}
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={handleExportCsv}
            disabled={!report}
            className="px-4 py-2 bg-neutral-900 hover:bg-black text-white text-xs font-bold rounded-lg transition shadow-sm flex items-center gap-1.5 active:scale-95 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{t.exportCsv}</span>
          </button>
        </div>
      </div>

      {/* Period Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {periods.map((p) => (
          <button
            key={p.key}
            onClick={() => setPeriod(p.key)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
              period === p.key
                ? 'bg-raakky-red text-white shadow-sm'
                : 'bg-white border border-neutral-200 hover:bg-neutral-50 text-neutral-700'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {isLoading || !report ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <LoadingSpinner size="lg" label="Calculating Operational Reports..." />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Key Financial KPIs Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 block">
                {t.netSalesRevenue}
              </span>
              <div className="mt-2 text-2xl sm:text-3xl font-black font-heading text-neutral-900">
                ₹{report.metrics.confirmedOrderValue.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-neutral-400 mt-1">Confirmed online orders</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-green-200 bg-green-50/20 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-green-800 block">
                {t.collectedCash}
              </span>
              <div className="mt-2 text-2xl sm:text-3xl font-black font-heading text-green-700">
                ₹{report.metrics.collectedCash.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-green-600 mt-1">{collectedPct}% collected in till</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-amber-200 bg-amber-50/20 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800 block">
                {t.outstandingPayments}
              </span>
              <div className="mt-2 text-2xl sm:text-3xl font-black font-heading text-amber-700">
                ₹{report.metrics.outstandingCollections.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-amber-600 mt-1">{outstandingPct}% pending collection</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 block">
                {t.averageOrderValue}
              </span>
              <div className="mt-2 text-2xl sm:text-3xl font-black font-heading text-neutral-900">
                ₹{report.metrics.averageCompletedOrderValue}
              </div>
              <p className="text-[11px] text-neutral-400 mt-1">Per completed order</p>
            </div>
          </div>

          {/* VISUAL CHART 1: Cash Collection Status Bar */}
          <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-heading font-black text-base uppercase tracking-wide text-neutral-900">
                  Payment Collection Distribution
                </h3>
                <p className="text-xs text-neutral-500">
                  Collected cash vs. pending collections for {period.replace(/_/g, ' ')}
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-neutral-700">
                Total: ₹{report.metrics.confirmedOrderValue.toLocaleString('en-IN')}
              </span>
            </div>

            {/* Segmented Visual Progress Bar */}
            <div className="w-full h-5 bg-neutral-100 rounded-full overflow-hidden flex shadow-inner">
              <div
                className="bg-green-600 h-full transition-all duration-500 relative group"
                style={{ width: `${collectedPct}%` }}
                title={`Collected: ₹${report.metrics.collectedCash} (${collectedPct}%)`}
              />
              <div
                className="bg-amber-500 h-full transition-all duration-500 relative group"
                style={{ width: `${outstandingPct}%` }}
                title={`Outstanding: ₹${report.metrics.outstandingCollections} (${outstandingPct}%)`}
              />
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-6 mt-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-green-600"></span>
                <span className="text-neutral-600 font-medium">Collected Cash:</span>
                <strong className="text-green-700 font-mono">
                  ₹{report.metrics.collectedCash.toLocaleString('en-IN')} ({collectedPct}%)
                </strong>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-amber-500"></span>
                <span className="text-neutral-600 font-medium">Outstanding Cash:</span>
                <strong className="text-amber-700 font-mono">
                  ₹{report.metrics.outstandingCollections.toLocaleString('en-IN')} ({outstandingPct}%)
                </strong>
              </div>
            </div>
          </div>

          {/* VISUAL CHART 2: Order Fulfillment Funnel */}
          <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm">
            <h3 className="font-heading font-black text-base uppercase tracking-wide text-neutral-900 mb-1">
              Order Fulfillment Conversion Funnel
            </h3>
            <p className="text-xs text-neutral-500 mb-4">
              Progression from customer submission to completed delivery/pickup
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Received */}
              <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-500 uppercase">Received</span>
                  <ShoppingBag className="w-4 h-4 text-neutral-400" />
                </div>
                <div className="mt-2 text-3xl font-black font-heading text-neutral-900">
                  {report.metrics.ordersReceived}
                </div>
                <div className="mt-2 text-[11px] text-neutral-500">100% incoming traffic</div>
              </div>

              {/* Accepted */}
              <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-800 uppercase">Accepted</span>
                  <CheckCircle className="w-4 h-4 text-blue-600" />
                </div>
                <div className="mt-2 text-3xl font-black font-heading text-blue-900">
                  {report.metrics.ordersAccepted}
                </div>
                <div className="mt-2 text-[11px] font-bold text-blue-700">
                  {acceptanceRate}% acceptance rate
                </div>
              </div>

              {/* Completed */}
              <div className="p-4 rounded-xl bg-green-50/50 border border-green-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-green-800 uppercase">Completed</span>
                  <TrendingUp className="w-4 h-4 text-green-600" />
                </div>
                <div className="mt-2 text-3xl font-black font-heading text-green-900">
                  {report.metrics.ordersCompleted}
                </div>
                <div className="mt-2 text-[11px] font-bold text-green-700">
                  {completionRate}% completion rate
                </div>
              </div>
            </div>

            {/* Rejection / Cancellation summary */}
            <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
              <span>Rejected Orders: <strong className="text-red-600">{report.metrics.ordersRejected}</strong></span>
              <span>Cancelled Orders: <strong className="text-neutral-700">{report.metrics.ordersCancelled}</strong></span>
            </div>
          </div>

          {/* VISUAL CHARTS 3 & 4: Popular Cuts & Package Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Popular Cuts by Kilograms Sold (Visual Bars) */}
            <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm">
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-heading font-black text-lg uppercase tracking-wide text-neutral-900">
                  {t.popularCuts}
                </h3>
                <span className="text-xs text-neutral-400 font-mono">By Kilograms</span>
              </div>
              <p className="text-xs text-neutral-500 mb-4">
                Broiler cuts ordered and fulfilled
              </p>

              <div className="space-y-4">
                {report.popularProducts.map((p, idx) => {
                  const cutPct = Math.round((p.totalQuantityKg / maxCutKg) * 100);

                  return (
                    <div key={p.productId || idx} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-neutral-900">
                          {language === 'ta' ? p.productNameTa : p.productNameEn}
                        </span>
                        <span className="font-mono text-neutral-700">
                          {p.totalQuantityKg} kg • ₹{p.revenue.toLocaleString('en-IN')}
                        </span>
                      </div>
                      {/* Visual Progress Bar */}
                      <div className="w-full bg-neutral-100 rounded-full h-3 overflow-hidden">
                        <div
                          className="bg-raakky-red h-3 rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(5, cutPct)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-neutral-400">
                        <span>{p.ordersCount} orders</span>
                        <span>{cutPct}% of top cut</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Package Breakdown & Fulfillment Split */}
            <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-heading font-black text-lg uppercase tracking-wide text-neutral-900">
                    {t.packageSizeBreakdown}
                  </h3>
                  <span className="text-xs text-neutral-400 font-mono">By Orders</span>
                </div>
                <p className="text-xs text-neutral-500 mb-4">
                  Distribution of 250g, 500g, 1kg and 2kg packages
                </p>

                <div className="space-y-4">
                  {report.packageSales.map((pkg, idx) => {
                    const pkgPct = Math.round((pkg.count / maxPkgCount) * 100);

                    return (
                      <div key={idx} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-neutral-900">
                            {language === 'ta' ? pkg.weightLabelTa : pkg.weightLabelEn}
                          </span>
                          <span className="font-mono text-neutral-700">
                            {pkg.count} orders • ₹{pkg.revenue.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="w-full bg-neutral-100 rounded-full h-3 overflow-hidden">
                          <div
                            className="bg-raakky-orange h-3 rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(5, pkgPct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Fulfilment Split Visualization */}
              <div className="mt-6 pt-5 border-t border-neutral-100">
                <div className="flex items-center justify-between text-xs font-bold text-neutral-900 mb-2">
                  <span>Fulfillment Mode Comparison</span>
                  <span className="font-mono text-neutral-500">
                    Delivery {deliveryPct}% • Pickup {pickupPct}%
                  </span>
                </div>

                {/* Comparative Fulfillment Bar */}
                <div className="w-full h-4 rounded-full overflow-hidden flex bg-neutral-100 mb-4">
                  <div
                    className="bg-blue-600 h-full transition-all duration-500"
                    style={{ width: `${deliveryPct}%` }}
                    title={`Home Delivery: ${deliveryPct}%`}
                  />
                  <div
                    className="bg-purple-600 h-full transition-all duration-500"
                    style={{ width: `${pickupPct}%` }}
                    title={`Store Pickup: ${pickupPct}%`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="p-3 bg-blue-50/50 border border-blue-200 rounded-lg">
                    <span className="text-[10px] font-bold uppercase text-blue-700 block">Home Delivery</span>
                    <span className="text-base font-black font-heading text-blue-900 mt-0.5 block">
                      {report.fulfillmentSplit.deliveryCount} orders
                    </span>
                    <span className="text-[11px] text-blue-700 font-mono">
                      ₹{report.fulfillmentSplit.deliveryValue.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="p-3 bg-purple-50/50 border border-purple-200 rounded-lg">
                    <span className="text-[10px] font-bold uppercase text-purple-700 block">Store Pickup</span>
                    <span className="text-base font-black font-heading text-purple-900 mt-0.5 block">
                      {report.fulfillmentSplit.pickupCount} orders
                    </span>
                    <span className="text-[11px] text-purple-700 font-mono">
                      ₹{report.fulfillmentSplit.pickupValue.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
