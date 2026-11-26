import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { StaffUser } from '../types';
import {
  api,
  ApiClientError,
  getOrCreateDeviceId,
  getStoredOperatorLabel,
  getStoredSessionId,
  setStoredOperatorLabel,
  setStoredSessionId,
} from '../services/api';
import { offlineCache } from '../services/offlineCache';

interface AuthContextType {
  user: StaffUser | null;
  token: string | null;
  deviceId: string;
  deviceLabel: string;
  sessionId: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setDeviceLabel: (label: string) => void;
  login: (
    token: string,
    user: StaffUser,
    meta?: { sessionId?: string; deviceLabel?: string }
  ) => void;
  logout: () => Promise<void>;
}

const TOKEN_KEY = 'raakky_staff_token';
const USER_KEY = 'raakky_staff_user';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<StaffUser | null>(() => {
    try {
      const savedUserStr = localStorage.getItem(USER_KEY);
      return savedUserStr ? JSON.parse(savedUserStr) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(TOKEN_KEY) || null;
    } catch {
      return null;
    }
  });

  const [deviceId] = useState<string>(() => getOrCreateDeviceId());
  const [deviceLabel, setDeviceLabelState] = useState<string>(() => getStoredOperatorLabel());
  const [sessionId, setSessionIdState] = useState<string | null>(() => getStoredSessionId());
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const clearLocalSession = useCallback(() => {
    setToken(null);
    setUser(null);
    setSessionIdState(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      setStoredSessionId(null);
      offlineCache.clearAll();
    } catch {
      // ignore
    }
  }, []);

  const login = useCallback(
    (
      newToken: string,
      newUser: StaffUser,
      meta?: { sessionId?: string; deviceLabel?: string }
    ) => {
      setToken(newToken);
      setUser(newUser);
      try {
        localStorage.setItem(TOKEN_KEY, newToken);
        localStorage.setItem(USER_KEY, JSON.stringify(newUser));
        if (meta?.sessionId) {
          setSessionIdState(meta.sessionId);
          setStoredSessionId(meta.sessionId);
        }
        if (meta?.deviceLabel !== undefined) {
          setDeviceLabelState(meta.deviceLabel);
          setStoredOperatorLabel(meta.deviceLabel);
        }
      } catch {
        // ignore
      }
    },
    []
  );

  const setDeviceLabel = useCallback((label: string) => {
    setStoredOperatorLabel(label);
    setDeviceLabelState(getStoredOperatorLabel());
  }, []);

  const logout = useCallback(async () => {
    try {
      if (token && (typeof navigator === 'undefined' || navigator.onLine)) {
        await api.logout();
      }
    } catch {
      // Best-effort remote revoke; always clear local session
    } finally {
      clearLocalSession();
    }
  }, [token, clearLocalSession]);

  // Validate active token cleanly on startup (preserves cached session if currently offline)
  useEffect(() => {
    let active = true;
    const validate = async () => {
      if (!token) {
        if (active) setIsLoading(false);
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (active) setIsLoading(false);
        return;
      }
      try {
        const res = await api.getMe();
        if (!active) return;
        setUser(res.user);
        localStorage.setItem(USER_KEY, JSON.stringify(res.user));
        if (res.sessionId) {
          setSessionIdState(res.sessionId);
          setStoredSessionId(res.sessionId);
        }
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiClientError && err.isUnauthorized) {
          clearLocalSession();
        }
        // If network/offline error, keep cached authenticated user so cached orders stay viewable offline
      } finally {
        if (active) setIsLoading(false);
      }
    };
    validate();
    return () => {
      active = false;
    };
  }, [token, clearLocalSession]);

  // Listen for 401 session expiration events from API calls
  useEffect(() => {
    const handleExpired = () => {
      clearLocalSession();
    };
    window.addEventListener('raakky_session_expired', handleExpired);
    return () => window.removeEventListener('raakky_session_expired', handleExpired);
  }, [clearLocalSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        deviceId,
        deviceLabel,
        sessionId,
        isAuthenticated: Boolean(user && token),
        isLoading,
        setDeviceLabel,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
