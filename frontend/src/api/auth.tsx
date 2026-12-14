import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ApiError, apiClient, tokenStorage, UNAUTHORIZED_EVENT } from '@/shared/api/client';
import { queryCache } from '@/shared/api/queryCache';
import type { AuthUser, LoginRequest, LoginResponse, RegisterRequest } from '@/types';

export const authApi = {
  login: (body: LoginRequest) => apiClient.post<LoginResponse>('/auth/login', body),
  register: (body: RegisterRequest) => apiClient.post<LoginResponse>('/auth/register', body),
  venues: () => apiClient.get<{ name: string }[]>('/auth/venues'),
  me: () => apiClient.get<AuthUser>('/auth/me'),
  logout: () => apiClient.post<void>('/auth/logout'),
};

type AuthStatus = 'checking' | 'authenticated' | 'guest';

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  login: (body: LoginRequest & { remember: boolean }) => Promise<AuthUser>;
  register: (body: RegisterRequest) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>(() =>
    tokenStorage.get() ? 'checking' : 'guest'
  );

  const resetSession = useCallback(() => {
    tokenStorage.clear();
    queryCache.clear();
    setUser(null);
    setStatus('guest');
  }, []);

  useEffect(() => {
    if (!tokenStorage.get()) return;
    let cancelled = false;
    authApi
      .me()
      .then((me) => {
        if (cancelled) return;
        setUser(me);
        setStatus('authenticated');
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) resetSession();
        else setStatus('guest');
      });
    return () => {
      cancelled = true;
    };
  }, [resetSession]);

  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, resetSession);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, resetSession);
  }, [resetSession]);

  const login = useCallback(async ({ remember, ...body }: LoginRequest & { remember: boolean }) => {
    const { token, user: loggedIn } = await authApi.login(body);
    queryCache.clear();
    tokenStorage.set(token, remember);
    setUser(loggedIn);
    setStatus('authenticated');
    return loggedIn;
  }, []);

  const register = useCallback(async (body: RegisterRequest) => {
    const { token, user: created } = await authApi.register(body);
    queryCache.clear();
    tokenStorage.set(token, true);
    setUser(created);
    setStatus('authenticated');
    return created;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout().catch(() => undefined);
    resetSession();
  }, [resetSession]);

  return (
    <AuthContext.Provider value={{ user, status, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
