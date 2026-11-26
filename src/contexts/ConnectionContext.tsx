import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ConnectionState } from '../types';
import { api } from '../services/api';
import { offlineCache } from '../services/offlineCache';

interface ConnectionContextType {
  state: ConnectionState;
  isOnline: boolean;
  isOffline: boolean;
  isReconnecting: boolean;
  lastSyncedAt: string | null;
  databaseStatus: string | null;
  markSyncedNow: () => void;
  attemptReconnect: () => Promise<boolean>;
}

const ConnectionContext = createContext<ConnectionContextType | undefined>(undefined);

export const ConnectionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ConnectionState>(() =>
    typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'online'
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() => offlineCache.getLastSyncedAt());
  const [databaseStatus, setDatabaseStatus] = useState<string | null>(null);
  const probingRef = useRef(false);

  const markSyncedNow = useCallback(() => {
    const ts = offlineCache.markSyncedNow();
    setLastSyncedAt(ts);
    setState('online');
  }, []);

  const attemptReconnect = useCallback(async (): Promise<boolean> => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setState('offline');
      return false;
    }
    if (probingRef.current) return false;
    probingRef.current = true;
    setState('reconnecting');

    try {
      const health = await api.checkHealth();
      if (health?.status !== 'ok') {
        setState('offline');
        return false;
      }
      setDatabaseStatus(health.database || 'd1_connected');
      setState('online');
      window.dispatchEvent(new CustomEvent('raakky_reconnected'));
      return true;
    } catch {
      setState('offline');
      return false;
    } finally {
      probingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const handleBrowserOnline = () => {
      attemptReconnect();
    };
    const handleBrowserOffline = () => {
      setState('offline');
    };
    const handleNetOnline = () => {
      setState('online');
    };
    const handleNetOffline = () => {
      setState('offline');
    };

    window.addEventListener('online', handleBrowserOnline);
    window.addEventListener('offline', handleBrowserOffline);
    window.addEventListener('raakky_network_online', handleNetOnline);
    window.addEventListener('raakky_network_offline', handleNetOffline);

    return () => {
      window.removeEventListener('online', handleBrowserOnline);
      window.removeEventListener('offline', handleBrowserOffline);
      window.removeEventListener('raakky_network_online', handleNetOnline);
      window.removeEventListener('raakky_network_offline', handleNetOffline);
    };
  }, [attemptReconnect]);

  // Automatic background reconnect probe when offline and browser reports online or user returns
  useEffect(() => {
    if (state !== 'offline') return;
    const retryTimer = setInterval(() => {
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        attemptReconnect();
      }
    }, 10000);
    return () => clearInterval(retryTimer);
  }, [state, attemptReconnect]);

  return (
    <ConnectionContext.Provider
      value={{
        state,
        isOnline: state === 'online',
        isOffline: state === 'offline',
        isReconnecting: state === 'reconnecting',
        lastSyncedAt,
        databaseStatus,
        markSyncedNow,
        attemptReconnect,
      }}
    >
      {children}
    </ConnectionContext.Provider>
  );
};

export const useConnection = () => {
  const ctx = useContext(ConnectionContext);
  if (!ctx) throw new Error('useConnection must be used within ConnectionProvider');
  return ctx;
};
