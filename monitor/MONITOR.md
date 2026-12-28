# Post-Launch Monitor Status: `watcher-id`

Owner: Agent 13 (Post-Launch Monitor, compatibility child of Agent 19)
Status: `BLOCKED`
Date: 2026-12-28
Authority: `BUILD_BRIEF.md` acceptance table and Agent 19 observability handoff

## 1. Current Gate Status

Status is explicitly **`BLOCKED`**.

Blocking prerequisites:

- `B1`: Authorized live GitHub Pages URL (`https://<user>.github.io/<repo>/`) has not been deployed or provided yet.
- `B2`: Authorized live Google Apps Script Web App deployment URL (`VITE_GAS_WEB_APP_URL`) has not been deployed or provided yet.

No live network probing or post-launch uptime verification has been run.
Do not mark Agent 13 `PASS` until both URLs are authorized, deployed, and verified against every checklist item below.

## 2. Exact Post-Deploy Live Verification Checklist

Once `B1` and `B2` are supplied, execute these checks in order and record exact timestamps and results.

### Endpoint and Routing Checks
- `L1`: Request `<PAGES_URL>/` and confirm HTTP `200`, valid TLS certificate, and `<title>` renders cleanly.
- `L2`: Request `<PAGES_URL>/robots.txt` and confirm `User-agent: *` and `Disallow: /` are served.
- `L3`: Inspect `<PAGES_URL>/` HTML and confirm `<meta name="robots" content="noindex, nofollow">` is present.
- `L4`: Load `<PAGES_URL>/#/c/<test-active-slug>` directly and confirm zero `404` responses for relative assets (`./assets/*`, `./brand/spmc-skti-logo.jpg`).
- `L5`: Load `<PAGES_URL>/#/admin/login` directly and confirm `Live Google Sheet` mode is active (not `Local Demo Mode`).

### Backend Contract and Privacy Checks
- `L6`: Request `<GAS_URL>?action=ping` and confirm `{ "ok": true, "data": { "status": "ok", ... } }` returns within `2000ms` (record cold vs warm latency).
- `L7`: Request `<GAS_URL>?action=getPublicCard&slug=<test-active-slug>` and confirm `notes` is absent and every `show_* = FALSE` field is omitted.
- `L8`: Request `<GAS_URL>?action=getPublicCard&slug=<test-lost-slug>` and confirm personal fields and sub-links are withheld.
- `L9`: Send unauthenticated `POST` with `Content-Type: text/plain;charset=utf-8` and `{ "action": "listCards" }` and confirm `AUTH_REQUIRED` error envelope.
- `L10`: Confirm zero CORS preflight failures in browser DevTools Network tab on both `GET` and `POST` calls.

### Service Worker, Offline, and Security Checks
- `L11`: Confirm `./sw.js` registers cleanly with scope matching `<PAGES_URL>/` (no root-scope mismatch on project subpath).
- `L12`: Toggle browser offline after viewing `<PAGES_URL>/#/c/<test-active-slug>` and confirm cached card renders with `Offline cached view` banner and `cachedAt` timestamp.
- `L13`: Search built live JS bundle for `sktidvo`, `ADMIN_PASSWORD_HASH`, or `ADMIN_PASSWORD_SALT` and confirm zero matches.
- `L14`: Confirm zero third-party analytics, font CDN, or paid telemetry requests fire during initial load.
- `L15`: Confirm browser console has zero uncaught errors and zero React `ErrorBoundary` fallbacks.

### Rollback Readiness Confirmation
- `L16`: Record deployed Git commit SHA, GitHub Pages deployment timestamp, Apps Script version number, and current `CACHE_NAME` below.

## 3. Deployment Record (Fill Upon Release)

| Field | Value |
| :--- | :--- |
| Live GitHub Pages URL | `PENDING` |
| Live Apps Script URL | `PENDING` |
| Git Commit SHA | `PENDING` |
| Apps Script Version Number | `PENDING` |
| Active `CACHE_NAME` | `watcher-id-shell-v1` (planned) |
| Last Verified UTC | `PENDING` |
| Overall Agent 13 Verdict | `BLOCKED` |

## 4. Incident Log

| Date (UTC) | Incident | Action / Rollback Taken | Resolution |
| :--- | :--- | :--- | :--- |
| `2026-12-28` | Pre-deploy baseline | None | Awaiting authorized live URLs (`B1`, `B2`) |
