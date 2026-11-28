import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowRight, Eye, EyeOff, Languages, Lock, Smartphone, User, WifiOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useConnection } from '../contexts/ConnectionContext';
import { api } from '../services/api';
import { BrandLogo } from '../components/common/BrandLogo';
import { ConnectionBadge } from '../components/common/ConnectionBadge';
import { InstallAppCard } from '../components/common/InstallAppCard';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, deviceId, deviceLabel: savedDeviceLabel, login } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { isOffline } = useConnection();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [deviceLabel, setDeviceLabel] = useState(savedDeviceLabel || '');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/orders" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setError('Please enter the shop username and password.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const res = await api.login({
        username: cleanUser,
        password,
        deviceId,
        deviceLabel: deviceLabel.trim() || undefined,
      });

      login(res.token, res.user, {
        sessionId: res.sessionId,
        deviceLabel: res.deviceLabel ?? deviceLabel.trim(),
      });
      navigate('/orders', { replace: true });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unable to sign in. Check credentials and connection.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-bg flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <div className="max-w-md w-full mx-auto flex items-center justify-between">
        <ConnectionBadge compact variant="surface" />

        <button
          type="button"
          onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-card border border-line text-xs font-semibold text-ink-primary hover:border-line-strong transition shadow-2xs"
        >
          <Languages className="w-4 h-4 text-raakky-red" />
          <span>{language === 'en' ? 'தமிழ்' : 'English'}</span>
        </button>
      </div>

      {/* Main Centered Auth Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="max-w-md w-full mx-auto my-6 bg-surface-card border border-line rounded-3xl p-6 sm:p-8 shadow-elevated"
      >
        <div className="flex flex-col items-center text-center mb-6">
          <BrandLogo size="xl" className="shadow-md mb-3.5" />
          <h1 className="font-heading font-extrabold text-3xl uppercase tracking-wide text-ink-primary">
            {t.brandName}
          </h1>
          <p className="text-xs font-semibold uppercase tracking-widest text-raakky-red mt-0.5">
            {t.appTitle}
          </p>
        </div>

        {isOffline && (
          <div className="mb-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2">
            <WifiOff className="w-4 h-4 flex-shrink-0" />
            <span>Internet connection is required to sign in on this device.</span>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800/70 text-red-900 dark:text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-raakky-red flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
              {t.sharedAccountUsername}
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter shop username"
                className="w-full min-h-[46px] bg-surface-bg border border-line-strong rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-raakky-red/25 focus:border-raakky-red transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter shop password"
                className="w-full min-h-[46px] bg-surface-bg border border-line-strong rounded-xl pl-10 pr-11 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-raakky-red/25 focus:border-raakky-red transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-ink-muted hover:text-ink-primary"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-ink-secondary mb-1.5">
              {t.deviceLabelTitle} <span className="font-normal text-ink-muted">(Optional)</span>
            </label>
            <div className="relative">
              <Smartphone className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                maxLength={40}
                value={deviceLabel}
                onChange={(e) => setDeviceLabel(e.target.value)}
                placeholder="e.g., Counter Tablet / Phone 1"
                className="w-full min-h-[46px] bg-surface-bg border border-line-strong rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-raakky-red/25 focus:border-raakky-red transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || isOffline}
            className="w-full min-h-[48px] mt-2 bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-50 text-white font-bold text-sm py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition shadow-sm active:scale-98"
          >
            <span>{isSubmitting ? 'Signing In...' : 'Sign In to Orders'}</span>
            {!isSubmitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
      </motion.div>

      <InstallAppCard compact />

      <div className="text-center text-xs text-ink-muted">
        The Raakky Chicken · Press Colony, Coimbatore
      </div>
    </div>
  );
};
