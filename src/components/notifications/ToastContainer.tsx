import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, AlertTriangle, BellRing, X } from 'lucide-react';
import { useNotification } from '../../contexts/NotificationContext';
import { useLanguage } from '../../contexts/LanguageContext';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useNotification();
  const { language } = useLanguage();
  const navigate = useNavigate();

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />,
    error: <AlertCircle className="w-5 h-5 text-raakky-red flex-shrink-0 mt-0.5" />,
    warning: <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />,
    info: <BellRing className="w-5 h-5 text-raakky-red flex-shrink-0 mt-0.5" />,
  };

  return (
    <div
      aria-live="polite"
      className="fixed top-16 lg:top-auto lg:bottom-5 right-3 left-3 sm:left-auto sm:right-5 z-50 flex flex-col gap-2.5 sm:max-w-sm pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto bg-surface-elevated border border-line-strong rounded-2xl p-3.5 shadow-elevated text-ink-primary"
          >
            <div className="flex items-start gap-3">
              {icons[toast.type]}
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold leading-snug text-ink-primary">
                  {language === 'ta' ? toast.titleTa : toast.titleEn}
                </h4>
                {(toast.messageEn || toast.messageTa) && (
                  <p className="text-xs mt-0.5 text-ink-secondary leading-relaxed">
                    {language === 'ta' ? toast.messageTa : toast.messageEn}
                  </p>
                )}

                {(toast.actionPath || toast.secondaryPath) && (
                  <div className="mt-2.5 flex items-center gap-2">
                    {toast.actionPath && (
                      <button
                        type="button"
                        onClick={() => {
                          navigate(toast.actionPath!);
                          removeToast(toast.id);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-raakky-red hover:bg-raakky-red-dark text-white text-xs font-bold transition"
                      >
                        {language === 'ta' ? toast.actionLabelTa : toast.actionLabelEn}
                      </button>
                    )}
                    {toast.secondaryPath && (
                      <button
                        type="button"
                        onClick={() => {
                          navigate(toast.secondaryPath!);
                          removeToast(toast.id);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-surface-subtle hover:bg-line text-ink-primary text-xs font-semibold transition"
                      >
                        {language === 'ta' ? toast.secondaryLabelTa : toast.secondaryLabelEn}
                      </button>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="p-1 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-subtle transition flex-shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
