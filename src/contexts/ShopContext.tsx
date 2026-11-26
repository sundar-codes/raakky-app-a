import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Order, ShopSettings } from '../types';
import { api, ApiClientError } from '../services/api';
import { offlineCache } from '../services/offlineCache';
import { useNotification } from './NotificationContext';
import { useAuth } from './AuthContext';
import { useConnection } from './ConnectionContext';

export interface IncomingAlert {
  orderId: string;
  orderNumber: string;
  customerName: string;
  finalTotal: number;
  orderType: 'DELIVERY' | 'PICKUP';
  receivedAt: string;
}

interface ShopContextType {
  settings: ShopSettings | null;
  orders: Order[];
  activeOrders: Order[];
  historyOrders: Order[];
  pendingOrderCount: number;
  isInitialLoading: boolean;
  isRefreshing: boolean;
  isUsingCachedData: boolean;
  syncError: string | null;
  latestIncomingAlert: IncomingAlert | null;
  dismissIncomingAlert: () => void;
  refreshOrders: (silent?: boolean) => Promise<void>;
  refreshSettings: () => Promise<void>;
  updateSettings: (newSettings: Partial<ShopSettings>) => Promise<ShopSettings>;
  togglePause: (isPaused: boolean, reasonEn?: string, reasonTa?: string) => Promise<void>;
  applyOrderUpdate: (updatedOrder: Order) => void;
}

const ShopContext = createContext<ShopContextType | undefined>(undefined);

export const ShopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<ShopSettings | null>(() => offlineCache.getSettings());
  const [orders, setOrders] = useState<Order[]>(() => offlineCache.getOrders());
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isUsingCachedData, setIsUsingCachedData] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [latestIncomingAlert, setLatestIncomingAlert] = useState<IncomingAlert | null>(null);

  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef<boolean>(false);
  const inFlightOrdersRef = useRef<boolean>(false);
  const ordersLengthRef = useRef<number>(orders.length);

  const { isAuthenticated } = useAuth();
  const { isOffline, markSyncedNow } = useConnection();
  const { prefs, addToast, playNewOrderSound, sendBrowserOrderAlert } = useNotification();

  const prefsRef = useRef(prefs);
  const markSyncedNowRef = useRef(markSyncedNow);
  const playSoundRef = useRef(playNewOrderSound);
  const addToastRef = useRef(addToast);
  const browserAlertRef = useRef(sendBrowserOrderAlert);

  useEffect(() => {
    ordersLengthRef.current = orders.length;
  }, [orders.length]);

  useEffect(() => {
    prefsRef.current = prefs;
    markSyncedNowRef.current = markSyncedNow;
    playSoundRef.current = playNewOrderSound;
    addToastRef.current = addToast;
    browserAlertRef.current = sendBrowserOrderAlert;
  }, [prefs, markSyncedNow, playNewOrderSound, addToast, sendBrowserOrderAlert]);

  const dismissIncomingAlert = useCallback(() => {
    setLatestIncomingAlert(null);
  }, []);

  const applyOrderUpdate = useCallback((updatedOrder: Order) => {
    setOrders((prev) => {
      const idx = prev.findIndex((o) => o.id === updatedOrder.id);
      const next =
        idx >= 0
          ? prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
          : [updatedOrder, ...prev];
      offlineCache.setOrders(next);
      return next;
    });
    setLatestIncomingAlert((cur) =>
      cur && cur.orderId === updatedOrder.id && updatedOrder.status !== 'PENDING' ? null : cur
    );
  }, []);

  const refreshSettings = useCallback(async () => {
    if (!isAuthenticated) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    try {
      const data = await api.getShopSettings();
      setSettings(data);
      offlineCache.setSettings(data);
    } catch {
      const cached = offlineCache.getSettings();
      if (cached) setSettings((prev) => prev || cached);
    }
  }, [isAuthenticated]);

  const refreshOrders = useCallback(
    async (silent = false) => {
      if (!isAuthenticated) return;
      if (inFlightOrdersRef.current) return;

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setOrders(offlineCache.getOrders());
        setIsUsingCachedData(true);
        return;
      }

      inFlightOrdersRef.current = true;
      if (!silent && ordersLengthRef.current === 0) setIsInitialLoading(true);
      else if (!silent) setIsRefreshing(true);

      try {
        const fetched = await api.getOrders();
        const sorted = [...fetched].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

        setOrders(sorted);
        offlineCache.setOrders(sorted);
        markSyncedNowRef.current();
        setIsUsingCachedData(false);
        setSyncError(null);

        // Clear stale incoming alert if handled by another device
        setLatestIncomingAlert((cur) => {
          if (!cur) return null;
          const matched = sorted.find((o) => o.id === cur.orderId);
          return matched && matched.status === 'PENDING' ? cur : null;
        });

        const pending = sorted.filter((o) => o.status === 'PENDING');

        if (!initializedRef.current) {
          sorted.forEach((o) => knownOrderIdsRef.current.add(o.id));
          initializedRef.current = true;
        } else {
          // Detect only genuinely new incoming orders that have not already triggered alerts
          const brandNewPending: Order[] = [];
          for (const ord of pending) {
            if (!knownOrderIdsRef.current.has(ord.id)) {
              knownOrderIdsRef.current.add(ord.id);
              brandNewPending.push(ord);
            }
          }
          // Register any other statuses seen from sync too so no stale alert fires later
          sorted.forEach((o) => knownOrderIdsRef.current.add(o.id));

          if (brandNewPending.length > 0 && prefsRef.current.enabled) {
            const newest = brandNewPending[0];
            setLatestIncomingAlert({
              orderId: newest.id,
              orderNumber: newest.orderNumber,
              customerName: newest.customerName,
              finalTotal: newest.finalTotal,
              orderType: newest.orderType,
              receivedAt: newest.createdAt,
            });
            playSoundRef.current();

            for (const ord of brandNewPending.slice(0, 2)) {
              addToastRef.current(
                'info',
                `New Order ${ord.orderNumber}`,
                `புதிய ஆர்டர் ${ord.orderNumber}`,
                `${ord.customerName} · ₹${ord.finalTotal} (${ord.orderType === 'DELIVERY' ? 'Delivery' : 'Pickup'})`,
                `${ord.customerName} · ₹${ord.finalTotal}`,
                {
                  duration: 8000,
                  actionLabelEn: 'View Order',
                  actionLabelTa: 'விவரம் பார்',
                  actionPath: `/orders/${ord.id}`,
                  secondaryLabelEn: 'See All',
                  secondaryLabelTa: 'அனைத்தையும் பார்',
                  secondaryPath: '/orders',
                }
              );
              browserAlertRef.current({
                orderId: ord.id,
                orderNumber: ord.orderNumber,
                customerName: ord.customerName,
                total: ord.finalTotal,
              });
            }
          }
        }
      } catch (err) {
        if (err instanceof ApiClientError && err.isNetworkError) {
          setOrders(offlineCache.getOrders());
          setIsUsingCachedData(true);
          setSyncError(null);
        } else if (err instanceof ApiClientError && !err.isUnauthorized) {
          setSyncError(err.message);
        }
      } finally {
        inFlightOrdersRef.current = false;
        setIsInitialLoading(false);
        setIsRefreshing(false);
      }
    },
    [isAuthenticated]
  );

  // Reset synchronization state on logout
  useEffect(() => {
    if (!isAuthenticated) {
      knownOrderIdsRef.current.clear();
      initializedRef.current = false;
      setOrders([]);
      setSettings(null);
      setLatestIncomingAlert(null);
      setIsUsingCachedData(false);
      setSyncError(null);
      return;
    }

    // Load cached immediately for instant first paint, then sync live from server
    const cachedOrders = offlineCache.getOrders();
    const cachedSettings = offlineCache.getSettings();
    if (cachedOrders.length > 0) setOrders(cachedOrders);
    if (cachedSettings) setSettings(cachedSettings);

    refreshSettings();
    refreshOrders(false);
  }, [isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-sync automatically when internet connection is restored or tab returns to foreground
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleReconnect = () => {
      refreshSettings();
      refreshOrders(true);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        refreshOrders(true);
      }
    };

    window.addEventListener('raakky_reconnected', handleReconnect);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('raakky_reconnected', handleReconnect);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isAuthenticated, refreshSettings, refreshOrders]);

  // Single deduplicated 8s polling loop active ONLY when online & visible
  useEffect(() => {
    if (!isAuthenticated || isOffline) return;
    const interval = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        refreshOrders(true);
      }
    }, 8000);
    return () => clearInterval(interval);
  }, [isAuthenticated, isOffline, refreshOrders]);

  const updateSettings = async (newSettings: Partial<ShopSettings>): Promise<ShopSettings> => {
    const updated = await api.updateShopSettings(newSettings);
    setSettings(updated);
    offlineCache.setSettings(updated);
    markSyncedNow();
    addToast(
      'success',
      'Shop Settings Saved',
      'அமைப்புகள் சேமிக்கப்பட்டன',
      'Shop configuration updated across all devices.',
      'கடை அமைப்புகள் புதுப்பிக்கப்பட்டன.'
    );
    return updated;
  };

  const togglePause = async (isPaused: boolean, reasonEn?: string, reasonTa?: string) => {
    const updated = await api.toggleShopPause(isPaused, reasonEn, reasonTa);
    setSettings(updated);
    offlineCache.setSettings(updated);
    markSyncedNow();
    addToast(
      isPaused ? 'warning' : 'success',
      isPaused ? 'Orders Paused' : 'Orders Resumed',
      isPaused ? 'ஆர்டர்கள் நிறுத்தப்பட்டன' : 'ஆர்டர்கள் தொடங்கப்பட்டன',
      isPaused ? 'Customers on App B cannot submit new orders right now.' : 'App B is accepting new orders.',
      isPaused ? 'வாடிக்கையாளர்கள் தற்போது ஆர்டர் செய்ய முடியாது.' : 'வாடிக்கையாளர்கள் தற்போது ஆர்டர் செய்யலாம்.'
    );
  };

  const activeOrders = orders.filter((o) =>
    ['PENDING', 'ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY'].includes(o.status)
  );
  const historyOrders = orders.filter((o) =>
    ['COMPLETED', 'CANCELLED', 'REJECTED'].includes(o.status)
  );
  const pendingOrderCount = activeOrders.filter((o) => o.status === 'PENDING').length;

  return (
    <ShopContext.Provider
      value={{
        settings,
        orders,
        activeOrders,
        historyOrders,
        pendingOrderCount,
        isInitialLoading,
        isRefreshing,
        isUsingCachedData,
        syncError,
        latestIncomingAlert,
        dismissIncomingAlert,
        refreshOrders,
        refreshSettings,
        updateSettings,
        togglePause,
        applyOrderUpdate,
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
