import { Order, ShopSettings } from '../types';

const ORDERS_CACHE_KEY = 'raakky_ops_cached_orders_v2';
const SETTINGS_CACHE_KEY = 'raakky_ops_cached_settings_v2';
const LAST_SYNC_KEY = 'raakky_ops_last_synced_at_v2';

export const offlineCache = {
  getOrders(): Order[] {
    try {
      const raw = localStorage.getItem(ORDERS_CACHE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  setOrders(orders: Order[]): void {
    try {
      // Merge or store latest full snapshot cleanly
      localStorage.setItem(ORDERS_CACHE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota restrictions safely
    }
  },

  upsertOrder(order: Order): void {
    const existing = offlineCache.getOrders();
    const idx = existing.findIndex((o) => o.id === order.id);
    if (idx >= 0) {
      existing[idx] = order;
    } else {
      existing.unshift(order);
    }
    offlineCache.setOrders(existing);
  },

  getOrderById(idOrNumber: string): Order | null {
    const orders = offlineCache.getOrders();
    return (
      orders.find((o) => o.id === idOrNumber || o.orderNumber === idOrNumber) || null
    );
  },

  getSettings(): ShopSettings | null {
    try {
      const raw = localStorage.getItem(SETTINGS_CACHE_KEY);
      return raw ? (JSON.parse(raw) as ShopSettings) : null;
    } catch {
      return null;
    }
  },

  setSettings(settings: ShopSettings): void {
    try {
      localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota restrictions safely
    }
  },

  getLastSyncedAt(): string | null {
    try {
      return localStorage.getItem(LAST_SYNC_KEY);
    } catch {
      return null;
    }
  },

  markSyncedNow(): string {
    const nowIso = new Date().toISOString();
    try {
      localStorage.setItem(LAST_SYNC_KEY, nowIso);
    } catch {
      // Ignore storage restrictions
    }
    return nowIso;
  },

  clearAll(): void {
    try {
      localStorage.removeItem(ORDERS_CACHE_KEY);
      localStorage.removeItem(SETTINGS_CACHE_KEY);
      localStorage.removeItem(LAST_SYNC_KEY);
    } catch {
      // Ignore storage errors
    }
  },
};
