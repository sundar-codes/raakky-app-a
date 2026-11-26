import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

interface RejectOrderModalProps {
  orderNumber: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirmReject: (reason: string) => Promise<void>;
}

const QUICK_REASONS = [
  'Requested cut unavailable today',
  'Outside delivery service area',
  'Insufficient fresh stock right now',
  'Shop closed for orders right now',
];

export const RejectOrderModal: React.FC<RejectOrderModalProps> = ({
  orderNumber,
  isSubmitting,
  onClose,
  onConfirmReject,
}) => {
  const { t } = useLanguage();
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!orderNumber) {
      setReason('');
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [orderNumber, isSubmitting, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || isSubmitting) return;
    await onConfirmReject(reason.trim());
    setReason('');
  };

  return (
    <AnimatePresence>
      {orderNumber && (
        <motion.div
          key="reject-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={() => {
            if (!isSubmitting) onClose();
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs"
        >
          <motion.div
            key="reject-dialog"
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-card border border-line-strong rounded-2xl shadow-elevated max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 text-ink-primary"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-red-500/15 text-raakky-red flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-xl uppercase tracking-wide text-ink-primary">
                    {t.rejectionReasonPrompt}
                  </h3>
                  <p className="text-xs font-mono text-ink-muted">{orderNumber}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-subtle transition disabled:opacity-45"
                aria-label={t.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-ink-secondary mb-3 leading-relaxed">
              {t.rejectionReasonRequired}
            </p>

            {/* 1-tap preset chips for fast phone operation */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {QUICK_REASONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setReason(preset)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition text-left active:scale-98 ${
                    reason === preset
                      ? 'border-raakky-red bg-raakky-red-soft text-raakky-red font-semibold'
                      : 'border-line bg-surface-subtle text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <textarea
                required
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t.rejectionReasonPlaceholder}
                className="w-full p-3 bg-surface-bg border border-line-strong rounded-xl text-sm text-ink-primary placeholder:text-ink-muted focus:ring-2 focus:ring-raakky-red/25 focus:border-raakky-red focus:outline-none"
              />

              <div className="grid grid-cols-2 sm:flex sm:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="min-h-[44px] px-4 py-2 text-sm font-semibold text-ink-primary bg-surface-subtle hover:bg-line rounded-xl transition active:scale-98"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={!reason.trim() || isSubmitting}
                  className="min-h-[44px] px-5 py-2 text-sm font-bold bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-50 text-white rounded-xl shadow-sm transition active:scale-98"
                >
                  {isSubmitting ? t.processing : t.rejectOrder}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
