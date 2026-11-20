import React from 'react';
import { Link } from 'react-router-dom';
import { Store, ArrowLeft } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export const NotFound: React.FC = () => {
  const { t } = useLanguage();

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center p-6">
      <div className="w-16 h-16 rounded-2xl bg-neutral-900 text-raakky-orange flex items-center justify-center mb-4 shadow-lg">
        <Store className="w-8 h-8" />
      </div>

      <span className="text-xs font-bold uppercase tracking-widest text-raakky-red font-mono">
        Error 404
      </span>

      <h1 className="text-3xl font-black font-heading uppercase tracking-wide text-neutral-900 mt-1">
        {t.pageNotFoundTitle}
      </h1>

      <p className="text-sm text-neutral-600 max-w-sm mt-2 font-sans">
        {t.pageNotFoundDesc}
      </p>

      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 bg-neutral-900 hover:bg-black text-white px-5 py-2.5 rounded-lg text-xs font-bold transition shadow-sm active:scale-95"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.backToDashboard}</span>
      </Link>
    </div>
  );
};
