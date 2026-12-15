import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import * as SecureStore from 'expo-secure-store';
import {
  api,
  clearAuthSession,
  saveAuthSession,
  setUnauthorizedHandler,
  TOKEN_KEY,
  USER_KEY,
} from '../services/api';
import { flushOfflineQueue, getPendingQueueCount } from '../services/offlineQueue';
import { isAllowedMobileRole } from '../constants/theme';
import { PetugasUser } from '../types';

interface AuthContextValue {
  user: PetugasUser | null;
  isRestoring: boolean;
  isOnline: boolean;
  pendingCount: number;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserSession: (updated: PetugasUser) => Promise<void>;
  syncNow: () => Promise<{ synced: number; failed: number }>;
  refreshQueueCount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PetugasUser | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);

  const refreshQueueCount = useCallback(async () => {
    try {
      const count = await getPendingQueueCount();
      setPendingCount(count);
    } catch {
      setPendingCount(0);
    }
  }, []);

  const syncNow = useCallback(async () => {
    const res = await flushOfflineQueue();
    await refreshQueueCount();
    return res;
  }, [refreshQueueCount]);

  const logout = useCallback(async () => {
    await clearAuthSession();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const token = await SecureStore.getItemAsync(TOKEN_KEY);
        const rawUser = await SecureStore.getItemAsync(USER_KEY);
        if (token && rawUser) {
          const parsed: PetugasUser = JSON.parse(rawUser);
          if (isAllowedMobileRole(parsed.role)) {
            setUser(parsed);
          } else {
            await clearAuthSession();
          }
        }
      } catch {
        await clearAuthSession();
      } finally {
        await refreshQueueCount();
        setIsRestoring(false);
      }
    })();

    const unsub = NetInfo.addEventListener(async (state) => {
      const online = Boolean(state.isConnected && state.isInternetReachable !== false);
      setIsOnline(online);
      if (online) {
        await flushOfflineQueue();
        await refreshQueueCount();
      }
    });
    return () => unsub();
  }, [refreshQueueCount]);

  const login = useCallback(async (username: string, password: string) => {
    const res = await api.post('/auth/login', {
      username: username.trim(),
      password,
    });
    const payload = res.data?.data ?? res.data;
    if (!payload?.token || !payload?.user) {
      throw new Error('Respons login dari server tidak valid.');
    }
    if (!isAllowedMobileRole(payload.user.role)) {
      throw new Error(
        `Akses ditolak: Role "${payload.user.role}" tidak memiliki akses ke aplikasi Petugas Lapangan.`
      );
    }
    await saveAuthSession(payload.token, payload.user);
    setUser(payload.user);
  }, []);

  const updateUserSession = useCallback(async (updated: PetugasUser) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (token) {
      await saveAuthSession(token, updated);
    }
    setUser(updated);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isRestoring,
        isOnline,
        pendingCount,
        login,
        logout,
        updateUserSession,
        syncNow,
        refreshQueueCount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}
