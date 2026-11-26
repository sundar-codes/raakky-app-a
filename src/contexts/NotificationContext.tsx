import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { ConfirmationDialogOptions, NotificationPreferences, ToastNotification, ToastType } from '../types';

const PREFS_KEY = 'raakky_ops_notification_prefs_v2';

const DEFAULT_PREFS: NotificationPreferences = {
  enabled: true,
  soundEnabled: true,
  browserNotificationsEnabled: false,
};

interface AddToastOptions {
  duration?: number;
  actionLabelEn?: string;
  actionLabelTa?: string;
  actionPath?: string;
  secondaryLabelEn?: string;
  secondaryLabelTa?: string;
  secondaryPath?: string;
}

interface NotificationContextType {
  toasts: ToastNotification[];
  addToast: (
    type: ToastType,
    titleEn: string,
    titleTa: string,
    messageEn?: string,
    messageTa?: string,
    durationOrOptions?: number | AddToastOptions
  ) => void;
  removeToast: (id: string) => void;
  playNewOrderSound: (force?: boolean) => void;
  prefs: NotificationPreferences;
  updatePrefs: (partial: Partial<NotificationPreferences>) => void;
  requestBrowserNotificationPermission: () => Promise<NotificationPermission | 'unsupported'>;
  sendBrowserOrderAlert: (params: {
    orderId: string;
    orderNumber: string;
    customerName: string;
    total: number;
  }) => void;
  confirmDialog: ConfirmationDialogOptions | null;
  showConfirmDialog: (options: Omit<ConfirmationDialogOptions, 'isOpen'>) => void;
  closeConfirmDialog: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmationDialogOptions | null>(null);
  const [prefs, setPrefs] = useState<NotificationPreferences>(() => {
    try {
      const saved = localStorage.getItem(PREFS_KEY);
      if (saved) {
        return { ...DEFAULT_PREFS, ...JSON.parse(saved) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_PREFS;
  });

  const audioContextRef = useRef<AudioContext | null>(null);

  const updatePrefs = useCallback((partial: Partial<NotificationPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...partial };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (
      type: ToastType,
      titleEn: string,
      titleTa: string,
      messageEn?: string,
      messageTa?: string,
      durationOrOptions: number | AddToastOptions = 4500
    ) => {
      const opts: AddToastOptions =
        typeof durationOrOptions === 'number' ? { duration: durationOrOptions } : durationOrOptions;
      const duration = opts.duration ?? 4500;
      const id = `toast_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const newToast: ToastNotification = {
        id,
        type,
        titleEn,
        titleTa,
        messageEn,
        messageTa,
        duration,
        actionLabelEn: opts.actionLabelEn,
        actionLabelTa: opts.actionLabelTa,
        actionPath: opts.actionPath,
        secondaryLabelEn: opts.secondaryLabelEn,
        secondaryLabelTa: opts.secondaryLabelTa,
        secondaryPath: opts.secondaryPath,
      };
      setToasts((prev) => [...prev.slice(-3), newToast]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const playNewOrderSound = useCallback(
    (force = false) => {
      if (!force && (!prefs.enabled || !prefs.soundEnabled)) return;
      try {
        if (!audioContextRef.current) {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) {
            audioContextRef.current = new AudioCtx();
          }
        }
        const ctx = audioContextRef.current;
        if (!ctx) return;

        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }

        // Crisp double kitchen chime (G5 -> C6)
        const now = ctx.currentTime;
        const playTone = (freq: number, startOffset: number, len: number) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + startOffset);
          gain.gain.setValueAtTime(0.25, now + startOffset);
          gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + len);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + startOffset);
          osc.stop(now + startOffset + len);
        };

        playTone(783.99, 0, 0.2);
        playTone(1046.5, 0.16, 0.35);
      } catch {
        // Audio restrictions handled gracefully
      }
    },
    [prefs.enabled, prefs.soundEnabled]
  );

  const requestBrowserNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    const perm = await Notification.requestPermission();
    updatePrefs({ browserNotificationsEnabled: perm === 'granted' });
    return perm;
  }, [updatePrefs]);

  const sendBrowserOrderAlert = useCallback(
    (params: { orderId: string; orderNumber: string; customerName: string; total: number }) => {
      if (!prefs.enabled || !prefs.browserNotificationsEnabled) return;
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (Notification.permission !== 'granted') return;

      const title = `New Order ${params.orderNumber}`;
      const body = `${params.customerName} · ₹${params.total}`;
      const targetUrl = `/orders/${params.orderId}`;

      try {
        if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
          navigator.serviceWorker.ready
            .then((reg) => {
              reg.showNotification(title, {
                body,
                icon: '/images/icon-192.png',
                badge: '/images/icon-192.png',
                tag: `raakky-order-${params.orderId}`,
                renotify: false,
                data: { url: targetUrl },
              } as NotificationOptions);
            })
            .catch(() => {});
        } else {
          const n = new Notification(title, {
            body,
            icon: '/images/icon-192.png',
            tag: `raakky-order-${params.orderId}`,
          });
          n.onclick = () => {
            window.focus();
            window.dispatchEvent(new CustomEvent('raakky_open_order', { detail: targetUrl }));
            n.close();
          };
        }
      } catch {
        // Fallback silently; in-app alerts remain primary
      }
    },
    [prefs.enabled, prefs.browserNotificationsEnabled]
  );

  const showConfirmDialog = useCallback((options: Omit<ConfirmationDialogOptions, 'isOpen'>) => {
    setConfirmDialog({ ...options, isOpen: true });
  }, []);

  const closeConfirmDialog = useCallback(() => {
    setConfirmDialog(null);
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        toasts,
        addToast,
        removeToast,
        playNewOrderSound,
        prefs,
        updatePrefs,
        requestBrowserNotificationPermission,
        sendBrowserOrderAlert,
        confirmDialog,
        showConfirmDialog,
        closeConfirmDialog,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};
