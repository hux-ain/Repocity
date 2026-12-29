'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getLoginUrl, getMe, logout as logoutRequest } from '@/lib/api';
import type { AuthUser, MeResponse } from '@/types';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  loginEnabled: boolean;
  guestQuestionLimit: number | null; // null = koi pabandi nahi (login ho, ya login band ho)
  guestQuestionsLeft: number | null;
  setGuestQuestionsLeft: (left: number | null) => void;
  guestRepoLimit: number | null;
  guestRepos: string[];
  refreshMe: () => Promise<void>; // guest ki ginti dobara lao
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
  const [guestRepoLimit, setGuestRepoLimit] = useState<number | null>(null);
  const [guestRepos, setGuestRepos] = useState<string[]>([]);

  const applyMe = useCallback((me: MeResponse) => {
    setUser(me.user);
    setLoginEnabled(me.loginEnabled);
    setGuestQuestionLimit(me.guestQuestionLimit);
    setGuestQuestionsLeft(me.guestQuestionsLeft);
    setGuestRepoLimit(me.guestRepoLimit ?? null);
    setGuestRepos(me.guestRepos ?? []);
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      applyMe(await getMe());
    } catch {
      // backend na mile to purani maloomat hi rehne do
    }
  }, [applyMe]);

  // Page khulte hi poochho: "main kaun hun?"
  useEffect(() => {
    const controller = new AbortController();

    getMe(controller.signal)
      .then(applyMe)
      .catch(() => {
        // Backend band ho to bhi app chale, bas guest ki tarah
        setUser(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [applyMe]);

  const login = useCallback((returnTo?: string) => {
    const target = returnTo ?? `${window.location.pathname}${window.location.search}`;
    window.location.href = getLoginUrl(target);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
      void refreshMe(); // guest ban gaye: aaj ki ginti dobara lao
    }
  }, [refreshMe]);

  const value = useMemo(
    () => ({
      user,
      loading,
      loginEnabled,
      guestQuestionLimit,
      guestQuestionsLeft,
      setGuestQuestionsLeft,
      guestRepoLimit,
      guestRepos,
      refreshMe,
      login,
      logout,
    }),
    [user, loading, loginEnabled, guestQuestionLimit, guestQuestionsLeft, guestRepoLimit, guestRepos, refreshMe, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
