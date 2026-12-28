import { useCallback, useEffect, useState } from 'react';

export type AppRoute =
  | { name: 'public-card'; slug: string }
  | { name: 'admin-login'; next?: string }
  | { name: 'admin-directory' }
  | { name: 'admin-card-new' }
  | { name: 'admin-card-edit'; id: string }
  | { name: 'admin-badge'; id: string }
  | { name: 'admin-audit' }
  | { name: 'unknown'; rawPath: string };

export function parseHashRoute(hash: string): AppRoute {
  const cleaned = (hash || '').replace(/^#/, '');
  const [rawPath, rawQuery = ''] = cleaned.split('?');
  const withLeadingSlash = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const path = withLeadingSlash.length > 1 ? withLeadingSlash.replace(/\/+$/, '') : withLeadingSlash;
  const query = new URLSearchParams(rawQuery);

  if (path === '/' || path === '') {
    return { name: 'admin-directory' };
  }

  if (path === '/c') {
    return { name: 'unknown', rawPath: path };
  }

  if (path.startsWith('/c/')) {
    const slug = decodeURIComponent(path.slice('/c/'.length)).split('/')[0].trim().toLowerCase();
    if (slug) {
      return { name: 'public-card', slug };
    }
    return { name: 'unknown', rawPath: path };
  }

  if (path === '/admin/login') {
    const next = query.get('next') ?? undefined;
    return { name: 'admin-login', next };
  }

  if (path === '/admin') {
    return { name: 'admin-directory' };
  }

  if (path === '/admin/cards/new') {
    return { name: 'admin-card-new' };
  }

  if (path.startsWith('/admin/cards/')) {
    const id = decodeURIComponent(path.slice('/admin/cards/'.length)).split('/')[0].trim();
    if (id) {
      return { name: 'admin-card-edit', id };
    }
    return { name: 'unknown', rawPath: path };
  }

  if (path.startsWith('/admin/badge/')) {
    const id = decodeURIComponent(path.slice('/admin/badge/'.length)).split('/')[0].trim();
    if (id) {
      return { name: 'admin-badge', id };
    }
    return { name: 'unknown', rawPath: path };
  }

  if (path === '/admin/audit') {
    return { name: 'admin-audit' };
  }

  return { name: 'unknown', rawPath: path };
}

export function navigateTo(hashPath: string, replace = false): void {
  const target = hashPath.startsWith('#') ? hashPath : `#${hashPath}`;
  if (typeof window === 'undefined') return;
  if (replace) {
    window.location.replace(target);
  } else {
    window.location.hash = target;
  }
}

export function useHashRoute() {
  const [hash, setHash] = useState<string>(() =>
    typeof window === 'undefined' ? '' : window.location.hash
  );

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const route = parseHashRoute(hash);

  const navigate = useCallback((path: string, replace = false) => {
    navigateTo(path, replace);
  }, []);

  return { route, hash, navigate };
}
