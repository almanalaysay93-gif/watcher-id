import { useCallback, useEffect, useRef, useState } from 'react';
import { publicCacheKey, storage } from '../lib/storage';
import { apiClient, isDemoMode } from '../services/apiClient';
import type {
  ApiEnvelope,
  AuditLogEntry,
  CardDetailPayload,
  CardFormInput,
  LinkFormInput,
  PublicWatcherCard,
  ReassignOptions,
  WatcherCard,
  WatcherLink,
} from '../types/watcher';

export type AsyncStatus = 'idle' | 'loading' | 'success' | 'empty' | 'error' | 'offline';

interface CachedPublicCard {
  card: PublicWatcherCard;
  cachedAt: string;
}

export interface UseCardsOptions {
  token: string | null;
  onAuthExpired?: (message?: string) => void;
}

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

export function usePublicCard(slug: string) {
  const [status, setStatus] = useState<AsyncStatus>('loading');
  const [card, setCard] = useState<PublicWatcherCard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!slug) {
      setStatus('error');
      setError('No card link was provided.');
      setErrorCode('NOT_FOUND');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let active = true;
    setStatus('loading');
    setError(null);
    setErrorCode(null);

    const key = publicCacheKey(slug);

    const fallbackToCache = (message: string, code: string) => {
      const cached = storage.getLocal<CachedPublicCard>(key);
      if (cached && cached.card) {
        setCard(cached.card);
        setCachedAt(cached.cachedAt);
        setError(null);
        setErrorCode(null);
        setStatus('offline');
        return;
      }
      setCard(null);
      setCachedAt(null);
      setError(message);
      setErrorCode(code);
      setStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
    };

    void apiClient
      .getPublicCard(slug, controller.signal)
      .then((res) => {
        if (!active || controller.signal.aborted) return;

        if (res.ok) {
          const now = new Date().toISOString();
          storage.setLocal<CachedPublicCard>(key, { card: res.data, cachedAt: now });
          setCard(res.data);
          setCachedAt(null);
          setStatus('success');
          return;
        }

        if (res.error.code === 'NETWORK_ERROR') {
          fallbackToCache(res.error.message, res.error.code);
          return;
        }

        setCard(null);
        setCachedAt(null);
        setError(res.error.message);
        setErrorCode(res.error.code);
        setStatus('error');
      })
      .catch((err) => {
        if (isAbortError(err) || !active || controller.signal.aborted) return;
        fallbackToCache('Unable to load card.', 'NETWORK_ERROR');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [slug, attempt]);

  const retry = useCallback(() => setAttempt((prev) => prev + 1), []);

  return {
    status,
    card,
    error,
    errorCode,
    cachedAt,
    isOfflineCached: status === 'offline' && card !== null,
    retry,
  };
}

export function useCards({ token, onAuthExpired }: UseCardsOptions) {
  const [cardsStatus, setCardsStatus] = useState<AsyncStatus>('idle');
  const [cards, setCards] = useState<WatcherCard[]>([]);
  const [cardsError, setCardsError] = useState<string | null>(null);

  const [auditStatus, setAuditStatus] = useState<AsyncStatus>('idle');
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [auditError, setAuditError] = useState<string | null>(null);

  const [isMutating, setIsMutating] = useState(false);

  const listAbortRef = useRef<AbortController | null>(null);
  const auditAbortRef = useRef<AbortController | null>(null);
  const onAuthExpiredRef = useRef<UseCardsOptions['onAuthExpired']>(onAuthExpired);

  useEffect(() => {
    onAuthExpiredRef.current = onAuthExpired;
  }, [onAuthExpired]);

  useEffect(() => {
    return () => {
      listAbortRef.current?.abort();
      auditAbortRef.current?.abort();
    };
  }, []);

  const checkAuthFailure = useCallback(<T,>(res: ApiEnvelope<T>): ApiEnvelope<T> => {
    if (!res.ok && (res.error.code === 'AUTH_EXPIRED' || res.error.code === 'AUTH_REQUIRED')) {
      onAuthExpiredRef.current?.(res.error.message);
    }
    return res;
  }, []);

  const fetchCards = useCallback(async () => {
    if (!token) return;
    listAbortRef.current?.abort();
    const controller = new AbortController();
    listAbortRef.current = controller;

    setCardsStatus('loading');
    setCardsError(null);

    try {
      const raw = await apiClient.listCards(token, controller.signal);
      if (controller.signal.aborted) return;
      const res = checkAuthFailure(raw);

      if (!res.ok) {
        setCardsError(res.error.message);
        setCardsStatus('error');
        return;
      }

      setCards(res.data);
      setCardsStatus(res.data.length === 0 ? 'empty' : 'success');
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted) return;
      setCardsError('Unable to load cards.');
      setCardsStatus('error');
    }
  }, [token, checkAuthFailure]);

  const fetchCard = useCallback(
    async (id: string, signal?: AbortSignal): Promise<ApiEnvelope<CardDetailPayload>> => {
      if (!token) {
        return {
          ok: false,
          error: { code: 'AUTH_REQUIRED', message: 'Admin authentication required.' },
        };
      }
      const raw = await apiClient.getCardAdmin(token, id, signal);
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      return checkAuthFailure(raw);
    },
    [token, checkAuthFailure]
  );

  const createCard = useCallback(
    async (input: CardFormInput): Promise<ApiEnvelope<WatcherCard>> => {
      if (!token) {
        return {
          ok: false,
          error: { code: 'AUTH_REQUIRED', message: 'Admin authentication required.' },
        };
      }
      setIsMutating(true);
      try {
        const res = checkAuthFailure(await apiClient.createCard(token, input));
        if (res.ok) {
          setCards((prev) => [res.data, ...prev]);
          setCardsStatus('success');
        }
        return res;
      } finally {
        setIsMutating(false);
      }
    },
    [token, checkAuthFailure]
  );

  const updateCard = useCallback(
    async (
      id: string,
      input: Partial<Omit<CardFormInput, 'slug'>>
    ): Promise<ApiEnvelope<WatcherCard>> => {
      if (!token) {
        return {
          ok: false,
          error: { code: 'AUTH_REQUIRED', message: 'Admin authentication required.' },
        };
      }
      setIsMutating(true);
      try {
        const res = checkAuthFailure(await apiClient.updateCard(token, id, input));
        if (res.ok) {
          setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...res.data } : c)));
        }
        return res;
      } finally {
        setIsMutating(false);
      }
    },
    [token, checkAuthFailure]
  );

  const reassignCard = useCallback(
    async (id: string, options: ReassignOptions): Promise<ApiEnvelope<CardDetailPayload>> => {
      if (!token) {
        return {
          ok: false,
          error: { code: 'AUTH_REQUIRED', message: 'Admin authentication required.' },
        };
      }
      setIsMutating(true);
      try {
        const res = checkAuthFailure(await apiClient.reassignCard(token, id, options));
        if (res.ok) {
          const nextLinkCount = res.data.links.length;
          const nextEnabledCount = res.data.links.filter((l) => l.is_enabled).length;
          setCards((prev) =>
            prev.map((c) =>
              c.id === id
                ? {
                    ...c,
                    ...res.data.card,
                    link_count: nextLinkCount,
                    enabled_link_count: nextEnabledCount,
                  }
                : c
            )
          );
        }
        return res;
      } finally {
        setIsMutating(false);
      }
    },
    [token, checkAuthFailure]
  );

  const deleteCard = useCallback(
    async (id: string): Promise<ApiEnvelope<{ deletedId: string }>> => {
      if (!token) {
        return {
          ok: false,
          error: { code: 'AUTH_REQUIRED', message: 'Admin authentication required.' },
        };
      }
      setIsMutating(true);
      try {
        const res = checkAuthFailure(await apiClient.deleteCard(token, id));
        if (res.ok) {
          setCards((prev) => {
            const next = prev.filter((c) => c.id !== id);
            setCardsStatus(next.length === 0 ? 'empty' : 'success');
            return next;
          });
        }
        return res;
      } finally {
        setIsMutating(false);
      }
    },
    [token, checkAuthFailure]
  );

  const saveLinks = useCallback(
    async (cardId: string, links: LinkFormInput[]): Promise<ApiEnvelope<WatcherLink[]>> => {
      if (!token) {
        return {
          ok: false,
          error: { code: 'AUTH_REQUIRED', message: 'Admin authentication required.' },
        };
      }
      setIsMutating(true);
      try {
        const res = checkAuthFailure(await apiClient.saveLinks(token, cardId, links));
        if (res.ok) {
          setCards((prev) =>
            prev.map((c) =>
              c.id === cardId
                ? {
                    ...c,
                    link_count: res.data.length,
                    enabled_link_count: res.data.filter((l) => l.is_enabled).length,
                  }
                : c
            )
          );
        }
        return res;
      } finally {
        setIsMutating(false);
      }
    },
    [token, checkAuthFailure]
  );

  const fetchAuditLog = useCallback(async () => {
    if (!token) return;
    auditAbortRef.current?.abort();
    const controller = new AbortController();
    auditAbortRef.current = controller;

    setAuditStatus('loading');
    setAuditError(null);

    try {
      const raw = await apiClient.listAuditLog(token, controller.signal);
      if (controller.signal.aborted) return;
      const res = checkAuthFailure(raw);

      if (!res.ok) {
        setAuditError(res.error.message);
        setAuditStatus('error');
        return;
      }

      setAuditLog(res.data);
      setAuditStatus(res.data.length === 0 ? 'empty' : 'success');
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted) return;
      setAuditError('Unable to load audit log.');
      setAuditStatus('error');
    }
  }, [token, checkAuthFailure]);

  const resetDemoData = useCallback(async () => {
    if (!isDemoMode || !apiClient.resetDemoData) return;
    setIsMutating(true);
    try {
      await apiClient.resetDemoData();
      await fetchCards();
      if (auditStatus !== 'idle') {
        await fetchAuditLog();
      }
    } finally {
      setIsMutating(false);
    }
  }, [fetchCards, fetchAuditLog, auditStatus]);

  return {
    cardsStatus,
    cards,
    cardsError,
    auditStatus,
    auditLog,
    auditError,
    isMutating,
    fetchCards,
    fetchCard,
    createCard,
    updateCard,
    reassignCard,
    deleteCard,
    saveLinks,
    fetchAuditLog,
    resetDemoData,
  };
}
