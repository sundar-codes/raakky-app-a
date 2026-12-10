import {
  DeviceSession,
  Invoice,
  Order,
  OrderStatus,
  ShopSettings,
  StaffUser,
} from '../types';

const API_BASE = '/api';

const TOKEN_KEY = 'raakky_staff_token';
const USER_KEY = 'raakky_staff_user';
const DEVICE_ID_KEY = 'raakky_ops_device_id';
const OPERATOR_LABEL_KEY = 'raakky_ops_operator_label';
const SESSION_ID_KEY = 'raakky_ops_session_id';

export class ApiClientError extends Error {
  status: number;
  code: string;
  isNetworkError: boolean;
  isUnauthorized: boolean;

  constructor(
    message: string,
    status: number,
    code = 'API_ERROR',
    isNetworkError = false
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.isNetworkError = isNetworkError;
    this.isUnauthorized = status === 401;
  }
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing && existing.trim().length > 0) return existing;
    const generated =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? `dev_${crypto.randomUUID()}`
        : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return `dev_ephemeral_${Date.now()}`;
  }
}

export function getStoredOperatorLabel(): string {
  try {
    return localStorage.getItem(OPERATOR_LABEL_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredOperatorLabel(label: string): void {
  try {
    const cleaned = label.replace(/[^a-zA-Z0-9 ._\-()/]/g, '').trim().slice(0, 40);
    if (cleaned) {
      localStorage.setItem(OPERATOR_LABEL_KEY, cleaned);
    } else {
      localStorage.removeItem(OPERATOR_LABEL_KEY);
    }
  } catch {
    // ignore
  }
}

export function getStoredSessionId(): string | null {
  try {
    return localStorage.getItem(SESSION_ID_KEY);
  } catch {
    return null;
  }
}

export function setStoredSessionId(sid?: string | null): void {
  try {
    if (sid) localStorage.setItem(SESSION_ID_KEY, sid);
    else localStorage.removeItem(SESSION_ID_KEY);
  } catch {
    // ignore
  }
}

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;
    const opLabel = getStoredOperatorLabel();
    if (opLabel) headers['X-Operator-Label'] = opLabel;
    headers['X-Device-Id'] = getOrCreateDeviceId();
  } catch {
    // ignore
  }
  return headers;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  config: { skipAuthRedirect?: boolean; timeoutMs?: number } = {}
): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    window.dispatchEvent(new CustomEvent('raakky_network_offline'));
    throw new ApiClientError(
      'You are currently offline. Check your internet connection.',
      0,
      'OFFLINE',
      true
    );
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...getAuthHeaders(),
    ...((options.headers as Record<string, string>) || {}),
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs ?? 12000);

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const isGatewayUnavailable = res.status === 502 || res.status === 504;
    if (res.status < 500) {
      window.dispatchEvent(new CustomEvent('raakky_network_online'));
    } else if (isGatewayUnavailable) {
      window.dispatchEvent(new CustomEvent('raakky_network_offline'));
    }

    const text = await res.text();
    let data: any = {};
    if (text && text.trim().length > 0) {
      try {
        data = JSON.parse(text);
      } catch {
        throw new ApiClientError(
          isGatewayUnavailable
            ? 'Cannot reach Raakky server. Showing cached orders.'
            : `Unexpected response from server (${res.status})`,
          res.status,
          isGatewayUnavailable ? 'GATEWAY_UNAVAILABLE' : 'INVALID_RESPONSE',
          isGatewayUnavailable
        );
      }
    }

    if (res.status === 401) {
      if (!config.skipAuthRedirect) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        setStoredSessionId(null);
        window.dispatchEvent(new CustomEvent('raakky_session_expired', { detail: data }));
      }
      throw new ApiClientError(
        data?.error || 'Session expired or invalid credentials',
        401,
        data?.code || 'UNAUTHORIZED'
      );
    }

    if (!res.ok) {
      throw new ApiClientError(
        data?.error || `Request failed (${res.status})`,
        res.status,
        data?.code || 'REQUEST_FAILED',
        isGatewayUnavailable
      );
    }

    return data as T;
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    if (err instanceof ApiClientError) {
      throw err;
    }

    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    window.dispatchEvent(new CustomEvent('raakky_network_offline'));
    throw new ApiClientError(
      isAbort
        ? 'Request timed out. Connection seems unstable.'
        : 'Cannot reach Raakky server. You appear to be offline.',
      0,
      isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
      true
    );
  }
}

export const api = {
  // Server Health
  checkHealth: async (): Promise<{
    status: string;
    service: string;
    database: string;
    timestamp: string;
  }> => {
    return request('/health', {}, { skipAuthRedirect: true, timeoutMs: 6000 });
  },

  // Shared Shop Authentication & Concurrent Device Sessions
  login: async (credentials: {
    username: string;
    password: string;
    deviceId: string;
    deviceLabel?: string;
  }): Promise<{
    token: string;
    user: StaffUser;
    sessionId?: string;
    deviceId?: string;
    deviceLabel?: string;
  }> => {
    return request(
      '/admin/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(credentials),
      },
      { skipAuthRedirect: true }
    );
  },

  getMe: async (): Promise<{
    user: StaffUser;
    sessionId?: string;
    deviceId?: string;
    deviceLabel?: string;
  }> => {
    return request('/admin/auth/me');
  },

  logout: async (): Promise<void> => {
    await request('/admin/auth/logout', { method: 'POST', body: JSON.stringify({}) }, { skipAuthRedirect: true });
  },

  getSessions: async (): Promise<DeviceSession[]> => {
    return request('/admin/auth/sessions');
  },

  updateCurrentDeviceLabel: async (
    deviceLabel: string
  ): Promise<{ success: boolean; deviceLabel: string }> => {
    return request('/admin/auth/sessions/current', {
      method: 'PATCH',
      body: JSON.stringify({ deviceLabel }),
    });
  },

  revokeSession: async (sessionId: string): Promise<{ success: boolean }> => {
    return request(`/admin/auth/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });
  },

  changePassword: async (payload: {
    currentPassword: string;
    newPassword: string;
    signOutOtherDevices?: boolean;
  }): Promise<{ success: boolean }> => {
    return request('/admin/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, { skipAuthRedirect: true });
  },

  // Shop Configuration
  getShopSettings: async (): Promise<ShopSettings> => {
    return request('/admin/settings');
  },

  updateShopSettings: async (settings: Partial<ShopSettings>): Promise<ShopSettings> => {
    return request('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  },

  toggleShopPause: async (
    isPaused: boolean,
    reasonEn?: string,
    reasonTa?: string
  ): Promise<ShopSettings> => {
    return request('/admin/settings/pause', {
      method: 'POST',
      body: JSON.stringify({ isPaused, reasonEn, reasonTa }),
    });
  },

  // Orders Lifecycle
  getOrders: async (
    filters: {
      bucket?: 'active' | 'history';
      status?: OrderStatus | 'ALL';
      search?: string;
    } = {}
  ): Promise<Order[]> => {
    const params = new URLSearchParams();
    if (filters.bucket) params.append('bucket', filters.bucket);
    if (filters.status && filters.status !== 'ALL') params.append('status', filters.status);
    if (filters.search) params.append('search', filters.search);
    const qs = params.toString();
    return request(`/admin/orders${qs ? `?${qs}` : ''}`);
  },

  getOrderById: async (id: string): Promise<Order> => {
    return request(`/admin/orders/${encodeURIComponent(id)}`);
  },

  acceptOrder: async (
    id: string
  ): Promise<{ success: boolean; order: Order; invoice?: Invoice | null }> => {
    return request(`/admin/orders/${encodeURIComponent(id)}/accept`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  rejectOrder: async (
    id: string,
    rejectionReason: string
  ): Promise<{ success: boolean; order: Order }> => {
    return request(`/admin/orders/${encodeURIComponent(id)}/reject`, {
      method: 'POST',
      body: JSON.stringify({ rejectionReason }),
    });
  },

  updateOrderStatus: async (
    id: string,
    newStatus: OrderStatus,
    note?: string
  ): Promise<{ success: boolean; order: Order }> => {
    return request(`/admin/orders/${encodeURIComponent(id)}/status`, {
      method: 'POST',
      body: JSON.stringify({ newStatus, note }),
    });
  },

  recordPayment: async (
    orderId: string,
    details: {
      amountCollected: number;
      paymentMethod: string;
      notes?: string;
    }
  ): Promise<{ success: boolean; order: Order; invoice?: Invoice | null }> => {
    return request(`/admin/orders/${encodeURIComponent(orderId)}/record-payment`, {
      method: 'POST',
      body: JSON.stringify(details),
    });
  },

  verifyUpiPayment: async (
    orderId: string,
    payload: {
      decision: 'paid' | 'unpaid' | 'failed';
      paymentReference?: string;
      notes?: string;
    }
  ): Promise<{ success: boolean; order: Order; invoice?: Invoice | null }> => {
    return request(`/admin/orders/${encodeURIComponent(orderId)}/verify-payment`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getInvoiceById: async (id: string): Promise<Invoice> => {
    return request(`/admin/invoices/${encodeURIComponent(id)}`);
  },

  // Catalogue & Price Management
  getAdminCategories: async (): Promise<import('../types').Category[]> => {
    return request('/admin/categories', { cache: 'no-store' });
  },

  getAdminProducts: async (): Promise<import('../types').Product[]> => {
    return request('/admin/products', { cache: 'no-store' });
  },

  createProduct: async (payload: {
    nameEn: string;
    nameTa?: string;
    categoryId: string;
    imageUrl: string;
    shortDescEn?: string;
    shortDescTa?: string;
    descriptionEn?: string;
    descriptionTa?: string;
    allowSkinSelection?: boolean;
    supportedCuts?: string[];
    isAvailable?: boolean;
    variants: Array<{
      weightGrams: number;
      weightLabelEn: string;
      weightLabelTa?: string;
      price: number;
      stockCount?: number;
    }>;
  }): Promise<import('../types').Product> => {
    return request('/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateProductVariant: async (
    productId: string,
    variantId: string,
    payload: {
      price?: number;
      stockCount?: number;
      isAvailable?: boolean;
    }
  ): Promise<import('../types').Product> => {
    return request(
      `/admin/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  toggleProductAvailability: async (
    productId: string,
    isAvailable: boolean
  ): Promise<import('../types').Product> => {
    return request(`/admin/products/${encodeURIComponent(productId)}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ isAvailable }),
    });
  },
};
