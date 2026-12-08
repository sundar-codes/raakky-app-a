import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  ConfirmationDialogOptions,
  CustomNotificationAudioMeta,
  NotificationPreferences,
  ToastNotification,
  ToastType,
} from '../types';
import {
  DEFAULT_SOUND_ID,
  deleteCustomNotificationAudio,
  getCustomAudioData,
  isBuiltinSoundId,
  listCustomNotificationAudios,
  playBuiltinTone,
  saveCustomNotificationAudio,
} from '../services/notificationSounds';

const PREFS_KEY = 'raakky_ops_notification_prefs_v2';

const DEFAULT_PREFS: NotificationPreferences = {
  enabled: true,
  soundEnabled: true,
  browserNotificationsEnabled: false,
  soundId: DEFAULT_SOUND_ID,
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
  playNewOrderSound: (force?: boolean, overrideSoundId?: string) => void;
  stopNotificationSound: () => void;
  customSounds: CustomNotificationAudioMeta[];
  isUploadingCustomSound: boolean;
  uploadCustomAudio: (file: File) => Promise<CustomNotificationAudioMeta>;
  removeCustomAudio: (id: string) => Promise<void>;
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
        const parsed = JSON.parse(saved) as Partial<NotificationPreferences>;
        return {
          ...DEFAULT_PREFS,
          ...parsed,
          soundId: parsed.soundId || DEFAULT_SOUND_ID,
        };
      }
    } catch {
      // ignore
    }
    return DEFAULT_PREFS;
  });
  const [customSounds, setCustomSounds] = useState<CustomNotificationAudioMeta[]>([]);
  const [isUploadingCustomSound, setIsUploadingCustomSound] = useState(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const cachedCustomAudioRef = useRef<{ id: string; data: ArrayBuffer; mimeType: string } | null>(null);
  const decodedBufferCacheRef = useRef<Map<string, AudioBuffer>>(new Map());
  const activeBufferSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const activeHtmlAudioRef = useRef<{ audio: HTMLAudioElement; url: string } | null>(null);

  const ensureAudioContext = useCallback((): AudioContext | null => {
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
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx ?? null;
    } catch {
      return null;
    }
  }, []);

  const stopNotificationSound = useCallback(() => {
    if (activeBufferSourceRef.current) {
      try {
        activeBufferSourceRef.current.onended = null;
        activeBufferSourceRef.current.stop();
        activeBufferSourceRef.current.disconnect();
      } catch {
        // ignore if already stopped
      }
      activeBufferSourceRef.current = null;
    }

    if (activeHtmlAudioRef.current) {
      const { audio, url } = activeHtmlAudioRef.current;
      try {
        audio.pause();
        audio.currentTime = 0;
        audio.src = '';
      } catch {
        // ignore
      }
      URL.revokeObjectURL(url);
      activeHtmlAudioRef.current = null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    listCustomNotificationAudios()
      .then((items) => {
        if (!active) return;
        setCustomSounds(items);
        setPrefs((prev) => {
          if (!isBuiltinSoundId(prev.soundId) && !items.some((s) => s.id === prev.soundId)) {
            const next = { ...prev, soundId: DEFAULT_SOUND_ID };
            try {
              localStorage.setItem(PREFS_KEY, JSON.stringify(next));
            } catch {
              // ignore
            }
            return next;
          }
          return prev;
        });
      })
      .catch(() => {
        // ignore storage initialization issues
      });

    return () => {
      active = false;
      stopNotificationSound();
    };
  }, [stopNotificationSound]);

  useEffect(() => {
    let active = true;
    const targetId = prefs.soundId;
    if (!targetId || isBuiltinSoundId(targetId)) {
      cachedCustomAudioRef.current = null;
      return;
    }

    if (cachedCustomAudioRef.current?.id === targetId) {
      return;
    }

    getCustomAudioData(targetId)
      .then((record) => {
        if (!active || !record) return;
        cachedCustomAudioRef.current = {
          id: record.id,
          data: record.data,
          mimeType: record.mimeType,
        };
      })
      .catch(() => {
        // ignore preload error; playNewOrderSound falls back cleanly
      });

    return () => {
      active = false;
    };
  }, [prefs.soundId]);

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

  const playWithHtmlAudio = useCallback(
    async (data: ArrayBuffer, mimeType: string, fallbackCtx: AudioContext | null) => {
      try {
        const blob = new Blob([data], { type: mimeType || 'audio/mpeg' });
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        activeHtmlAudioRef.current = { audio, url };
        audio.onended = () => {
          if (activeHtmlAudioRef.current?.audio === audio) {
            URL.revokeObjectURL(url);
            activeHtmlAudioRef.current = null;
          }
        };
        audio.onerror = () => {
          if (activeHtmlAudioRef.current?.audio === audio) {
            URL.revokeObjectURL(url);
            activeHtmlAudioRef.current = null;
          }
          if (fallbackCtx) {
            playBuiltinTone(fallbackCtx, DEFAULT_SOUND_ID);
          }
        };
        await audio.play();
      } catch {
        if (activeHtmlAudioRef.current) {
          URL.revokeObjectURL(activeHtmlAudioRef.current.url);
          activeHtmlAudioRef.current = null;
        }
        if (fallbackCtx) {
          playBuiltinTone(fallbackCtx, DEFAULT_SOUND_ID);
        }
      }
    },
    []
  );

  const playCustomSoundById = useCallback(
    async (soundId: string, ctx: AudioContext | null) => {
      try {
        const playDecodedBuffer = (audioCtx: AudioContext, buffer: AudioBuffer) => {
          const source = audioCtx.createBufferSource();
          source.buffer = buffer;
          const gain = audioCtx.createGain();
          gain.gain.setValueAtTime(0.9, audioCtx.currentTime);
          source.connect(gain);
          gain.connect(audioCtx.destination);
          source.onended = () => {
            if (activeBufferSourceRef.current === source) {
              activeBufferSourceRef.current = null;
            }
          };
          activeBufferSourceRef.current = source;
          source.start(0);
        };

        const cachedDecoded = decodedBufferCacheRef.current.get(soundId);
        if (cachedDecoded && ctx) {
          playDecodedBuffer(ctx, cachedDecoded);
          return;
        }

        const record =
          cachedCustomAudioRef.current?.id === soundId
            ? cachedCustomAudioRef.current
            : await getCustomAudioData(soundId);

        if (!record) {
          if (ctx) playBuiltinTone(ctx, DEFAULT_SOUND_ID);
          return;
        }

        if (soundId === prefs.soundId) {
          cachedCustomAudioRef.current = {
            id: record.id,
            data: record.data,
            mimeType: record.mimeType,
          };
        }

        if (ctx) {
          try {
            const decoded = await ctx.decodeAudioData(record.data.slice(0));
            decodedBufferCacheRef.current.set(soundId, decoded);
            playDecodedBuffer(ctx, decoded);
            return;
          } catch {
            // Fall through to HTMLAudioElement playback
          }
        }

        await playWithHtmlAudio(record.data, record.mimeType, ctx);
      } catch {
        if (ctx) {
          playBuiltinTone(ctx, DEFAULT_SOUND_ID);
        }
      }
    },
    [playWithHtmlAudio, prefs.soundId]
  );

  const playNewOrderSound = useCallback(
    (force = false, overrideSoundId?: string) => {
      if (!force && (!prefs.enabled || !prefs.soundEnabled)) return;
      try {
        stopNotificationSound();
        const ctx = ensureAudioContext();
        const targetSoundId = overrideSoundId || prefs.soundId || DEFAULT_SOUND_ID;

        if (isBuiltinSoundId(targetSoundId)) {
          if (ctx) {
            playBuiltinTone(ctx, targetSoundId);
          }
          return;
        }

        void playCustomSoundById(targetSoundId, ctx);
      } catch {
        // Audio restrictions handled gracefully
      }
    },
    [ensureAudioContext, playCustomSoundById, prefs.enabled, prefs.soundEnabled, prefs.soundId, stopNotificationSound]
  );

  const uploadCustomAudio = useCallback(
    async (file: File): Promise<CustomNotificationAudioMeta> => {
      setIsUploadingCustomSound(true);
      try {
        const meta = await saveCustomNotificationAudio(file);
        const updatedList = await listCustomNotificationAudios();
        setCustomSounds(updatedList);
        setPrefs((prev) => {
          const next = { ...prev, soundId: meta.id };
          try {
            localStorage.setItem(PREFS_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
        const record = await getCustomAudioData(meta.id);
        if (record) {
          cachedCustomAudioRef.current = {
            id: record.id,
            data: record.data,
            mimeType: record.mimeType,
          };
          const ctx = ensureAudioContext();
          if (ctx) {
            try {
              const decoded = await ctx.decodeAudioData(record.data.slice(0));
              decodedBufferCacheRef.current.set(meta.id, decoded);
            } catch {
              // HTMLAudioElement fallback handles codecs decodeAudioData cannot decode
            }
          }
        }
        return meta;
      } finally {
        setIsUploadingCustomSound(false);
      }
    },
    [ensureAudioContext]
  );

  const removeCustomAudio = useCallback(
    async (id: string): Promise<void> => {
      stopNotificationSound();
      await deleteCustomNotificationAudio(id);
      decodedBufferCacheRef.current.delete(id);
      if (cachedCustomAudioRef.current?.id === id) {
        cachedCustomAudioRef.current = null;
      }
      const updatedList = await listCustomNotificationAudios();
      setCustomSounds(updatedList);
      setPrefs((prev) => {
        if (prev.soundId !== id) return prev;
        const next = { ...prev, soundId: DEFAULT_SOUND_ID };
        try {
          localStorage.setItem(PREFS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [stopNotificationSound]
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
        stopNotificationSound,
        customSounds,
        isUploadingCustomSound,
        uploadCustomAudio,
        removeCustomAudio,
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
