'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getLoginUrl, getMe, logout as logoutRequest } from '@/lib/api';
import type { AuthUser } from '@/types';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  loginEnabled: boolean;
  guestQuestionLimit: number | null; // null = koi pabandi nahi (login ho, ya login band ho)
  guestQuestionsLeft: number | null;
  setGuestQuestionsLeft: (left: number | null) => void;
  login: (returnTo?: string) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [loginEnabled, setLoginEnabled] = useState(false);
  const [guestQuestionLimit, setGuestQuestionLimit] = useState<number | null>(null);
  const [guestQuestionsLeft, setGuestQuestionsLeft] = useState<number | null>(null);

  // Page khulte hi poochho: "main kaun hun?"
  useEffect(() => {
    const controller = new AbortController();

    getMe(controller.signal)
      .then((me) => {
        setUser(me.user);
        setLoginEnabled(me.loginEnabled);
        setGuestQuestionLimit(me.guestQuestionLimit);
        setGuestQuestionsLeft(me.guestQuestionsLeft);
      })
      .catch(() => {
        // Backend band ho to bhi app chale, bas guest ki tarah
        setUser(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const login = useCallback((returnTo?: string) => {
    const target = returnTo ?? `${window.location.pathname}${window.location.search}`;
    window.location.href = getLoginUrl(target);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
      // Guest ban gaye: aaj ke bache sawal dobara poochho
      getMe()
        .then((me) => {
          setGuestQuestionLimit(me.guestQuestionLimit);
          setGuestQuestionsLeft(me.guestQuestionsLeft);
        })
        .catch(() => undefined);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      loginEnabled,
      guestQuestionLimit,
      guestQuestionsLeft,
      setGuestQuestionsLeft,
      login,
      logout,
    }),
    [user, loading, loginEnabled, guestQuestionLimit, guestQuestionsLeft, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
