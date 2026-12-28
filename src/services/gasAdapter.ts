import { logger } from '../lib/logger';
import type {
  ApiEnvelope,
  AuditLogEntry,
  CardDetailPayload,
  CardFormInput,
  LinkFormInput,
  PublicWatcherCard,
  ReassignOptions,
  SessionInfo,
  WatcherApi,
  WatcherCard,
  WatcherLink,
} from '../types/watcher';

const REQUEST_TIMEOUT_MS = 12000;
const MAX_RETRIES = 2;
const BACKOFF_MS = [400, 1000] as const;

const TRANSIENT_ERROR_CODES = new Set(['LOCK_BUSY', 'NETWORK_ERROR', 'INTERNAL_ERROR']);

function waitWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function linkAbortSignals(external?: AbortSignal, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  let timedOut = false;

  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (external) {
    if (external.aborted) {
      controller.abort();
    } else {
      external.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      window.clearTimeout(timer);
      external?.removeEventListener('abort', onExternalAbort);
    },
  };
}

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

export interface WatcherApiWithSignal extends WatcherApi {
  getPublicCard(slug: string, signal?: AbortSignal): Promise<ApiEnvelope<PublicWatcherCard>>;
  listCards(token: string, signal?: AbortSignal): Promise<ApiEnvelope<WatcherCard[]>>;
  getCardAdmin(
    token: string,
    id: string,
    signal?: AbortSignal
  ): Promise<ApiEnvelope<CardDetailPayload>>;
  listAuditLog(token: string, signal?: AbortSignal): Promise<ApiEnvelope<AuditLogEntry[]>>;
}

export function createGasAdapter(webAppUrl: string): WatcherApiWithSignal {
  const baseUrl = webAppUrl.trim().replace(/\/+$/, '');

  async function requestWithRetry<T>(
    run: (signal: AbortSignal) => Promise<Response>,
    externalSignal?: AbortSignal,
    label = 'request'
  ): Promise<ApiEnvelope<T>> {
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
      const linked = linkAbortSignals(externalSignal);
      try {
        const res = await run(linked.signal);
        if (!res.ok) {
          const isRetryableHttp = res.status === 429 || res.status >= 500;
          if (isRetryableHttp && attempt < MAX_RETRIES) {
            await waitWithSignal(BACKOFF_MS[attempt] ?? 1000, externalSignal);
            continue;
          }
          return {
            ok: false,
            error: {
              code: 'NETWORK_ERROR',
              message: `Server responded with HTTP ${res.status}.`,
            },
          };
        }

        const envelope = (await res.json()) as ApiEnvelope<T>;
        if (!envelope.ok && TRANSIENT_ERROR_CODES.has(envelope.error.code) && attempt < MAX_RETRIES) {
          await waitWithSignal(BACKOFF_MS[attempt] ?? 1000, externalSignal);
          continue;
        }
        return envelope;
      } catch (err) {
        if (externalSignal?.aborted) {
          throw err;
        }
        if (isAbortError(err) && linked.didTimeout()) {
          logger.warn('gasAdapter', 'Request timed out', { label, attempt });
          if (attempt < MAX_RETRIES) {
            await waitWithSignal(BACKOFF_MS[attempt] ?? 1000, externalSignal);
            continue;
          }
          return {
            ok: false,
            error: {
              code: 'NETWORK_ERROR',
              message: 'Connection timed out while contacting the SKTI Sheet backend.',
            },
          };
        }
        logger.warn('gasAdapter', 'Network failure', { label, attempt });
        if (attempt < MAX_RETRIES) {
          await waitWithSignal(BACKOFF_MS[attempt] ?? 1000, externalSignal);
          continue;
        }
        return {
          ok: false,
          error: {
            code: 'NETWORK_ERROR',
            message: 'Unable to reach the SKTI Sheet backend. Check your connection and retry.',
          },
        };
      } finally {
        linked.cleanup();
      }
    }

    return {
      ok: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Request failed after multiple attempts.',
      },
    };
  }

  function get<T>(
    params: Record<string, string>,
    signal?: AbortSignal
  ): Promise<ApiEnvelope<T>> {
    const query = new URLSearchParams(params).toString();
    const url = `${baseUrl}?${query}`;
    return requestWithRetry<T>(
      (sig) =>
        fetch(url, {
          method: 'GET',
          redirect: 'follow',
          signal: sig,
        }),
      signal,
      params.action ?? 'get'
    );
  }

  /**
   * Uses text/plain;charset=utf-8 so browsers treat POST as a CORS simple
   * request and skip OPTIONS preflight (which Apps Script does not answer).
   * Never sends an Authorization header.
   */
  function post<T>(
    action: string,
    token: string,
    payload: Record<string, unknown> = {},
    signal?: AbortSignal
  ): Promise<ApiEnvelope<T>> {
    const body = JSON.stringify({ action, token, payload });
    return requestWithRetry<T>(
      (sig) =>
        fetch(baseUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'text/plain;charset=utf-8',
          },
          body,
          redirect: 'follow',
          signal: sig,
        }),
      signal,
      action
    );
  }

  return {
    mode: 'apps-script',

    ping() {
      return get<{ status: string; timestamp: string }>({ action: 'ping' });
    },

    getPublicCard(slug: string, signal?: AbortSignal) {
      return get<PublicWatcherCard>(
        {
          action: 'getPublicCard',
          slug: slug.trim().toLowerCase(),
        },
        signal
      );
    },

    async login(username: string, password: string): Promise<ApiEnvelope<SessionInfo>> {
      const res = await post<{ token: string; username: string; expiresAt: string }>(
        'login',
        '',
        { username, password }
      );
      if (!res.ok) return res;
      return {
        ok: true,
        data: {
          ...res.data,
          mode: 'apps-script',
        },
      };
    },

    logout(token: string) {
      return post<{ loggedOut: true }>('logout', token);
    },

    verifySession(token: string) {
      return post<{ username: string; expiresAt: string }>('verifySession', token);
    },

    listCards(token: string, signal?: AbortSignal) {
      return post<WatcherCard[]>('listCards', token, {}, signal);
    },

    getCardAdmin(token: string, id: string, signal?: AbortSignal) {
      return post<CardDetailPayload>('getCardAdmin', token, { id }, signal);
    },

    createCard(token: string, input: CardFormInput) {
      return post<WatcherCard>('createCard', token, input as unknown as Record<string, unknown>);
    },

    updateCard(token: string, id: string, input: Partial<Omit<CardFormInput, 'slug'>>) {
      return post<WatcherCard>('updateCard', token, {
        id,
        ...(input as Record<string, unknown>),
      });
    },

    reassignCard(token: string, id: string, options: ReassignOptions) {
      return post<CardDetailPayload>('reassignCard', token, {
        id,
        clearLinks: options.clearLinks,
        reason: options.reason ?? '',
      });
    },

    deleteCard(token: string, id: string) {
      return post<{ deletedId: string }>('deleteCard', token, { id });
    },

    saveLinks(token: string, cardId: string, links: LinkFormInput[]) {
      return post<WatcherLink[]>('saveLinks', token, {
        card_id: cardId,
        links,
      });
    },

    listAuditLog(token: string, signal?: AbortSignal) {
      return post<AuditLogEntry[]>('listAuditLog', token, { limit: 200 }, signal);
    },
  };
}
