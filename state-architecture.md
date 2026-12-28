# State & Data Architecture: `watcher-id`

Document revision: `1.0`
Feature ID: `watcher-id-v1`
Date: `2026-12-28`
Owner: Agent 17 (State + Data)
Governing specs: `constitution.md` (`v1.1`), `spec.md` (`v1.1`), `plan.md` (`v1.1`), `architecture.md` (`v1.0`)

---

## 1. Backend Mode Switch Logic

`src/services/apiClient.ts` evaluates `import.meta.env.VITE_GAS_WEB_APP_URL` at module initialization:

| Condition | Active Adapter | `isDemoMode` | Persistence Store | Auth Behavior |
| :--- | :--- | :--- | :--- | :--- |
| Non-empty trimmed URL (`https://script.google.com/...`) | `gasAdapter` | `false` | Google Sheets (`Cards`, `Links`, `AuditLog`) via Apps Script Web App | Salted SHA-256 verification on Apps Script; opaque token in `CacheService` (6h rolling TTL, 8h absolute ceiling) |
| Empty or unset | `localDemoAdapter` | `true` | Browser `localStorage` via `src/lib/storage.ts` (seeded from `src/lib/seedData.ts`) | One-click Local Demo Admin or username `skti` + any non-empty demo passphrase (zero real credentials or hashes) |

Rules:
- UI components and pages import `apiClient` / `isDemoMode` through hooks (`useAuth`, `useCards`), never importing `gasAdapter` or `localDemoAdapter` directly (`ARCH-001`).
- No `localStorage` or `sessionStorage` call exists outside `src/lib/storage.ts` (`ARCH-006`).
- No `fetch(` call exists inside `src/hooks/*`, `src/components/*`, or `src/pages/*` (`ARCH-005`).

---

## 2. State Ownership Matrix

| State Slice | Owner | Scope | Storage Key / Backing | Lifetime |
| :--- | :--- | :--- | :--- | :--- |
| Current hash route & params | `useHashRoute` | App-wide | `window.location.hash` | Navigation session |
| Admin auth session | `useAuth` | Admin routes | `storage` key `watcher-id:session` (`SessionInfo`) | Until logout, `AUTH_EXPIRED`, or 8h ceiling |
| Public card snapshot | `useCards` (`getPublicCard`) | `#/c/:slug` | In-memory + `storage` key `watcher-id:public:${slug}` | Offline fallback until next live read |
| Admin card directory list | `useCards` (`listCards`) | `#/admin` | In-memory state (refetched on mutation/retry) | Route/session |
| Single card detail + links | `useCards` (`getCard`) | `#/admin/cards/:id`, `#/admin/badge/:id` | In-memory state | Route/editor |
| Audit log entries | `useCards` (`listAuditLog`) | `#/admin/audit` | In-memory state | Route/session |
| Online / offline status | `useOnlineStatus` | App-wide | `navigator.onLine` + window events | Live browser session |
| Local Demo dataset | `localDemoAdapter` | Demo mode only | `storage` keys `watcher-id:demo:cards`, `watcher-id:demo:links`, `watcher-id:demo:audit` | Persisted until `resetDemoData()` |

---

## 3. Query & Cache Keys

| Key Pattern | Layer | Purpose | Invalidation Trigger |
| :--- | :--- | :--- | :--- |
| `watcher-id:session` | Client storage | Active `SessionInfo` (`token`, `username`, `expiresAt`, `mode`) | `logout()`, `AUTH_EXPIRED`, `AUTH_REQUIRED` |
| `watcher-id:public:${slug}` | Client storage | `{ card, cachedAt }` offline fallback for `#/c/:slug` | Overwritten on every successful live `getPublicCard(slug)` |
| `watcher-id:demo:cards` | Client storage | Local Demo `WatcherCard[]` table | `createCard`, `updateCard`, `reassignCard`, `deleteCard`, `resetDemoData` |
| `watcher-id:demo:links` | Client storage | Local Demo `WatcherLink[]` table | `saveLinks`, `reassignCard` (when `keepLinks === false`), `deleteCard`, `resetDemoData` |
| `watcher-id:demo:audit` | Client storage | Local Demo `AuditLogEntry[]` append-only table | Any mutation or demo login, `resetDemoData` |
| `auth_fail_count` / `auth_lock_until` | Apps Script `CacheService` | 5-attempt failed login lockout (`900s` / 15 min) | Successful login or TTL expiration |
| `session:${token}` | Apps Script `CacheService` | `{ username, createdAt, expiresAt }` (`21600s` rolling TTL, 8h ceiling) | `logout` or TTL/ceiling expiration |

---

## 4. Async Request Lifecycle States

Every read and mutation in `useCards` and `useAuth` models explicit states:

| State | Meaning | UI Expectation |
| :--- | :--- | :--- |
| `idle` | No request issued yet | Initial mount or post-reset |
| `loading` | Active in-flight request (`AbortController` attached) | Render layout-matched skeleton (`CLS <= 0.1`) |
| `empty` | Succeeded with `0` items (directory, links, or audit log) | Render empty-state panel with primary recovery CTA |
| `error` | Transport, timeout, lock, validation, or auth failure | Render inline alert with `error.code`, message, and `Retry` button |
| `offline` | `navigator.onLine === false` or network failure on public card | Render cached snapshot with `Offline cached view` banner + `Retry` |
| `success` | Valid `ApiEnvelope` with `ok: true` | Render data; announce toast for mutations |

### Cancellation & Race Safety
- `useCards` creates a fresh `AbortController` per read request and aborts the previous in-flight request when:
  - the route parameter (`slug` or `id`) changes,
  - the user triggers a manual `retry()`, or
  - the owning component unmounts.
- Aborted requests are silently ignored (`err.name === 'AbortError'`) and never overwrite newer state.

### Retry & Backoff Policy (`gasAdapter`)
- Timeout per attempt: `12000ms` via linked `AbortController`.
- Automatic retries: up to `2` retries with exponential backoff (`400ms`, `1000ms`, small jitter) ONLY on transient network failures or `LOCK_BUSY` / HTTP `429` / `5xx`.
- Never retry on `AUTH_REQUIRED`, `AUTH_INVALID`, `AUTH_EXPIRED`, `AUTH_LOCKED`, `VALIDATION_ERROR`, `INVALID_URL_SCHEME`, `DUPLICATE_SLUG`, `DUPLICATE_CARD_CODE`, or `NOT_FOUND`.
- Never retry when caller `AbortSignal` is already aborted.

---

## 5. CORS-Safe Google Apps Script Transport Contract

Google Apps Script Web Apps do not answer custom `OPTIONS` preflight requests.
- `GET` requests (`ping`, `getPublicCard`) carry query parameters and zero custom headers.
- `POST` requests (all auth and admin actions) use `Content-Type: text/plain;charset=utf-8` (CORS simple request), `redirect: 'follow'`, and JSON body `{ action, token, payload }`.
- `Authorization` header is **never** sent.

---

## 6. Idempotency & Concurrency Guarantees

1. **Serialized Writes**: Every mutating Apps Script handler acquires `LockService.getScriptLock().tryLock(10000)`. On failure it returns `LOCK_BUSY` without mutating any sheet. `lock.releaseLock()` executes strictly inside `finally`.
2. **Immutable Addressing**: All updates, link replacements, reassignments, and deletes locate rows by immutable `id` (UUID v4) or `slug`, never by client-supplied spreadsheet row index.
3. **Atomic Link Replacement**: `saveLinks` validates every link URL (`https:`, `http:`, `tel:`, `mailto:`) before deleting old rows for `card_id` and writing the ordered replacement batch with sequential `sort_order`.
4. **Card Reassignment Preservation**: `reassignCard` clears `watcher_name`, `patient_label`, `patient_room`, `contact_number`, `valid_from`, `valid_until`, and `notes` (plus links if `clearLinks` is requested), sets `status` to `available` (or `lent` if specified), preserves `id`, `slug`, and `card_code`, and appends `AuditLog.action = 'reassign'`.
5. **Lost Card Audit**: `updateCard` detects transitions into `status === 'lost'` and logs `AuditLog.action = 'mark_lost'`.
6. **Formula-Injection Guard**: Every untrusted string passes `sanitizeCell(value)` before `setValues()` / `appendRow()`, prefixing leading `=`, `+`, `-`, `@`, `\t`, or `\r` with `'`.
