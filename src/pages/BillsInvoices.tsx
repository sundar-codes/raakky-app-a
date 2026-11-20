import React, { useState, useEffect, useCallback } from 'react';
import {
  Receipt,
  Search,
  Printer,
  Download,
  IndianRupee,
  CheckCircle,
  Clock,
  Phone,
  MapPin,
  Calendar,
  X,
  FileText,
  RefreshCw,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useNotification } from '../contexts/NotificationContext';
import { api } from '../services/api';
import { Invoice } from '../types';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export const BillsInvoices: React.FC = () => {
  const { t, language } = useLanguage();
  const { canRecordPayment } = useAuth();
  const { addToast } = useNotification();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const fetchInvoices = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await api.getInvoices({
        search: searchQuery.trim() || undefined,
      });
      setInvoices(data);
    } catch (err) {
      console.error('Failed to load invoices', err);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = (inv: Invoice) => {
    // Printable PDF view via browser print API with custom filename hint
    addToast(
      'info',
      'Preparing Invoice PDF',
      'PDF தயார் செய்யப்படுகிறது',
      `Printing/Saving invoice ${inv.invoiceNumber} as PDF...`,
      `ரசீது PDF ஆக பதிவிறக்கம் செய்யப்படுகிறது...`
    );
    window.print();
  };

  const handleRecordPayment = async (invoice: Invoice) => {
    try {
      await api.recordPayment(invoice.orderId, {
        amountCollected: invoice.finalTotal,
        paymentMethod: invoice.paymentMethod,
        notes: `Cash collected via Invoice ${invoice.invoiceNumber}`,
      });
      addToast(
        'success',
        'Payment Recorded',
        'பணம் வசூலிக்கப்பட்டது',
        t.paymentRecordedSuccess,
        t.paymentRecordedSuccess
      );
      await fetchInvoices();
      if (selectedInvoice && selectedInvoice.id === invoice.id) {
        setSelectedInvoice({ ...selectedInvoice, paymentStatus: 'PAID' });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to record payment';
      addToast('error', 'Payment Error', 'பணம் பதிவதில் பிழை', msg, msg);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading uppercase tracking-wide text-neutral-900">
              {t.invoicesHeading}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 font-sans mt-0.5">
              {t.invoicesSubheading}
            </p>
          </div>

          <button
            onClick={fetchInvoices}
            className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 transition flex items-center gap-1.5 text-xs font-semibold self-start sm:self-auto"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{t.refresh}</span>
          </button>
        </div>

        {/* Search */}
        <div className="mt-4">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by invoice # (RK-2026-...), order #, customer name or phone..."
              className="w-full bg-neutral-50 border border-neutral-200 rounded-lg pl-9 pr-3 py-2 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-raakky-red/20 focus:border-raakky-red"
            />
          </div>
        </div>
      </div>

      {/* Invoices Table / Cards */}
      {isLoading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <LoadingSpinner size="lg" label="Loading Invoices..." />
        </div>
      ) : invoices.length === 0 ? (
        <div className="bg-white rounded-xl border border-neutral-200 p-12 text-center print:hidden">
          <Receipt className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-neutral-800 uppercase font-heading">
            No Invoices Generated Yet
          </h3>
          <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto font-sans">
            Invoices are automatically created with unique sequential numbering when an incoming App B order is accepted.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden print:hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-neutral-800">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-xs font-bold uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="py-3 px-4">{t.invoiceNumber}</th>
                  <th className="py-3 px-4">{t.orderNumber}</th>
                  <th className="py-3 px-4">{t.billingTo}</th>
                  <th className="py-3 px-4">{t.date}</th>
                  <th className="py-3 px-4">{t.paymentStatus}</th>
                  <th className="py-3 px-4 text-right">{t.amount}</th>
                  <th className="py-3 px-4 text-center">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-neutral-50/70 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-neutral-900">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-neutral-600">
                      {inv.orderNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-neutral-900">{inv.customerName}</div>
                      <div className="text-xs text-neutral-500">{inv.customerPhone}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-600 font-mono">
                      {new Date(inv.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          inv.paymentStatus === 'PAID'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {inv.paymentStatus === 'PAID' ? t.paymentPaid : t.paymentUnpaid}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-heading font-black text-base text-neutral-900">
                      ₹{inv.finalTotal}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => setSelectedInvoice(inv)}
                        className="px-3 py-1.5 bg-neutral-900 hover:bg-black text-white text-xs font-semibold rounded-lg transition shadow-2xs"
                      >
                        {t.view}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invoice Viewer / Printable Dialog */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-sm print:p-0 print:bg-white print:static">
          <div className="bg-white rounded-xl shadow-2xl border border-neutral-200 max-w-2xl w-full max-h-[92vh] overflow-y-auto print:max-w-none print:shadow-none print:border-none print:max-h-none print:overflow-visible text-neutral-900">
            {/* Action Bar (Hidden when printing) */}
            <div className="sticky top-0 bg-neutral-900 text-white p-3 sm:px-6 flex items-center justify-between print:hidden z-10">
              <span className="font-mono font-bold text-sm">
                {selectedInvoice.invoiceNumber}
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-white rounded text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{t.printInvoice}</span>
                </button>
                <button
                  onClick={() => handleDownloadPdf(selectedInvoice)}
                  className="px-3 py-1 bg-raakky-red hover:bg-raakky-red-dark text-white rounded text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.downloadPdf}</span>
                </button>
                <button
                  onClick={() => setSelectedInvoice(null)}
                  className="p-1 text-neutral-400 hover:text-white transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Official Invoice Sheet */}
            <div className="p-6 sm:p-8 space-y-6 font-sans">
              {/* Header with Raakky Chicken Logo & Shop Metadata */}
              <div className="flex items-start justify-between border-b pb-6 border-neutral-200">
                <div className="flex items-center gap-3">
                  <img src="/logo.svg" alt="Raakky Logo" className="w-14 h-14 rounded drop-shadow" />
                  <div>
                    <h2 className="font-heading font-black text-2xl tracking-wide uppercase text-neutral-950">
                      The Raakky Chicken
                    </h2>
                    <p className="text-xs text-neutral-600 font-sans">
                      81, Thiruvalluvar Nagar, Press Colony, Coimbatore 641019
                    </p>
                    <p className="text-xs text-neutral-600 font-sans">
                      Phone: +91 98435 99030 • Broiler Chicken Only
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold uppercase tracking-widest text-raakky-red block">
                    Tax / Cash Memo
                  </span>
                  <div className="font-mono font-black text-lg text-neutral-900 mt-0.5">
                    {selectedInvoice.invoiceNumber}
                  </div>
                  <div className="text-xs text-neutral-500 font-mono mt-0.5">
                    Date: {new Date(selectedInvoice.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Order & Customer Information */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                    Customer Information
                  </span>
                  <div className="font-bold text-sm text-neutral-900">
                    {selectedInvoice.customerName}
                  </div>
                  <div className="text-neutral-600 mt-0.5 font-medium">
                    Phone: {selectedInvoice.customerPhone}
                  </div>
                  {selectedInvoice.deliveryAddress && (
                    <div className="text-neutral-600 mt-1">
                      Address: {selectedInvoice.deliveryAddress}
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <span className="font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                    Order Reference
                  </span>
                  <div className="font-mono font-bold text-sm text-neutral-900">
                    {selectedInvoice.orderNumber}
                  </div>
                  <div className="text-neutral-600 mt-0.5 font-medium">
                    Fulfillment: {selectedInvoice.orderType === 'DELIVERY' ? 'Home Delivery' : 'Store Pickup'}
                  </div>
                  <div className="text-neutral-600 mt-0.5">
                    Payment Mode: {selectedInvoice.paymentMethod}
                  </div>
                  <div className="mt-1">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                        selectedInvoice.paymentStatus === 'PAID'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      Payment Status: {selectedInvoice.paymentStatus === 'PAID' ? 'PAID / COLLECTED' : 'UNPAID / PENDING'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Line Items Table */}
              <table className="w-full text-left text-xs border border-neutral-200 rounded-lg overflow-hidden">
                <thead className="bg-neutral-100 font-bold uppercase tracking-wider text-neutral-600 border-b border-neutral-200">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Item Description</th>
                    <th className="py-2.5 px-3">Package / Cut</th>
                    <th className="py-2.5 px-3 text-right">Price (₹)</th>
                    <th className="py-2.5 px-3 text-center">Qty</th>
                    <th className="py-2.5 px-3 text-right">Total (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {selectedInvoice.itemsSnapshot.map((item, idx) => (
                    <tr key={item.id || idx}>
                      <td className="py-2.5 px-3 font-mono text-neutral-400">{idx + 1}</td>
                      <td className="py-2.5 px-3 font-bold text-neutral-900">
                        {language === 'ta' ? item.productNameTa : item.productNameEn}
                      </td>
                      <td className="py-2.5 px-3 text-neutral-600">
                        {item.weightLabelEn} • {item.cutType.replace(/_/g, ' ')}
                        {item.skinType && ` • ${item.skinType === 'skin_on' ? 'Skin-on' : 'Skinless'}`}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">₹{item.unitPrice}</td>
                      <td className="py-2.5 px-3 text-center font-mono">{item.quantity}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-neutral-900">
                        ₹{item.subtotal}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals Summary */}
              <div className="flex justify-end">
                <div className="w-64 space-y-2 text-xs border-t pt-3 border-neutral-200">
                  <div className="flex justify-between text-neutral-600">
                    <span>Items Subtotal:</span>
                    <span className="font-mono">₹{selectedInvoice.itemTotal}</span>
                  </div>
                  <div className="flex justify-between text-neutral-600">
                    <span>Delivery Charges:</span>
                    <span className="font-mono">₹{selectedInvoice.deliveryFee}</span>
                  </div>
                  {selectedInvoice.discount > 0 && (
                    <div className="flex justify-between text-green-700">
                      <span>Discount:</span>
                      <span className="font-mono">-₹{selectedInvoice.discount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-black font-heading text-neutral-950 border-t pt-2 border-neutral-300">
                    <span>Grand Total:</span>
                    <span>₹{selectedInvoice.finalTotal}</span>
                  </div>
                </div>
              </div>

              {/* Bottom Footer Notice */}
              <div className="border-t pt-4 text-center text-[10px] text-neutral-500 font-sans">
                <p>Thank you for choosing The Raakky Chicken!</p>
                <p>Fresh Broiler Chicken cut live upon order confirmation. Not for resale.</p>
              </div>

              {/* Action: If Unpaid, Allow staff to record collection right here */}
              {selectedInvoice.paymentStatus !== 'PAID' && canRecordPayment && (
                <div className="print:hidden bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-amber-900">
                      Payment is currently unpaid
                    </div>
                    <div className="text-[11px] text-amber-700">
                      If cash has been physically received into shop till, confirm it now.
                    </div>
                  </div>
                  <button
                    onClick={() => handleRecordPayment(selectedInvoice)}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg transition shadow-sm active:scale-95"
                  >
                    {t.markAsPaid}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
