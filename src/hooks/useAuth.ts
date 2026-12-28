import { useCallback, useEffect, useState } from 'react';
import { storage } from '../lib/storage';
import { apiClient, isDemoMode } from '../services/apiClient';
import type { ApiEnvelope, SessionInfo } from '../types/watcher';

function readValidSession(): SessionInfo | null {
  const session = storage.getSession<SessionInfo>(storage.keys.session);
  if (!session || !session.token) return null;

  const expectedMode = isDemoMode ? 'demo' : 'apps-script';
  if (session.mode !== expectedMode) {
    storage.removeSession(storage.keys.session);
    return null;
  }

  const expiresMs = Date.parse(session.expiresAt);
  if (!Number.isNaN(expiresMs) && expiresMs <= Date.now()) {
    storage.removeSession(storage.keys.session);
    return null;
  }

  return session;
}

export function useAuth() {
  const [session, setSession] = useState<SessionInfo | null>(() => readValidSession());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [expiredNotice, setExpiredNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    let active = true;
    void apiClient.verifySession(session.token).then((res) => {
      if (!active) return;
      if (!res.ok && (res.error.code === 'AUTH_EXPIRED' || res.error.code === 'AUTH_REQUIRED')) {
        storage.removeSession(storage.keys.session);
        setSession(null);
        setExpiredNotice(res.error.message);
      }
    });
    return () => {
      active = false;
    };
  }, [session?.token]);

  const login = useCallback(
    async (username: string, password: string): Promise<ApiEnvelope<SessionInfo>> => {
      setIsSubmitting(true);
      setAuthError(null);
      setExpiredNotice(null);
      try {
        const res = await apiClient.login(username, password);
        if (res.ok) {
          storage.setSession(storage.keys.session, res.data);
          setSession(res.data);
        } else {
          setAuthError(res.error.message);
        }
        return res;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const enterDemoAdmin = useCallback(async (): Promise<ApiEnvelope<SessionInfo>> => {
    return login('skti', 'demo-session');
  }, [login]);

  const logout = useCallback(async () => {
    const token = session?.token;
    storage.removeSession(storage.keys.session);
    setSession(null);
    setAuthError(null);
    setExpiredNotice(null);
    if (token) {
      await apiClient.logout(token);
    }
  }, [session?.token]);

  const expireSession = useCallback((message?: string) => {
    storage.removeSession(storage.keys.session);
    setSession(null);
    setExpiredNotice(message ?? 'Your admin session expired. Please sign in again.');
  }, []);

  const clearExpiredNotice = useCallback(() => setExpiredNotice(null), []);

  return {
    session,
    token: session?.token ?? null,
    isAuthenticated: Boolean(session),
    isDemoMode,
    isSubmitting,
    authError,
    expiredNotice,
    login,
    enterDemoAdmin,
    logout,
    expireSession,
    clearExpiredNotice,
  };
}
