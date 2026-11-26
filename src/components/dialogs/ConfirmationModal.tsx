import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, HelpCircle, X } from 'lucide-react';
import { useNotification } from '../../contexts/NotificationContext';
import { useLanguage } from '../../contexts/LanguageContext';

export const ConfirmationModal: React.FC = () => {
  const { confirmDialog, closeConfirmDialog } = useNotification();
  const { language, t } = useLanguage();

  const isOpen = Boolean(confirmDialog && confirmDialog.isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeConfirmDialog();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeConfirmDialog]);

  const title = confirmDialog ? (language === 'ta' ? confirmDialog.titleTa : confirmDialog.titleEn) : '';
  const message = confirmDialog ? (language === 'ta' ? confirmDialog.messageTa : confirmDialog.messageEn) : '';
  const confirmText = confirmDialog
    ? language === 'ta'
      ? confirmDialog.confirmLabelTa || t.confirm
      : confirmDialog.confirmLabelEn || t.confirm
    : t.confirm;
  const cancelText = confirmDialog
    ? language === 'ta'
      ? confirmDialog.cancelLabelTa || t.cancel
      : confirmDialog.cancelLabelEn || t.cancel
    : t.cancel;
  const isDestructive = Boolean(confirmDialog?.isDestructive);

  const handleConfirm = () => {
    if (!confirmDialog) return;
    confirmDialog.onConfirm();
    closeConfirmDialog();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="confirm-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={closeConfirmDialog}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs"
        >
          <motion.div
            key="confirm-dialog"
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-card border border-line-strong rounded-2xl shadow-elevated max-w-md w-full max-h-[90dvh] overflow-y-auto text-ink-primary"
            role="dialog"
            aria-modal="true"
          >
            <div className="p-5 sm:p-6">
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 ${
                    isDestructive
                      ? 'bg-red-500/15 text-raakky-red'
                      : 'bg-emerald-500/15 text-emerald-600'
                  }`}
                >
                  {isDestructive ? <AlertCircle className="w-6 h-6" /> : <HelpCircle className="w-6 h-6" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold font-heading uppercase tracking-wide text-ink-primary">
                      {title}
                    </h3>
                    <button
                      type="button"
                      onClick={closeConfirmDialog}
                      className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-subtle transition"
                      aria-label={t.close}
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <p className="mt-1.5 text-sm text-ink-secondary leading-relaxed">{message}</p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 sm:flex sm:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={closeConfirmDialog}
                  className="min-h-[44px] px-4 py-2 text-sm font-semibold text-ink-primary bg-surface-subtle hover:bg-line rounded-xl transition active:scale-98"
                >
                  {cancelText}
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className={`min-h-[44px] px-5 py-2 text-sm font-bold rounded-xl text-white transition shadow-sm active:scale-98 ${
                    isDestructive
                      ? 'bg-raakky-red hover:bg-raakky-red-dark'
                      : 'bg-raakky-green hover:bg-emerald-700'
                  }`}
                >
                  {confirmText}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
