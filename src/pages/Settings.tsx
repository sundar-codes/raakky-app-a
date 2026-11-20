import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Save,
  Clock,
  Shield,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Truck,
  Store,
  MapPin,
  Phone,
  RefreshCw,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useShop } from '../contexts/ShopContext';
import { useNotification } from '../contexts/NotificationContext';
import { api } from '../services/api';
import { ShopSettings } from '../types';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export const Settings: React.FC = () => {
  const { t } = useLanguage();
  const { isOwner } = useAuth();
  const { settings, refreshSettings, updateSettings } = useShop();
  const { addToast, showConfirmDialog } = useNotification();

  const [formData, setFormData] = useState<Partial<ShopSettings>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [retentionRunStatus, setRetentionRunStatus] = useState<any | null>(null);
  const [isRunningRetention, setIsRunningRetention] = useState(false);

  useEffect(() => {
    if (settings) {
      setFormData({ ...settings });
    }
  }, [settings]);

  const handleChange = (field: keyof ShopSettings, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateSettings(formData);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save settings';
      addToast('error', 'Save Failed', 'பிழை', msg, msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRunRetentionCleanup = () => {
    showConfirmDialog({
      titleEn: 'Execute Operational Data Cleanup?',
      titleTa: 'பழைய செயல்பாட்டுத் தரவை நீக்கவா?',
      messageEn:
        'This will purge customer addresses and delivery data older than 90 days. Issued invoices, financial ledgers, and aggregated statistics will be permanently preserved.',
      messageTa:
        '90 நாட்களுக்கு முந்தைய வாடிக்கையாளர் முகவரிகள் நீக்கப்படும். வழங்கப்பட்ட ரசீதுகள் மற்றும் விற்பனை அறிக்கைகள் நிரந்தரமாகப் பாதுகாக்கப்படும்.',
      confirmLabelEn: 'Run Cleanup',
      confirmLabelTa: 'தரவைச் சுத்தப்படுத்து',
      onConfirm: async () => {
        setIsRunningRetention(true);
        try {
          const res = await api.runRetentionCleanup();
          setRetentionRunStatus(res);
          addToast(
            'success',
            'Retention Cleanup Completed',
            'சுத்தப்படுத்துதல் முடிவடைந்தது',
            `Reviewed: ${res.recordsReviewed}, Purged: ${res.recordsDeleted}, Preserved: ${res.recordsSkipped}`,
            `${res.recordsDeleted} பழைய பதிவுகள் நீக்கப்பட்டன. ரசீதுகள் பாதுகாக்கப்பட்டன.`
          );
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to execute retention cleanup';
          addToast('error', 'Cleanup Failed', 'பிழை', msg, msg);
        } finally {
          setIsRunningRetention(false);
        }
      },
    });
  };

  if (!isOwner) {
    return (
      <div className="bg-white rounded-xl border border-neutral-200 p-8 text-center">
        <Shield className="w-10 h-10 text-amber-500 mx-auto mb-2" />
        <h2 className="text-lg font-bold uppercase font-heading text-neutral-900">
          Access Restricted
        </h2>
        <p className="text-xs text-neutral-500 mt-1">
          Only the shop owner can modify shop configuration and retention policies.
        </p>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <LoadingSpinner size="lg" label="Loading Shop Settings..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading uppercase tracking-wide text-neutral-900">
            {t.settingsHeading}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-sans mt-0.5">
            {t.settingsSubheading}
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          className="px-6 py-2.5 bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-60 text-white rounded-lg text-xs font-bold transition shadow-sm flex items-center gap-2 self-start sm:self-auto active:scale-95"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? t.saving : t.save}</span>
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* General Store Information */}
        <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-neutral-100">
            <Store className="w-5 h-5 text-neutral-700" />
            <h3 className="font-heading font-black text-lg uppercase tracking-wide text-neutral-900">
              {t.generalSettings}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                {t.storePhoneLabel}
              </label>
              <input
                type="tel"
                value={formData.storePhone || ''}
                onChange={(e) => handleChange('storePhone', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                Google Maps Location URL
              </label>
              <input
                type="url"
                value={formData.storeMapUrl || ''}
                onChange={(e) => handleChange('storeMapUrl', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                {t.storeAddress} (English)
              </label>
              <input
                type="text"
                value={formData.storeAddressEn || ''}
                onChange={(e) => handleChange('storeAddressEn', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                {t.storeAddress} (தமிழ்)
              </label>
              <input
                type="text"
                value={formData.storeAddressTa || ''}
                onChange={(e) => handleChange('storeAddressTa', e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm font-tamil"
              />
            </div>
          </div>
        </div>

        {/* Delivery & Fulfillment Parameters */}
        <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-neutral-100">
            <Truck className="w-5 h-5 text-neutral-700" />
            <h3 className="font-heading font-black text-lg uppercase tracking-wide text-neutral-900">
              {t.deliverySettings}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                Delivery Fee (₹)
              </label>
              <input
                type="number"
                step="1"
                value={formData.deliveryFee || 0}
                onChange={(e) => handleChange('deliveryFee', Number(e.target.value))}
                className="w-full px-3 py-2 border rounded-lg text-sm font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                Minimum Order Amount (₹)
              </label>
              <input
                type="number"
                step="1"
                value={formData.minOrderAmount || 0}
                onChange={(e) => handleChange('minOrderAmount', Number(e.target.value))}
                className="w-full px-3 py-2 border rounded-lg text-sm font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                Estimated Delivery (Mins)
              </label>
              <input
                type="number"
                step="1"
                value={formData.estimatedDeliveryMins || 45}
                onChange={(e) => handleChange('estimatedDeliveryMins', Number(e.target.value))}
                className="w-full px-3 py-2 border rounded-lg text-sm font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                Estimated Store Pickup (Mins)
              </label>
              <input
                type="number"
                step="1"
                value={formData.estimatedPickupMins || 20}
                onChange={(e) => handleChange('estimatedPickupMins', Number(e.target.value))}
                className="w-full px-3 py-2 border rounded-lg text-sm font-mono font-bold"
              />
            </div>
          </div>
        </div>

        {/* Temporary Data Retention & Scheduled Worker Settings (PART 19) */}
        <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-neutral-100">
            <Clock className="w-5 h-5 text-neutral-700" />
            <h3 className="font-heading font-black text-lg uppercase tracking-wide text-neutral-900">
              {t.retentionSettings}
            </h3>
          </div>

          <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-amber-700" />
              <span>Immutable Financial & Accounting Guarantee</span>
            </div>
            <p className="font-sans leading-relaxed">
              {t.retentionAuditPreserved} The Cloudflare Scheduled Worker purges transient customer address logs without altering issued tax invoices or past financial totals.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                Purge Operational Data After (Days)
              </label>
              <input
                type="number"
                step="1"
                value={formData.retentionDaysOrders || 90}
                onChange={(e) => handleChange('retentionDaysOrders', Number(e.target.value))}
                className="w-full px-3 py-2 border rounded-lg text-sm font-mono font-bold"
              />
              <span className="text-[10px] text-neutral-400 mt-0.5 block">Default: 90 days</span>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                Purge Notifications After (Days)
              </label>
              <input
                type="number"
                step="1"
                value={formData.retentionDaysNotifications || 30}
                onChange={(e) => handleChange('retentionDaysNotifications', Number(e.target.value))}
                className="w-full px-3 py-2 border rounded-lg text-sm font-mono font-bold"
              />
              <span className="text-[10px] text-neutral-400 mt-0.5 block">Default: 30 days</span>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                Purge Session Tokens After (Days)
              </label>
              <input
                type="number"
                step="1"
                value={formData.retentionDaysSessions || 7}
                onChange={(e) => handleChange('retentionDaysSessions', Number(e.target.value))}
                className="w-full px-3 py-2 border rounded-lg text-sm font-mono font-bold"
              />
              <span className="text-[10px] text-neutral-400 mt-0.5 block">Default: 7 days</span>
            </div>
          </div>

          <div className="pt-4 border-t border-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-neutral-500">
              Automatic execution configured via Cloudflare Cron Triggers every Sunday.
            </div>

            <button
              type="button"
              onClick={handleRunRetentionCleanup}
              disabled={isRunningRetention}
              className="px-4 py-2 bg-neutral-900 hover:bg-black text-white text-xs font-bold rounded-lg transition shadow-sm flex items-center gap-1.5 self-start active:scale-95 disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4 text-raakky-orange" />
              <span>{isRunningRetention ? 'Running...' : t.runRetentionNow}</span>
            </button>
          </div>

          {retentionRunStatus && (
            <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg text-xs font-mono">
              <span className="font-bold text-neutral-900">Latest Run Result:</span>
              <div className="mt-1 text-neutral-600">
                Reviewed: {retentionRunStatus.recordsReviewed} • Deleted: {retentionRunStatus.recordsDeleted} • Skipped: {retentionRunStatus.recordsSkipped}
              </div>
              <div className="text-[11px] text-neutral-400 mt-0.5">
                Note: {retentionRunStatus.reasonsSkipped}
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  );
};
