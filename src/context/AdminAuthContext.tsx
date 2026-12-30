import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { ADMIN_DEMO_CONFIG } from '../config/adminAuth';

interface AdminSession {
  username: string;
  loggedInAt: string;
}

interface AdminAuthContextValue {
  isAuthenticated: boolean;
  username: string | null;
  loggedInAt: string | null;
  login: (username: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

function readStoredSession(): AdminSession | null {
  try {
    const raw = window.localStorage.getItem(ADMIN_DEMO_CONFIG.sessionStorageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminSession>;
    if (
      parsed &&
      typeof parsed.username === 'string' &&
      parsed.username.trim().length > 0 &&
      typeof parsed.loggedInAt === 'string'
    ) {
      return { username: parsed.username, loggedInAt: parsed.loggedInAt };
    }
    return null;
  } catch {
    return null;
  }
}

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AdminSession | null>(() => readStoredSession());

  const login = useCallback((rawUsername: string, rawPassword: string) => {
    const user = rawUsername.trim();
    if (!user || !rawPassword) {
      return { ok: false, error: 'Please enter both username and password.' };
    }
    if (
      user !== ADMIN_DEMO_CONFIG.username ||
      rawPassword !== ADMIN_DEMO_CONFIG.password
    ) {
      return {
        ok: false,
        error: 'Invalid credentials. Check the demo credentials card below and try again.',
      };
    }
    const next: AdminSession = {
      username: user,
      loggedInAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(ADMIN_DEMO_CONFIG.sessionStorageKey, JSON.stringify(next));
    } catch {
      // keep in-memory session even if storage is restricted
    }
    setSession(next);
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    try {
      window.localStorage.removeItem(ADMIN_DEMO_CONFIG.sessionStorageKey);
    } catch {
      // ignore storage errors
    }
    setSession(null);
  }, []);

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      isAuthenticated: Boolean(session),
      username: session?.username ?? null,
      loggedInAt: session?.loggedInAt ?? null,
      login,
      logout,
    }),
    [session, login, logout]
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
};

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside <AdminAuthProvider>');
  }
  return ctx;
}
