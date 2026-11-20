import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { ShopSettings, Order } from '../types';
import { api } from '../services/api';
import { useNotification } from './NotificationContext';
import { useAuth } from './AuthContext';

interface ShopContextType {
  settings: ShopSettings | null;
  pendingOrderCount: number;
  isLoading: boolean;
  refreshSettings: () => Promise<void>;
  updateSettings: (newSettings: Partial<ShopSettings>) => Promise<void>;
  togglePause: (isPaused: boolean, reasonEn?: string, reasonTa?: string) => Promise<void>;
  lastPolledAt: Date | null;
  latestOrders: Order[];
  refreshOrders: () => Promise<void>;
}

const ShopContext = createContext<ShopContextType | undefined>(undefined);

export const ShopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [pendingOrderCount, setPendingOrderCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [lastPolledAt, setLastPolledAt] = useState<Date | null>(null);
  const [latestOrders, setLatestOrders] = useState<Order[]>([]);
  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const initialLoadRef = useRef<boolean>(true);

  const { addToast, playNewOrderSound } = useNotification();
  const { isAuthenticated } = useAuth();

  const refreshSettings = useCallback(async () => {
    try {
      const data = await api.getShopSettings();
      setSettings(data);
    } catch (err) {
      console.warn('Failed to fetch shop settings', err);
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const orders = await api.getOrders();
      setLatestOrders(orders);
      const pending = orders.filter((o) => o.status === 'PENDING');
      setPendingOrderCount(pending.length);
      setLastPolledAt(new Date());

      // Check for genuinely new incoming orders
      if (!initialLoadRef.current) {
        let hasNewOrder = false;
        for (const ord of pending) {
          if (!knownOrderIdsRef.current.has(ord.id)) {
            hasNewOrder = true;
            knownOrderIdsRef.current.add(ord.id);
            addToast(
              'info',
              `New Online Order: ${ord.orderNumber}`,
              `புதிய ஆன்லைன் ஆர்டர்: ${ord.orderNumber}`,
              `${ord.customerName} placed an order for ₹${ord.finalTotal} (${ord.orderType === 'DELIVERY' ? 'Home Delivery' : 'Pickup'}).`,
              `${ord.customerName} ₹${ord.finalTotal} மதிப்பிலான ஆர்டர் சமர்ப்பித்துள்ளார்.`
            );
          }
        }
        if (hasNewOrder) {
          playNewOrderSound();
        }
      } else {
        // Initial populate of known order IDs to avoid duplicate alerts on startup
        orders.forEach((o) => knownOrderIdsRef.current.add(o.id));
        initialLoadRef.current = false;
      }
    } catch (err) {
      console.warn('Error polling orders', err);
    }
  }, [isAuthenticated, addToast, playNewOrderSound]);

  const updateSettings = async (newSettings: Partial<ShopSettings>) => {
    const updated = await api.updateShopSettings(newSettings);
    setSettings(updated);
    addToast('success', 'Settings Updated', 'அமைப்புகள் புதுப்பிக்கப்பட்டன', 'Shop configuration successfully saved.', 'கடை அமைப்புகள் வெற்றிகரமாக சேமிக்கப்பட்டன.');
  };

  const togglePause = async (isPaused: boolean, reasonEn?: string, reasonTa?: string) => {
    const updated = await api.toggleShopPause(isPaused, reasonEn, reasonTa);
    setSettings(updated);
    addToast(
      isPaused ? 'warning' : 'success',
      isPaused ? 'Order Acceptance Paused' : 'Order Acceptance Resumed',
      isPaused ? 'ஆர்டர்கள் தற்காலிகமாக நிறுத்தப்பட்டன' : 'ஆர்டர்கள் மீண்டும் தொடங்கப்பட்டன',
      isPaused ? 'Online orders are temporarily stopped.' : 'App B customers can now place orders again.',
      isPaused ? 'வாடிக்கையாளர் ஆர்டர் சமர்ப்பிப்பது தற்காலிகமாக நிறுத்தப்பட்டுள்ளது.' : 'வாடிக்கையாளர்கள் தற்போது ஆர்டர் செய்யலாம்.'
    );
  };

  // Initial load
  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      await Promise.all([refreshSettings(), refreshOrders()]);
      setIsLoading(false);
    };
    init();
  }, [refreshSettings, refreshOrders]);

  // Polling loop every 8 seconds for real-time order synchronization
  useEffect(() => {
    if (!isAuthenticated) return;
    const interval = setInterval(() => {
      refreshOrders();
    }, 8000);
    return () => clearInterval(interval);
  }, [isAuthenticated, refreshOrders]);

  return (
    <ShopContext.Provider
      value={{
        settings,
        pendingOrderCount,
        isLoading,
        refreshSettings,
        updateSettings,
        togglePause,
        lastPolledAt,
        latestOrders,
        refreshOrders,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
};

export const useShop = () => {
  const context = useContext(ShopContext);
  if (!context) {
    throw new Error('useShop must be used within a ShopProvider');
  }
  return context;
};
