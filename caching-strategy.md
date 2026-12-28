# Caching and Offline Strategy: `watcher-id`

Document revision: `1.0`
Feature ID: `watcher-id-v1`
Date: `2026-12-28`
Owner: Agent 18 (Caching + Offline)
Cache version: `skti-watcher-id-v1`
Governing specs: `constitution.md` (`v1.1`), `plan.md` (`v1.1`), `architecture.md` (`v1.0`), `architecture-rules.json`

---

## 1. Versioned Cache Keys

| Store | Key / Pattern | Scope | Owner | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| Service Worker Cache | `skti-watcher-id-v1` | App shell and static assets | `public/sw.js` | Precached shell, navigation fallback, `./assets/`, and `./brand/` stale-while-revalidate |
| `localStorage` | `watcher-id:public:${slug}` | Public NFC card payload | `src/lib/offlineCache.ts` via `src/lib/storage.ts` | Offline fallback for public card reads with `{ card, cachedAt }` |

Rules:
- All `localStorage` and `sessionStorage` access goes exclusively through `src/lib/storage.ts` (`ARCH-006`).
- Service Worker caches only same-origin `GET` responses with HTTP status `200` and response type `basic` or `default`.

---

## 2. Caching Policies and TTLs

| Resource | Strategy | Cache Location | TTL / Freshness | Offline Fallback |
| :--- | :--- | :--- | :--- | :--- |
| App shell precache (`./`, `./index.html`, `./brand/spmc-skti-logo.jpg`, `./manifest.webmanifest`) | Precache on `install` | `skti-watcher-id-v1` | Bound to `CACHE_NAME` version | Served from `skti-watcher-id-v1` |
| Same-origin navigation (`request.mode === 'navigate'`) | Network-first | `skti-watcher-id-v1` | Live network first, updates cached `./index.html` | Cached `./index.html` |
| Same-origin `./assets/` and `./brand/` | Stale-while-revalidate | `skti-watcher-id-v1` | Serve cached copy immediately, refresh in background | Last cached copy |
| Same-origin `./manifest.webmanifest` | Stale-while-revalidate | `skti-watcher-id-v1` | Serve cached copy immediately, refresh in background | Precached copy |
| Public card payload (`getPublicCard`) | Network-first with `localStorage` fallback | `localStorage` (`watcher-id:public:${slug}`) | Revalidated on every online read | Cached payload with `Offline cached view`, `cachedAt` timestamp, and `Retry` button |
| Non-GET requests (`POST`, `PUT`, `PATCH`, `DELETE`) | Bypass (never intercepted) | None | Always live network | Clear `Offline: reconnect to save changes` banner |
| Cross-origin Apps Script API (`script.google.com`, `script.googleusercontent.com`) | Bypass (never intercepted) | None | Always live network | Public card falls back to `localStorage` copy |

---

## 3. GitHub Pages Relative Subpath Compatibility

GitHub Pages project sites serve the app under `https://<user>.github.io/<repo>/`.
To prevent `404` errors and scope leaks across subpaths:

1. `vite.config.ts` sets `base: './'`.
2. Client registers the Service Worker with relative path and scope: `navigator.serviceWorker.register('./sw.js', { scope: './' })`.
3. `public/sw.js` resolves every precache URL, fallback URL, and path prefix strictly against `self.registration.scope`.
4. `public/sw.js` contains zero root-absolute asset paths (no leading-slash `assets`, `brand`, `sw.js`, or `index.html`).
5. `public/manifest.webmanifest` uses relative `start_url: "./"`, `scope: "./"`, and icon `src: "./brand/spmc-skti-logo.jpg"`.
6. `src/main.tsx`, `src/pages/*`, and `public/sw.js` keep hash routes (`#/c/:slug`, `#/admin/...`) untouched because navigation fallback returns `./index.html` for the same-origin subpath.

---

## 4. Privacy and Security Rules

1. Never cache admin API writes, admin reads, or session tokens in Service Worker Cache Storage.
2. Never intercept `POST` requests in `public/sw.js` (all admin reads, logins, logouts, and mutations use `POST`).
3. Never intercept cross-origin requests to `script.google.com` or `script.googleusercontent.com`.
4. Do not queue admin mutations offline. If offline, admin UI displays `Offline: reconnect to save changes`.
5. Only cache privacy-filtered public card payloads in `localStorage` (`notes` stripped, `show_*` enforced, `lost`/`inactive` fields withheld).
6. Never include plaintext passwords, hashes, salts, or tokens in `public/sw.js`, `public/manifest.webmanifest`, `public/robots.txt`, or `caching-strategy.md`.
7. `public/robots.txt` blocks all crawlers (`User-agent: *` and `Disallow: /`) to keep this private personal project non-indexable (`C8`).

---

## 5. Eviction and Automatic Cleanup

- On `install`: precaches `./`, `./index.html`, `./brand/spmc-skti-logo.jpg`, and `./manifest.webmanifest` into `skti-watcher-id-v1`, then calls `self.skipWaiting()`.
- On `activate`: enumerates `caches.keys()`, deletes every cache key not strictly equal to `CACHE_NAME`, and calls `self.clients.claim()`.
- Runtime cache entries use standard browser storage quota eviction. No unbounded cross-origin or opaque responses are stored.
- If a user clicks reset/clear in Local Demo mode or a card transitions to `lost` or `inactive`, the next online read overwrites `watcher-id:public:${slug}` so withheld fields do not remain displayed.

---

## 6. Manual Cache Bump Instructions

Perform these steps whenever breaking app-shell, asset, or service worker changes ship:

1. Open `D:\al ai\projects\watcher-id\public\sw.js`.
2. Increment the version suffix in `CACHE_NAME`, for example from `'skti-watcher-id-v1'` to `'skti-watcher-id-v2'`.
3. Update the `Cache version` line at the top of this file (`caching-strategy.md`) to match.
4. Run `npm run build` so Vite copies the updated `public/sw.js` into `dist/sw.js`.
5. Deploy `dist/` to GitHub Pages.
6. On next visit, the browser installs the new worker, activates it immediately via `skipWaiting()` and `clients.claim()`, and deletes old cache keys.

Local verification tip:
- In browser DevTools, open Application > Service Workers, confirm status is `activated and is running`, verify scope ends with the app subpath, and confirm Cache Storage shows only `skti-watcher-id-v1` (or the latest bumped key).
