import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { Lock, Store, Languages, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../services/api';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, login } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const [password, setPassword] = useState('raakky2026');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await api.login({ username: 'shop_manager', password });
      login(res.token, res.user);
      navigate('/');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid password. Please enter the shop password.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col justify-center items-center p-4 relative selection:bg-raakky-red selection:text-white">
      {/* Background Subtle Ambient Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-raakky-red/10 rounded-full blur-3xl pointer-events-none" />

      {/* Language Switcher Top Right */}
      <div className="absolute top-4 right-4">
        <button
          onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-300 text-xs font-semibold hover:text-white transition"
        >
          <Languages className="w-4 h-4 text-raakky-yellow" />
          <span>{language === 'en' ? 'தமிழ்' : 'English'}</span>
        </button>
      </div>

      <div className="max-w-md w-full bg-neutral-900/90 border border-neutral-800 rounded-2xl p-6 sm:p-8 shadow-2xl relative z-10 backdrop-blur-md">
        {/* Raakky Brand Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="p-3 bg-neutral-800/80 rounded-xl border border-neutral-700/60 shadow-inner mb-3">
            <img src="/logo.svg" alt="Raakky Logo" className="w-12 h-12 drop-shadow-md" />
          </div>
          <h1 className="font-heading font-black text-2xl sm:text-3xl tracking-wider uppercase text-white">
            {t.brandName}
          </h1>
          <p className="text-xs font-semibold uppercase tracking-widest text-raakky-orange mt-0.5">
            {t.appTitle}
          </p>
          <p className="text-xs text-neutral-400 mt-2 max-w-xs font-sans">
            Shop management portal for orders, pricing, and bills.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-lg bg-red-950/60 border border-red-800/80 text-red-200 text-xs flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-raakky-red flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-1.5">
              Shop Access Password / PIN
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password..."
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg pl-9 pr-3 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-raakky-red transition"
              />
            </div>
            <span className="text-[11px] text-neutral-500 mt-1 block">Default shop access password: <strong className="text-neutral-300 font-mono">raakky2026</strong></span>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-60 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition shadow-md active:scale-98"
          >
            {isSubmitting ? (
              <LoadingSpinner size="sm" />
            ) : (
              <>
                <Store className="w-4 h-4" />
                <span>Open Shop Management</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>

      <div className="mt-6 text-[11px] text-neutral-500 font-mono">
        The Raakky Chicken • Coimbatore • Press Colony
      </div>
    </div>
  );
};
