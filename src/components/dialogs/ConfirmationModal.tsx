import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, CheckCircle, HelpCircle, X } from 'lucide-react';
import { useNotification } from '../../contexts/NotificationContext';
import { useLanguage } from '../../contexts/LanguageContext';

export const ConfirmationModal: React.FC = () => {
  const { confirmDialog, closeConfirmDialog } = useNotification();
  const { language, t } = useLanguage();

  if (!confirmDialog || !confirmDialog.isOpen) return null;

  const {
    titleEn,
    titleTa,
    messageEn,
    messageTa,
    confirmLabelEn,
    confirmLabelTa,
    cancelLabelEn,
    cancelLabelTa,
    isDestructive,
    onConfirm,
  } = confirmDialog;

  const title = language === 'ta' ? titleTa : titleEn;
  const message = language === 'ta' ? messageTa : messageEn;
  const confirmText = language === 'ta' ? (confirmLabelTa || t.confirm) : (confirmLabelEn || t.confirm);
  const cancelText = language === 'ta' ? (cancelLabelTa || t.cancel) : (cancelLabelEn || t.cancel);

  const handleConfirm = () => {
    onConfirm();
    closeConfirmDialog();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.15 }}
          className="bg-white rounded-xl shadow-2xl border border-neutral-200 max-w-md w-full overflow-hidden"
          role="dialog"
          aria-modal="true"
        >
          <div className="p-6">
            <div className="flex items-start gap-4">
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${
                  isDestructive ? 'bg-red-100 text-raakky-red' : 'bg-orange-100 text-raakky-orange-dark'
                }`}
              >
                {isDestructive ? (
                  <AlertCircle className="w-6 h-6" />
                ) : (
                  <HelpCircle className="w-6 h-6" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold font-heading uppercase tracking-wide text-neutral-900">
                    {title}
                  </h3>
                  <button
                    onClick={closeConfirmDialog}
                    className="p-1 rounded text-neutral-400 hover:text-neutral-700 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <p className="mt-2 text-sm text-neutral-600 leading-relaxed font-sans">
                  {message}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={closeConfirmDialog}
                className="px-4 py-2 text-sm font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition"
              >
                {cancelText}
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className={`px-5 py-2 text-sm font-semibold rounded-lg text-white transition shadow-sm active:scale-95 ${
                  isDestructive
                    ? 'bg-raakky-red hover:bg-raakky-red-dark'
                    : 'bg-raakky-green hover:bg-green-700'
                }`}
              >
                {confirmText}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
