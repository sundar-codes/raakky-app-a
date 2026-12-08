import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  CheckCircle2,
  IndianRupee,
  KeyRound,
  Languages,
  LogOut,
  Monitor,
  Moon,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Save,
  Shield,
  Smartphone,
  Store,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useShop } from '../contexts/ShopContext';
import { useNotification } from '../contexts/NotificationContext';
import { useConnection } from '../contexts/ConnectionContext';
import { ThemePreference, useTheme } from '../contexts/ThemeContext';
import { api } from '../services/api';
import { offlineCache } from '../services/offlineCache';
import { DeviceSession, ShopSettings } from '../types';
import { BrandLogo } from '../components/common/BrandLogo';
import { ConnectionBadge } from '../components/common/ConnectionBadge';
import { InstallAppCard } from '../components/common/InstallAppCard';
import { PriceManagementSection } from '../components/settings/PriceManagementSection';
import { NotificationSoundPicker } from '../components/settings/NotificationSoundPicker';
import { formatRelativeTime } from '../utils/orderUi';

type SettingsSectionKey = 'shop' | 'pricing' | 'account' | 'notifications' | 'app';

export const SettingsPage: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const { user, deviceLabel, setDeviceLabel, logout } = useAuth();
  const { settings, orders, updateSettings, togglePause, refreshOrders } = useShop();
  const {
    prefs,
    updatePrefs,
    playNewOrderSound,
    requestBrowserNotificationPermission,
    addToast,
    showConfirmDialog,
  } = useNotification();
  const { state: connState, isOffline, lastSyncedAt, databaseStatus, attemptReconnect } =
    useConnection();
  const { preference: themePref, setPreference: setThemePref } = useTheme();

  const [activeSection, setActiveSection] = useState<SettingsSectionKey>('shop');

  // Shop form state
  const [shopForm, setShopForm] = useState<Partial<ShopSettings>>({});
  const [savingShop, setSavingShop] = useState(false);

  // Account / Device state
  const [localDeviceLabel, setLocalDeviceLabel] = useState(deviceLabel);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [signOutOthers, setSignOutOthers] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [sessions, setSessions] = useState<DeviceSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  useEffect(() => {
    if (settings) {
      setShopForm({ ...settings });
    }
  }, [settings]);

  useEffect(() => {
    setLocalDeviceLabel(deviceLabel);
  }, [deviceLabel]);

  const fetchSessions = useCallback(async () => {
    if (isOffline) return;
    setLoadingSessions(true);
    try {
      const data = await api.getSessions();
      setSessions(data);
    } catch {
      // ignore offline or unsupported
    } finally {
      setLoadingSessions(false);
    }
  }, [isOffline]);

  useEffect(() => {
    if (activeSection === 'account') {
      fetchSessions();
    }
  }, [activeSection, fetchSessions]);

  const handleSaveShopInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOffline || savingShop) return;
    setSavingShop(true);
    try {
      await updateSettings(shopForm);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to save settings';
      addToast('error', 'Save Failed', 'சேமிப்பு தோல்வி', msg, msg);
    } finally {
      setSavingShop(false);
    }
  };

  const handleToggleShopPause = () => {
    if (!settings || isOffline) return;
    const targetPaused = !settings.orderAcceptancePaused;
    showConfirmDialog({
      titleEn: targetPaused ? 'Pause Customer Orders?' : 'Resume Customer Orders?',
      titleTa: targetPaused ? 'ஆர்டர்களை நிறுத்தவா?' : 'ஆர்டர்களை மீண்டும் தொடங்கவா?',
      messageEn: targetPaused
        ? 'App B customers will temporarily see a pause notice and cannot submit new orders.'
        : 'App B customers will immediately be able to place new orders.',
      messageTa: targetPaused
        ? 'App B வாடிக்கையாளர்கள் தற்காலிகமாக ஆர்டர் செய்ய முடியாது.'
        : 'வாடிக்கையாளர்கள் உடனடியாக ஆர்டர் செய்யலாம்.',
      confirmLabelEn: targetPaused ? t.shopPausePrompt : t.shopResumePrompt,
      confirmLabelTa: targetPaused ? t.shopPausePrompt : t.shopResumePrompt,
      isDestructive: targetPaused,
      onConfirm: () =>
        togglePause(
          targetPaused,
          shopForm.pauseReasonEn || settings.pauseReasonEn,
          shopForm.pauseReasonTa || settings.pauseReasonTa
        ),
    });
  };

  const handleSaveDeviceLabel = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeviceLabel(localDeviceLabel);
    const cleaned = localDeviceLabel.trim();
    if (!isOffline) {
      try {
        await api.updateCurrentDeviceLabel(cleaned || 'Shop Device');
        fetchSessions();
      } catch {
        // Local device label still applies via X-Operator-Label header
      }
    }
    addToast(
      'success',
      'Device Label Updated',
      'சாதனப் பெயர் சேமிக்கப்பட்டது',
      cleaned
        ? `This device is labelled "${cleaned}".`
        : 'Device label cleared.',
      'சாதனப் பெயர் புதுப்பிக்கப்பட்டது.'
    );
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOffline || changingPassword) return;
    if (newPassword.length < 8) {
      addToast(
        'error',
        'Password Too Short',
        'கடவுச்சொல் மிகக் சிறியது',
        'Use at least 8 characters for the shared shop password.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      addToast(
        'error',
        'Mismatch',
        'பொருந்தவில்லை',
        'New password and confirmation do not match.'
      );
      return;
    }

    setChangingPassword(true);
    try {
      await api.changePassword({
        currentPassword,
        newPassword,
        signOutOtherDevices: signOutOthers,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      addToast(
        'success',
        'Password Updated',
        'கடவுச்சொல் மாற்றப்பட்டது',
        signOutOthers
          ? 'Shared password changed and other devices signed out.'
          : 'Shared password changed. Existing active devices remain signed in.'
      );
      fetchSessions();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to change password';
      addToast('error', 'Password Change Failed', 'தோல்வி', msg, msg);
    } finally {
      setChangingPassword(false);
    }
  };

  const handleRevokeSession = (sess: DeviceSession) => {
    if (isOffline) return;
    showConfirmDialog({
      titleEn: `Sign Out "${sess.deviceLabel}"?`,
      titleTa: `"${sess.deviceLabel}" வெளியேற்றவா?`,
      messageEn: 'That device will need to re-enter the shop username and password.',
      messageTa: 'அந்த சாதனம் மீண்டும் உள்நுழைய வேண்டும்.',
      confirmLabelEn: t.logout,
      confirmLabelTa: t.logout,
      isDestructive: true,
      onConfirm: async () => {
        try {
          await api.revokeSession(sess.id);
          if (sess.isCurrent) {
            await logout();
          } else {
            addToast('info', 'Device Signed Out', 'சாதனம் வெளியேற்றப்பட்டது');
            fetchSessions();
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to sign out device';
          addToast('error', 'Error', 'பிழை', msg, msg);
        }
      },
    });
  };

  const handleEnableBrowserAlerts = async () => {
    const perm = await requestBrowserNotificationPermission();
    if (perm === 'granted') {
      addToast('success', 'Browser Alerts Enabled', 'அறிவிப்புகள் இயக்கப்பட்டன');
    } else if (perm === 'denied') {
      addToast(
        'warning',
        'Permission Blocked',
        'அனுமதி மறுக்கப்பட்டது',
        'Allow notifications for this site in your browser address bar settings.'
      );
    } else if (perm === 'unsupported') {
      addToast('info', 'Not Supported', 'ஆதரவு இல்லை', 'Browser notifications are unavailable on this browser.');
    }
  };

  const browserPermission: NotificationPermission | 'unsupported' =
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported';

  const sections: Array<{ key: SettingsSectionKey; label: string; icon: React.ElementType }> = [
    { key: 'shop', label: t.shopInformation, icon: Store },
    { key: 'pricing', label: t.priceManagement, icon: IndianRupee },
    { key: 'account', label: t.accountAndSecurity, icon: Shield },
    { key: 'notifications', label: t.notificationsSection, icon: Bell },
    { key: 'app', label: t.appPreferences, icon: Monitor },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Page Title */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading font-extrabold text-2xl uppercase tracking-wide text-ink-primary">
          {t.settingsHeading}
        </h1>
        <button
          type="button"
          onClick={() => logout()}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-red-300 dark:border-red-800/70 bg-surface-card hover:bg-red-50 dark:hover:bg-red-950/30 text-raakky-red text-xs font-bold inline-flex items-center gap-1.5 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>{t.logout}</span>
        </button>
      </div>

      {/* Section Navigation (Horizontal Pills on Mobile, Left Menu on Desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="lg:col-span-1">
          <div className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
            {sections.map((sec) => {
              const Icon = sec.icon;
              const selected = activeSection === sec.key;
              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => setActiveSection(sec.key)}
                  className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap inline-flex items-center gap-2.5 transition ${
                    selected
                      ? 'bg-raakky-red text-white shadow-sm'
                      : 'bg-surface-card border border-line text-ink-secondary hover:text-ink-primary hover:border-line-strong'
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Section Body */}
        <div className="lg:col-span-3 space-y-4">
          {/* ========================================================= */}
          {/* SECTION 1: SHOP INFORMATION                               */}
          {/* ========================================================= */}
          {activeSection === 'shop' && (
            <motion.div
              key="shop"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
              className="space-y-4"
            >
              {/* Shop Brand Card & Pause Switch */}
              <div className="bg-surface-card border border-line rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-card">
                <div className="flex items-center gap-3.5">
                  <BrandLogo size="lg" />
                  <div>
                    <h2 className="font-heading font-extrabold text-xl uppercase tracking-wide text-ink-primary">
                      {t.fullBrandName}
                    </h2>
                    <p className="text-xs text-ink-secondary">Press Colony, Coimbatore 641019</p>
                    <p className="text-xs font-mono text-ink-muted mt-0.5">
                      {settings?.storePhone || '+919843599030'}
                    </p>
                  </div>
                </div>

                {settings && (
                  <button
                    type="button"
                    disabled={isOffline}
                    onClick={handleToggleShopPause}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition disabled:opacity-45 ${
                      settings.orderAcceptancePaused
                        ? 'bg-raakky-green hover:bg-emerald-700 text-white'
                        : 'bg-amber-500/15 border border-amber-500/40 text-amber-800 dark:text-amber-200 hover:bg-amber-500/25'
                    }`}
                  >
                    {settings.orderAcceptancePaused ? (
                      <>
                        <PlayCircle className="w-4 h-4" />
                        <span>{t.shopResumePrompt}</span>
                      </>
                    ) : (
                      <>
                        <PauseCircle className="w-4 h-4" />
                        <span>{t.shopPausePrompt}</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Shop Configuration Form */}
              <form
                onSubmit={handleSaveShopInfo}
                className="bg-surface-card border border-line rounded-2xl p-4 sm:p-5 space-y-4 shadow-card"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
                  <h3 className="font-heading font-bold text-lg uppercase tracking-wide text-ink-primary">
                    {t.deliverySettings}
                  </h3>
                  <button
                    type="submit"
                    disabled={isOffline || savingShop || !settings}
                    className="min-h-[40px] px-4 py-1.5 rounded-xl bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-45 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <Save className="w-4 h-4" />
                    <span>{savingShop ? t.saving : t.save}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-ink-secondary uppercase mb-1">
                      {t.storePhoneLabel}
                    </label>
                    <input
                      type="tel"
                      disabled={isOffline}
                      value={shopForm.storePhone || ''}
                      onChange={(e) => setShopForm((p) => ({ ...p, storePhone: e.target.value }))}
                      className="w-full min-h-[42px] px-3 py-2 bg-surface-bg border border-line-strong rounded-xl text-sm font-mono text-ink-primary disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink-secondary uppercase mb-1">
                      {t.storeAddress}
                    </label>
                    <input
                      type="text"
                      disabled={isOffline}
                      value={shopForm.storeAddressEn || ''}
                      onChange={(e) => setShopForm((p) => ({ ...p, storeAddressEn: e.target.value }))}
                      className="w-full min-h-[42px] px-3 py-2 bg-surface-bg border border-line-strong rounded-xl text-sm text-ink-primary disabled:opacity-60"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-ink-secondary uppercase mb-1">
                      Delivery Fee (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      disabled={isOffline}
                      value={shopForm.deliveryFee ?? 30}
                      onChange={(e) =>
                        setShopForm((p) => ({ ...p, deliveryFee: Number(e.target.value) }))
                      }
                      className="w-full min-h-[42px] px-3 py-2 bg-surface-bg border border-line-strong rounded-xl text-sm font-mono font-bold text-ink-primary disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink-secondary uppercase mb-1">
                      Min Order (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      disabled={isOffline}
                      value={shopForm.minOrderAmount ?? 120}
                      onChange={(e) =>
                        setShopForm((p) => ({ ...p, minOrderAmount: Number(e.target.value) }))
                      }
                      className="w-full min-h-[42px] px-3 py-2 bg-surface-bg border border-line-strong rounded-xl text-sm font-mono font-bold text-ink-primary disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink-secondary uppercase mb-1">
                      Delivery (Mins)
                    </label>
                    <input
                      type="number"
                      min="5"
                      disabled={isOffline}
                      value={shopForm.estimatedDeliveryMins ?? 35}
                      onChange={(e) =>
                        setShopForm((p) => ({
                          ...p,
                          estimatedDeliveryMins: Number(e.target.value),
                        }))
                      }
                      className="w-full min-h-[42px] px-3 py-2 bg-surface-bg border border-line-strong rounded-xl text-sm font-mono font-bold text-ink-primary disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink-secondary uppercase mb-1">
                      Pickup (Mins)
                    </label>
                    <input
                      type="number"
                      min="5"
                      disabled={isOffline}
                      value={shopForm.estimatedPickupMins ?? 15}
                      onChange={(e) =>
                        setShopForm((p) => ({
                          ...p,
                          estimatedPickupMins: Number(e.target.value),
                        }))
                      }
                      className="w-full min-h-[42px] px-3 py-2 bg-surface-bg border border-line-strong rounded-xl text-sm font-mono font-bold text-ink-primary disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink-secondary uppercase mb-1">
                    {t.pauseReason} (Shown on App B when paused)
                  </label>
                  <input
                    type="text"
                    disabled={isOffline}
                    value={shopForm.pauseReasonEn || ''}
                    onChange={(e) => setShopForm((p) => ({ ...p, pauseReasonEn: e.target.value }))}
                    className="w-full min-h-[42px] px-3 py-2 bg-surface-bg border border-line-strong rounded-xl text-sm text-ink-primary disabled:opacity-60"
                  />
                </div>
              </form>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* SECTION 2: ACCOUNT & SECURITY                             */}
          {/* ========================================================= */}
          {activeSection === 'account' && (
            <motion.div
              key="account"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
              className="space-y-4"
            >
              {/* Shared Account & Device Label */}
              <div className="bg-surface-card border border-line rounded-2xl p-4 sm:p-5 space-y-4 shadow-card">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
                  <div>
                    <h3 className="font-heading font-bold text-lg uppercase tracking-wide text-ink-primary">
                      {t.sharedAccountUsername}
                    </h3>
                    <p className="text-xs text-ink-muted">
                      All shop devices sign in using the same shared account credentials.
                    </p>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl bg-surface-subtle border border-line font-mono text-sm font-bold text-ink-primary">
                    {user?.username || 'raakky'}
                  </span>
                </div>

                <form onSubmit={handleSaveDeviceLabel} className="space-y-2.5">
                  <label className="block text-xs font-bold uppercase text-ink-secondary">
                    {t.deviceLabelTitle}
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Smartphone className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        maxLength={40}
                        value={localDeviceLabel}
                        onChange={(e) => setLocalDeviceLabel(e.target.value)}
                        placeholder="e.g., Front Counter, Phone 2, Packing Table"
                        className="w-full min-h-[44px] bg-surface-bg border border-line-strong rounded-xl pl-9 pr-3 py-2 text-sm text-ink-primary"
                      />
                    </div>
                    <button
                      type="submit"
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-surface-subtle hover:bg-line border border-line-strong text-ink-primary text-xs font-bold transition"
                    >
                      Save Label
                    </button>
                  </div>
                  <p className="text-xs text-ink-muted">{t.deviceLabelHelp}</p>
                </form>
              </div>

              {/* Secure Password Change */}
              <form
                onSubmit={handlePasswordChange}
                className="bg-surface-card border border-line rounded-2xl p-4 sm:p-5 space-y-4 shadow-card"
              >
                <div className="flex items-center gap-2 pb-3 border-b border-line">
                  <KeyRound className="w-4 h-4 text-raakky-red" />
                  <h3 className="font-heading font-bold text-lg uppercase tracking-wide text-ink-primary">
                    {t.changePassword}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase text-ink-secondary mb-1">
                      Current Password
                    </label>
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      disabled={isOffline}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 bg-surface-bg border border-line-strong rounded-xl text-sm text-ink-primary disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-ink-secondary mb-1">
                      New Password (8+ chars)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      disabled={isOffline}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 bg-surface-bg border border-line-strong rounded-xl text-sm text-ink-primary disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-ink-secondary mb-1">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      disabled={isOffline}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 bg-surface-bg border border-line-strong rounded-xl text-sm text-ink-primary disabled:opacity-60"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-ink-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={signOutOthers}
                    onChange={(e) => setSignOutOthers(e.target.checked)}
                    className="w-4 h-4 rounded accent-raakky-red"
                  />
                  <span>Sign out other devices after changing password</span>
                </label>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isOffline || changingPassword}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-45 text-white text-xs font-bold transition"
                  >
                    {changingPassword ? t.saving : t.changePassword}
                  </button>
                </div>
              </form>

              {/* Active Simultaneous Device Sessions */}
              <div className="bg-surface-card border border-line rounded-2xl p-4 sm:p-5 space-y-3 shadow-card">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
                  <div>
                    <h3 className="font-heading font-bold text-lg uppercase tracking-wide text-ink-primary">
                      {t.activeDevices} ({sessions.length || 1})
                    </h3>
                    <p className="text-xs text-ink-muted">
                      Simultaneous shop devices currently signed in to this shared account.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isOffline || loadingSessions}
                    onClick={fetchSessions}
                    className="p-2 rounded-xl bg-surface-subtle hover:bg-line text-ink-primary transition disabled:opacity-50"
                    aria-label="Refresh sessions"
                  >
                    <RefreshCw className={`w-4 h-4 ${loadingSessions ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {sessions.length === 0 ? (
                  <div className="p-3 rounded-xl bg-surface-subtle text-xs text-ink-secondary flex items-center justify-between">
                    <span>
                      <strong>{localDeviceLabel || 'This Device'}</strong> (Active session)
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold text-[11px]">
                      Current
                    </span>
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {sessions.map((sess) => (
                      <div
                        key={sess.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Smartphone className="w-4 h-4 text-ink-muted flex-shrink-0" />
                            <span className="font-bold text-sm text-ink-primary truncate">
                              {sess.deviceLabel}
                            </span>
                            {sess.isCurrent && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                                This Device
                              </span>
                            )}
                          </div>
                          <p className="text-ink-muted mt-0.5 pl-6 font-mono text-[11px]">
                            Last active: {formatRelativeTime(sess.lastSeenAt)}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={isOffline}
                          onClick={() => handleRevokeSession(sess)}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-line-strong hover:border-red-400 text-ink-secondary hover:text-raakky-red disabled:opacity-45 font-semibold inline-flex items-center gap-1.5 transition flex-shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* SECTION 2.5: PRICE MANAGEMENT                             */}
          {/* ========================================================= */}
          {activeSection === 'pricing' && (
            <motion.div
              key="pricing"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
            >
              <PriceManagementSection />
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* SECTION 3: NOTIFICATIONS                                  */}
          {/* ========================================================= */}
          {activeSection === 'notifications' && (
            <motion.div
              key="notifications"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
              className="bg-surface-card border border-line rounded-2xl p-4 sm:p-5 space-y-4 shadow-card"
            >
              <h3 className="font-heading font-bold text-lg uppercase tracking-wide text-ink-primary pb-3 border-b border-line">
                {t.notificationsSection}
              </h3>

              {/* In-app New Order Alerts */}
              <div className="flex items-center justify-between gap-3 py-2">
                <div>
                  <p className="text-sm font-bold text-ink-primary">New Order Alerts</p>
                  <p className="text-xs text-ink-muted">
                    Highlight incoming App B orders automatically during active polling.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs.enabled}
                  onClick={() => updatePrefs({ enabled: !prefs.enabled })}
                  className={`w-12 h-7 rounded-full transition p-1 flex items-center ${
                    prefs.enabled ? 'bg-raakky-green justify-end' : 'bg-line-strong justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                </button>
              </div>

              {/* Sound Chime Toggle + Test */}
              <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-t border-line">
                <div className="flex items-center gap-2.5">
                  {prefs.soundEnabled ? (
                    <Volume2 className="w-5 h-5 text-raakky-red" />
                  ) : (
                    <VolumeX className="w-5 h-5 text-ink-muted" />
                  )}
                  <div>
                    <p className="text-sm font-bold text-ink-primary">{t.soundAlerts}</p>
                    <p className="text-xs text-ink-muted">Play audio chime when a new order arrives.</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => playNewOrderSound(true)}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-line text-ink-primary text-xs font-bold transition"
                  >
                    Test Sound
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.soundEnabled}
                    onClick={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
                    className={`w-12 h-7 rounded-full transition p-1 flex items-center ${
                      prefs.soundEnabled ? 'bg-raakky-green justify-end' : 'bg-line-strong justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                  </button>
                </div>
              </div>

              {/* Notification Audio Presets & Custom Browser Upload */}
              <NotificationSoundPicker />

              {/* Browser Push Notifications */}
              <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-t border-line">
                <div>
                  <p className="text-sm font-bold text-ink-primary">{t.browserAlerts}</p>
                  <p className="text-xs text-ink-muted">
                    Permission status:{' '}
                    <strong className="uppercase font-mono text-ink-primary">{browserPermission}</strong>
                  </p>
                </div>

                {browserPermission === 'granted' ? (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.browserNotificationsEnabled}
                    onClick={() =>
                      updatePrefs({
                        browserNotificationsEnabled: !prefs.browserNotificationsEnabled,
                      })
                    }
                    className={`w-12 h-7 rounded-full transition p-1 flex items-center ${
                      prefs.browserNotificationsEnabled
                        ? 'bg-raakky-green justify-end'
                        : 'bg-line-strong justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={browserPermission === 'unsupported'}
                    onClick={handleEnableBrowserAlerts}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-45 text-white text-xs font-bold transition"
                  >
                    Enable Alerts
                  </button>
                )}
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* SECTION 4: APPLICATION & CONNECTION STATUS                */}
          {/* ========================================================= */}
          {activeSection === 'app' && (
            <motion.div
              key="app"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
              className="space-y-4"
            >
              {/* Theme & Language Preferences */}
              <div className="bg-surface-card border border-line rounded-2xl p-4 sm:p-5 space-y-5 shadow-card">
                <h3 className="font-heading font-bold text-lg uppercase tracking-wide text-ink-primary pb-3 border-b border-line">
                  {t.appPreferences}
                </h3>

                {/* Theme Switcher */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase text-ink-secondary">
                    {t.themePreference}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { key: 'light', label: 'Light', icon: Sun },
                        { key: 'dark', label: 'Dark', icon: Moon },
                        { key: 'system', label: 'System', icon: Monitor },
                      ] as Array<{ key: ThemePreference; label: string; icon: React.ElementType }>
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const selected = themePref === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setThemePref(opt.key)}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                            selected
                              ? 'border-raakky-red bg-raakky-red-soft text-raakky-red'
                              : 'border-line bg-surface-bg text-ink-secondary hover:text-ink-primary'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Language Switcher */}
                <div className="space-y-2 pt-2 border-t border-line">
                  <label className="block text-xs font-bold uppercase text-ink-secondary">
                    {t.language}
                  </label>
                  <div className="grid grid-cols-2 gap-2 max-w-xs">
                    {(['en', 'ta'] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setLanguage(lang)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                          language === lang
                            ? 'border-raakky-red bg-raakky-red-soft text-raakky-red'
                            : 'border-line bg-surface-bg text-ink-secondary hover:text-ink-primary'
                        }`}
                      >
                        <Languages className="w-4 h-4" />
                        <span>{lang === 'en' ? 'English' : 'தமிழ்'}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Live Connection & Sync Diagnostics */}
              <div className="bg-surface-card border border-line rounded-2xl p-4 sm:p-5 space-y-4 shadow-card">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
                  <h3 className="font-heading font-bold text-lg uppercase tracking-wide text-ink-primary">
                    {t.connectionStatus}
                  </h3>
                  <ConnectionBadge variant="surface" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                    <span className="text-ink-muted block">State</span>
                    <span className="font-bold text-sm text-ink-primary capitalize flex items-center gap-1.5 mt-0.5">
                      {connState === 'online' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : connState === 'offline' ? (
                        <WifiOff className="w-4 h-4 text-raakky-red" />
                      ) : (
                        <Wifi className="w-4 h-4 text-amber-500 animate-pulse" />
                      )}
                      {connState}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                    <span className="text-ink-muted block">{t.lastSynced}</span>
                    <span className="font-mono font-bold text-sm text-ink-primary block mt-0.5">
                      {lastSyncedAt ? new Date(lastSyncedAt).toLocaleString('en-IN') : 'Not synced yet'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                    <span className="text-ink-muted block">Cached Orders Available Offline</span>
                    <span className="font-mono font-bold text-sm text-ink-primary block mt-0.5">
                      {offlineCache.getOrders().length || orders.length} orders
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                    <span className="text-ink-muted block">Application Version</span>
                    <span className="font-mono font-bold text-sm text-ink-primary block mt-0.5">
                      Raakky Ops v2.0 {databaseStatus ? `· ${databaseStatus}` : ''}
                    </span>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await attemptReconnect();
                      if (ok) await refreshOrders(false);
                    }}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-surface-subtle hover:bg-line border border-line-strong text-ink-primary text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Sync Now</span>
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <InstallAppCard />
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};
