import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { ToastNotification, ToastType, ConfirmationDialogOptions } from '../types';

interface NotificationContextType {
  toasts: ToastNotification[];
  addToast: (type: ToastType, titleEn: string, titleTa: string, messageEn?: string, messageTa?: string, duration?: number) => void;
  removeToast: (id: string) => void;
  playNewOrderSound: () => void;
  confirmDialog: ConfirmationDialogOptions | null;
  showConfirmDialog: (options: Omit<ConfirmationDialogOptions, 'isOpen'>) => void;
  closeConfirmDialog: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmationDialogOptions | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (type: ToastType, titleEn: string, titleTa: string, messageEn?: string, messageTa?: string, duration = 4000) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const newToast: ToastNotification = { id, type, titleEn, titleTa, messageEn, messageTa, duration };
      setToasts((prev) => [...prev, newToast]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const playNewOrderSound = useCallback(() => {
    try {
      if (!audioContextRef.current) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          audioContextRef.current = new AudioCtx();
        }
      }

      if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume();
      }

      if (audioContextRef.current) {
        const ctx = audioContextRef.current;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        // Pleasant double-chime at 587Hz (D5) -> 880Hz (A5)
        osc.frequency.setValueAtTime(587.33, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);

        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      }
    } catch {
      // Audio playback restrictions handled gracefully
    }
  }, []);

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
