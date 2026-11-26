import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';

export const NotFound: React.FC = () => {
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center text-center p-6">
      <BrandLogo size="lg" className="mb-4" />
      <span className="text-xs font-bold uppercase tracking-widest text-raakky-red font-mono">
        404
      </span>
      <h1 className="text-3xl font-extrabold font-heading uppercase tracking-wide text-ink-primary mt-1">
        Page Not Found
      </h1>
      <p className="text-sm text-ink-secondary max-w-sm mt-2">
        This operations screen does not exist. Return to your active orders.
      </p>
      <Link
        to="/orders"
        className="mt-6 min-h-[44px] inline-flex items-center gap-2 bg-raakky-red hover:bg-raakky-red-dark text-white px-5 py-2.5 rounded-xl text-xs font-bold transition shadow-sm"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Orders</span>
      </Link>
    </div>
  );
};
