# Operational Metrics Checklist: `watcher-id`

Owner: Agent 19 (Observability)
Status: Active checklist (zero-cost manual and browser-measured telemetry)
Date: 2026-12-28
Authority: `plan.md` Sections 4, 7, and 10

## 1. Purpose

`watcher-id` runs with zero paid APM dashboards.
Operators track the five core reliability metrics below using free native tools: browser DevTools, `src/lib/logger.ts` console records, Google Apps Script `Executions`, and the Google Sheet `AuditLog` tab.

## 2. Core Operational Metrics

| ID | Metric | Target | Warning Threshold | Critical Threshold | Zero-Cost Source |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `M1` | Card tap latency (`#/c/:slug` load to interactive card) | `<= 1500ms` p95 | `1501ms` to `3000ms` | `> 3000ms` or timeout (`12000ms`) | Browser DevTools Network + `api.ping.ok` / `getPublicCard` timing |
| `M2` | Apps Script `LOCK_BUSY` count | `0` per day | `1` to `3` per day | `>= 4` per hour | Apps Script `Executions` log + `api.lock.busy` client logs |
| `M3` | Auth failure rate (`login_failed` / total login attempts) | `< 5%` | `5%` to `20%` | `> 20%` or any `AUTH_LOCKED` event | Google Sheet `AuditLog` tab (`login_success` vs `login_failed`) |
| `M4` | Offline public cache hit rate | `>= 80%` during offline reads | `50%` to `79%` offline | `< 50%` or missing `cachedAt` banner | Client `cache.public.hit` vs `cache.public.miss` debug logs |
| `M5` | Service worker version skew | `0` stale clients after reload | Stale `CACHE_NAME` present on 1 device after reload | Old shell fails to load new hashed assets | DevTools Application > Service Workers + Cache Storage keys |

## 3. Metric Inspection Procedure

### `M1`: Card Tap Latency
- Open `#/c/:slug` on a mobile device or Chromium DevTools `390x844` throttling (`Slow 4G`).
- Measure `getPublicCard` request duration from send to JSON parse completion.
- Confirm skeleton placeholder appears immediately while waiting (`CLS <= 0.1`).
- Record cold-start Apps Script latency separately from warm latency (Apps Script cold starts commonly add `600ms` to `1500ms`).
- Action on breach: verify Google Sheet row count is compact, confirm `getPublicCard` reads only needed tabs, and verify no duplicate fetches fire on mount.

### `M2`: Apps Script `LOCK_BUSY` Count
- Open Apps Script editor > `Executions`.
- Filter by `doPost` and search log output for `LOCK_BUSY`.
- Confirm every write action uses `LockService.getScriptLock().tryLock(10000)` with `lock.releaseLock()` inside `finally`.
- Action on breach: verify no long-running manual edits or spreadsheet triggers hold script locks during clinic peak hours.

### `M3`: Auth Failure Rate
- Open the Google Sheet `AuditLog` tab.
- Filter `action` column for `login_success` and `login_failed` over the past 7 days.
- Confirm repeated failures trigger `AUTH_LOCKED` after 5 consecutive attempts for `300` seconds.
- Action on breach: rotate admin password using `setAdminPassword(password)` in Apps Script and verify no stale browser autofill is submitting an old password.

### `M4`: Offline Public Cache Hit Rate
- Open DevTools > Application > Local Storage and check keys prefixed with `watcher-id:public:`.
- Toggle DevTools Network to `Offline` and reload a previously visited `#/c/:slug`.
- Verify cached card renders immediately with the `Offline cached view` banner and exact `cachedAt` timestamp.
- Action on breach: inspect `src/lib/offlineCache.ts` for storage quota errors or blocked private-browsing storage.

### `M5`: Service Worker Version Skew
- Open DevTools > Application > Service Workers and Cache Storage.
- Confirm active worker script matches `./sw.js` with scope ending in the app base path.
- Confirm Cache Storage contains only the current `CACHE_NAME` (for example `watcher-id-shell-v1`).
- Confirm old cache keys are purged during the Service Worker `activate` event.
- Action on breach: bump `CACHE_NAME` in `public/sw.js` and redeploy GitHub Pages.

## 4. Weekly Review Checklist

- `W1`: Verify `Test Connection` ping in admin footer returns `ok` under `2000ms`.
- `W2`: Confirm zero unexpected `INTERNAL_ERROR` entries in Apps Script `Executions`.
- `W3`: Confirm `AuditLog` contains only expected `skti` admin actions and zero sensitive patient strings.
- `W4`: Confirm `public/sw.js` cache key matches the latest deployed release tag.
- `W5`: Confirm zero third-party analytics or paid telemetry requests appear in browser Network tab.
