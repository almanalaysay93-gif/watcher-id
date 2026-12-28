export const STORAGE_KEYS = {
  session: 'watcher-id:session',
  demoDb: 'watcher-id:demo-db',
  publicCachePrefix: 'watcher-id:public-cache:',
} as const;

export function publicCacheKey(slug: string): string {
  return `${STORAGE_KEYS.publicCachePrefix}${slug.trim().toLowerCase()}`;
}

function getStorage(area: 'local' | 'session'): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return area === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function readJson<T>(key: string, area: 'local' | 'session' = 'local'): T | null {
  const store = getStorage(area);
  if (!store) return null;
  try {
    const raw = store.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeJson<T>(
  key: string,
  value: T,
  area: 'local' | 'session' = 'local'
): boolean {
  const store = getStorage(area);
  if (!store) return false;
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeItem(key: string, area: 'local' | 'session' = 'local'): boolean {
  const store = getStorage(area);
  if (!store) return false;
  try {
    store.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function listKeysByPrefix(
  prefix: string,
  area: 'local' | 'session' = 'local'
): string[] {
  const store = getStorage(area);
  if (!store) return [];
  const matches: string[] = [];
  try {
    for (let i = 0; i < store.length; i += 1) {
      const k = store.key(i);
      if (k && k.startsWith(prefix)) matches.push(k);
    }
  } catch {
    return [];
  }
  return matches;
}

export const storage = {
  keys: STORAGE_KEYS,
  publicCacheKey,
  getLocal: <T>(key: string): T | null => readJson<T>(key, 'local'),
  setLocal: <T>(key: string, value: T): boolean => writeJson(key, value, 'local'),
  removeLocal: (key: string): boolean => removeItem(key, 'local'),
  getSession: <T>(key: string): T | null => readJson<T>(key, 'session'),
  setSession: <T>(key: string, value: T): boolean => writeJson(key, value, 'session'),
  removeSession: (key: string): boolean => removeItem(key, 'session'),
  listLocalKeysByPrefix: (prefix: string): string[] => listKeysByPrefix(prefix, 'local'),
};
