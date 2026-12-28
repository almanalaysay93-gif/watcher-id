# Technical Plan: `watcher-id`

Document revision: `1.1`
Feature ID: `watcher-id-v1`
Date: `2026-12-28`
Planning mode: `Mode: Buildme Markdown adapter; native Spec Kit not run`
Author: Agent 21 (Markdown Planner / Author)

---

## 1. Architecture Overview

`watcher-id` is a static React single-page application deployed on GitHub Pages that communicates with a user-owned Google Apps Script Web App backed by Google Sheets.
When `VITE_GAS_WEB_APP_URL` is unset, the client switches to a clearly labeled Local Demo adapter stored in browser `localStorage` so builds, unit tests, and visual QA execute without external cloud credentials.

```
[Physical NFC Tag / Printed QR]
        |
        v  (https://<host>/<repo>/#/c/:slug)
[GitHub Pages Static SPA (Vite + React + TS + Tailwind)]
   |-- Public View (#/c/:slug) --------+
   |-- Admin Login (#/admin/login)     |
   |-- Admin Directory (#/admin)       |--> [DataAdapter Interface]
   |-- Card Editor (#/admin/cards/:id) |       |-- AppsScriptAdapter (VITE_GAS_WEB_APP_URL set)
   |-- Audit Log (#/admin/audit) ------+       |       |
   |-- Service Worker (public/sw.js)           |       v (CORS-safe GET / text/plain POST)
   +-- Public Cache (localStorage)             |   [Google Apps Script Web App (Code.gs)]
                                               |       |-- PropertiesService (salted SHA-256 hash)
                                               |       |-- CacheService (6h rolling / 8h max tokens + throttle)
                                               |       |-- LockService (serialized sheet writes)
                                               |       +-- Google Sheet (Cards, Links, AuditLog)
                                               |
                                               +-- LocalDemoAdapter (VITE_GAS_WEB_APP_URL unset)
                                                       +-- localStorage (seeded SKTI dataset)
```

---

## 2. Planned Repository Folder Tree

```text
watcher-id/
├── public/
│   ├── brand/
│   │   └── spmc-skti-logo.jpg          # Existing institutional seal
│   ├── robots.txt                      # User-agent: * / Disallow: /
│   └── sw.js                           # Versioned app-shell Service Worker
├── google-apps-script/
│   ├── Code.gs                         # Complete Apps Script Web App backend
│   └── SETUP.md                        # Step-by-step Sheet + PropertiesService deploy guide
├── src/
│   ├── main.tsx                        # React mount + relative ./sw.js registration ({ scope: './' })
│   ├── App.tsx                         # Hash router, ErrorBoundary, Toast/Motion providers
│   ├── index.css                       # Tailwind CSS v4 (@tailwindcss/vite), SPMC SKTI tokens, print CSS, motion keyframes
│   ├── types/
│   │   └── watcher.ts                  # Card, SubLink, AuditLogEntry, PublicCardView, ApiResponse types
│   ├── lib/
│   │   ├── config.ts                   # Env flags (VITE_GAS_WEB_APP_URL, mode detection)
│   │   ├── validation.ts               # Zod schemas, URL allowlist, slug rules, formula-injection guard
│   │   ├── privacy.ts                  # Public card projection (strips notes, respects show_* and status)
│   │   ├── qrExport.ts                 # SVG serialization, data-URI emblem + 1024px PNG canvas export
│   │   ├── offlineCache.ts             # localStorage public card cache, relative SW registration, online/offline hook
│   │   ├── logger.ts                   # Redacted structured client logger
│   │   └── reducedMotion.ts            # prefers-reduced-motion hook
│   ├── services/
│   │   ├── adapter.ts                  # DataAdapter interface + factory
│   │   ├── appsScriptAdapter.ts        # Fetch client with text/plain CORS-safe POST + 12s timeout
│   │   ├── localDemoAdapter.ts         # Seeded localStorage adapter with demo auth + audit log
│   │   ├── demoSeed.ts                 # Realistic SPMC SKTI reusable card fixture records
│   │   └── sessionStore.ts             # sessionStorage token management + expiry event emitter
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AdminShell.tsx          # Header, nav, Demo Mode banner, Sign Out, Reset Demo
│   │   │   ├── PublicHeader.tsx        # Compact clinical SPMC SKTI no-photo header
│   │   │   └── ErrorBoundary.tsx       # Root crash fallback with recovery action
│   │   ├── cards/
│   │   │   ├── StatusPill.tsx          # High-contrast status badge (Available, Assigned, Inactive, Lost)
│   │   │   ├── PublicCardSurface.tsx   # Reusable no-photo card renderer (used by Public View + Live Preview)
│   │   │   ├── SubLinkListEditor.tsx   # Add, edit, toggle, delete, Up/Down reorder sub-links
│   │   │   ├── ReassignCardModal.tsx   # #9E1418 confirmation dialog for Clear / Reassign Card
│   │   │   └── QrCodeModal.tsx         # QRCodeSVG, brand toggles, SVG/PNG download, Print Badge trigger
│   │   ├── print/
│   │   │   └── PrintableBadge.tsx      # @media print clinical badge sheet
│   │   └── ui/
│   │       ├── Modal.tsx               # Focus-trapped accessible modal with Escape dismissal
│   │       ├── Skeletons.tsx           # Layout-matched loading skeletons (CLS <= 0.1)
│   │       └── ToastRegion.tsx         # Accessible aria-live status announcements
│   └── pages/
│       ├── PublicCardPage.tsx          # #/c/:slug
│       ├── AdminLoginPage.tsx          # #/admin/login
│       ├── AdminDirectoryPage.tsx      # #/admin
│       ├── AdminCardEditorPage.tsx     # #/admin/cards/new and #/admin/cards/:id
│       └── AdminAuditLogPage.tsx       # #/admin/audit
├── tests/
│   ├── validation.test.ts              # URL allowlist, slug validation, formula-injection tests
│   ├── privacy.test.ts                 # notes stripping, show_* filtering, lost/inactive withholding
│   ├── localDemoAdapter.test.ts        # CRUD, auth, Clear/Reassign immutability, AuditLog tests
│   ├── offlineCache.test.ts            # Public cache read/write/expiry and fallback tests
│   └── qrExport.test.ts                # SVG serializer and filename sanitization tests
├── index.html                          # lang="en", noindex/nofollow, title, root mount
├── package.json
├── tsconfig.json
├── vite.config.ts                      # base: './', @tailwindcss/vite (Tailwind CSS v4), Vitest config
└── .buildme/qa/                        # browser-qa.mjs screenshots and reports
```

---

## 3. Exact Google Sheet Schema

The Google Sheet contains three tabs with header rows locked at Row 1.
Apps Script validates headers on startup and initializes missing tabs cleanly via `initializeSpreadsheet()`.

### Tab 1: `Cards`

| Column | Type | Required | Default | Public Exposure Rule | Validation / Constraint |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `string` (UUID v4) | Yes | Generated on create | Never required in UI, internal key | Immutable after creation |
| `slug` | `string` | Yes | Admin input (lowercased) | Public route key (`#/c/:slug`) | Unique, `/^[a-z0-9][a-z0-9-]{2,47}$/`, immutable |
| `card_code` | `string` | Yes | Admin input (e.g. `SKTI-W-001`) | Always shown on public card | Unique, 2 to 32 chars, formula-sanitized |
| `title` | `string` | Yes | Admin input | Always shown on active/available card | 2 to 80 chars, formula-sanitized |
| `watcher_name` | `string` | No | `""` | Shown only when `show_watcher_name=TRUE` and card not `lost`/`inactive` | Max 80 chars, formula-sanitized |
| `patient_label` | `string` | No | `""` | Shown only when `show_patient_label=TRUE` and card not `lost`/`inactive` | Max 80 chars, formula-sanitized |
| `patient_room` | `string` | No | `""` | Shown only when `show_patient_room=TRUE` and card not `lost`/`inactive` | Max 40 chars, formula-sanitized |
| `ward_unit` | `string` | No | `""` | Shown only when `show_ward_unit=TRUE` and card not `lost`/`inactive` | Max 60 chars, formula-sanitized |
| `contact_number` | `string` | No | `""` | Shown only when `show_contact=TRUE` and card not `lost`/`inactive` | Max 32 chars, formula-sanitized |
| `status` | `enum` | Yes | `"available"` | Always shown as status pill | One of `available`, `assigned`, `inactive`, `lost` |
| `valid_from` | `string` (`YYYY-MM-DD`) | No | `""` | Shown only when `show_valid_dates=TRUE` and card not `lost`/`inactive` | Empty or ISO date `YYYY-MM-DD` |
| `valid_until` | `string` (`YYYY-MM-DD`) | No | `""` | Shown only when `show_valid_dates=TRUE` and card not `lost`/`inactive` | Empty or ISO date `>= valid_from` |
| `notes` | `string` | No | `""` | **Strictly internal, never public** | Max 500 chars, formula-sanitized |
| `show_watcher_name` | `boolean` | Yes | `TRUE` | Controls public `watcher_name` visibility | Stored as `TRUE` or `FALSE` |
| `show_patient_label` | `boolean` | Yes | `FALSE` | Controls public `patient_label` visibility | Privacy default `FALSE` |
| `show_patient_room` | `boolean` | Yes | `FALSE` | Controls public `patient_room` visibility | Privacy default `FALSE` |
| `show_ward_unit` | `boolean` | Yes | `TRUE` | Controls public `ward_unit` visibility | Stored as `TRUE` or `FALSE` |
| `show_contact` | `boolean` | Yes | `FALSE` | Controls public `contact_number` visibility | Privacy default `FALSE` |
| `show_valid_dates` | `boolean` | Yes | `TRUE` | Controls public `valid_from`/`valid_until` visibility | Stored as `TRUE` or `FALSE` |
| `updated_at` | `string` (ISO 8601 UTC) | Yes | Server timestamp | Shown as `Last updated` footer | Generated server-side on every mutation |

### Tab 2: `Links`

| Column | Type | Required | Default | Public Exposure Rule | Validation / Constraint |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `string` (UUID v4) | Yes | Generated on create | Public key for React list | Immutable |
| `card_id` | `string` (UUID v4) | Yes | Foreign key to `Cards.id` | Internal join key | Must match existing `Cards.id` |
| `label` | `string` | Yes | Admin input | Shown on button when `is_enabled=TRUE` | 1 to 60 chars, formula-sanitized |
| `url` | `string` | Yes | Admin input | Button `href` when `is_enabled=TRUE` | Must start with `https:`, `http:`, `tel:`, or `mailto:`, max 512 chars |
| `category` | `enum` | Yes | `"general"` | Subtle clinical category icon/tag | One of `general`, `instructions`, `contact`, `forms`, `emergency` |
| `sort_order` | `integer` | Yes | `0` | Ascending display order | Non-negative integer (`0, 1, 2, ...`) |
| `is_enabled` | `boolean` | Yes | `TRUE` | Hidden from public view when `FALSE` | Stored as `TRUE` or `FALSE` |
| `updated_at` | `string` (ISO 8601 UTC) | Yes | Server timestamp | Internal metadata | Generated server-side |

### Tab 3: `AuditLog`

| Column | Type | Required | Default | Public Exposure Rule | Validation / Constraint |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `string` (UUID v4) | Yes | Generated on append | Admin only | Immutable |
| `timestamp` | `string` (ISO 8601 UTC) | Yes | Server UTC timestamp | Admin only | Server generated |
| `card_id` | `string` | No | `""` (for auth events) | Admin only | `Cards.id` or `""` |
| `action` | `enum` | Yes | Action code | Admin only | `create_card`, `update_card`, `reassign_card`, `mark_lost`, `update_links`, `delete_card`, `login_success`, `login_failed` |
| `summary` | `string` | Yes | Short non-sensitive text | Admin only | Max 160 chars, formula-sanitized, zero secrets |
| `actor` | `string` | Yes | `"skti"` | Admin only | Admin username |

---

## 4. Google Apps Script Web App API Contract (`google-apps-script/Code.gs`)

### 4.1 CORS and Preflight Avoidance (Critical Apps Script Constraint)
Google Apps Script Web Apps do not support custom `OPTIONS` CORS preflight responses.
Sending `Content-Type: application/json` or a custom `Authorization` header from GitHub Pages triggers a browser CORS preflight that Apps Script rejects.
Therefore, the client and Apps Script enforce this transport contract:
1. Public read calls use standard `GET` requests with query parameters and zero custom headers (`fetch(url, { method: 'GET', redirect: 'follow' })`).
2. All admin read, auth, and write calls use `POST` with `Content-Type: text/plain;charset=utf-8` (a CORS simple request that skips `OPTIONS` preflight) and pass `{ action, token, payload }` inside the JSON-encoded text body.
3. Apps Script parses `JSON.parse(e.postData.contents)` and returns `ContentService.createTextOutput(JSON.stringify(envelope)).setMimeType(ContentService.MimeType.JSON)`.
4. Client always passes `redirect: 'follow'` because Google Apps Script responds with a `302` redirect to `script.googleusercontent.com`.

### 4.2 Response Envelope Contract
Success:
```json
{ "ok": true, "data": { } }
```
Error:
```json
{ "ok": false, "error": { "code": "ERROR_CODE", "message": "Human readable message" } }
```
Standard error codes: `INVALID_REQUEST`, `AUTH_REQUIRED`, `AUTH_INVALID`, `AUTH_EXPIRED`, `AUTH_LOCKED`, `NOT_FOUND`, `DUPLICATE_SLUG`, `DUPLICATE_CARD_CODE`, `INVALID_URL_SCHEME`, `VALIDATION_ERROR`, `LOCK_BUSY`, `INTERNAL_ERROR`.

### 4.3 Endpoint and Action Matrix

| Method | Action | Auth Required | Lock Required | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `ping` | No | No | Health check returning `{ status: "ok", timestamp }` |
| `GET` | `getPublicCard` (`&slug=...`) | No | No | Returns privacy-filtered public card plus enabled sorted links |
| `POST` | `login` | No (throttled) | No | Verifies username and salted SHA-256 hash, issues expiring opaque token (6h rolling, 8h max) |
| `POST` | `logout` | Yes | No | Deletes token from `CacheService` |
| `POST` | `verifySession` | Yes | No | Confirms token validity and returns `{ username, expiresAt }` |
| `POST` | `listCards` | Yes | No | Returns all full `Cards` rows with link counts |
| `POST` | `getCardAdmin` | Yes | No | Returns full card record plus all associated `Links` rows |
| `POST` | `createCard` | Yes | Yes | Validates uniqueness, writes new `Cards` row + `AuditLog` |
| `POST` | `updateCard` | Yes | Yes | Updates mutable fields (preserves `id`, `slug`). Writes `AuditLog` action `mark_lost` when `status` transitions to `lost`, otherwise `update_card` |
| `POST` | `reassignCard` | Yes | Yes | Clears personal assignment fields, optionally clears links, sets `available`, writes `AuditLog` |
| `POST` | `deleteCard` | Yes | Yes | Deletes card and child links by `id`, writes `AuditLog` |
| `POST` | `saveLinks` | Yes | Yes | Replaces all `Links` rows for a `card_id` atomically under lock, writes `AuditLog` |
| `POST` | `listAuditLog` | Yes | No | Returns most recent 200 `AuditLog` rows in reverse chronological order |

### 4.4 Authentication, Hashing, and Lock Strategy
- `PropertiesService.getScriptProperties()` keys:
  - `ADMIN_USERNAME` (default `"skti"`)
  - `ADMIN_PASSWORD_SALT` (32-byte random hex string generated during setup)
  - `ADMIN_PASSWORD_HASH` (hex SHA-256 of `${salt}:${password}` iterated 1,000 times via `Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, ...)` for deterministic Apps Script runtime performance)
- Constant-time string comparison function compares computed hex digest against stored digest byte by byte.
- Setup and rotation helper `setAdminPassword(password)` initializes or rotates `ADMIN_PASSWORD_SALT` and `ADMIN_PASSWORD_HASH`, logs an explicit security warning if password length is below 12 characters or equals `sktidvo`, and instructs the admin to replace weak passwords immediately.
- Local Demo Mode Auth Contract (strictly preserving `C1` when `VITE_GAS_WEB_APP_URL` is unset):
  - `LocalDemoAdapter.login()` never embeds, compares, hashes, or hints `sktidvo` anywhere in client source or bundle.
  - `#/admin/login` displays an unmistakable `Local Demo Mode` notice and provides a primary one-click `Enter Local Demo Admin` button (and accepts username `skti` with any non-empty demo passphrase when using the form).
  - Demo sessions store `mode: 'demo'` in `sessionStorage` and display a persistent `Local Demo Mode` banner in `AdminShell` so local testing can never be mistaken for production authentication.
- Failed login throttle: `CacheService.getScriptCache()` tracks key `auth_fail_count`.
Five consecutive failures trigger a `300`-second lockout returning `AUTH_LOCKED`.
- Session tokens: `Utilities.getUuid() + Utilities.getUuid()` hashed with SHA-256 produces an opaque 64-character hex token stored in `CacheService.getScriptCache()` for `21600` seconds (6 hours, the Google Apps Script `CacheService` maximum entry lifetime).
  Each authenticated admin action renews the `CacheService` window up to an absolute 8-hour expiration timestamp (`expiresAt`) stored inside the cached session payload.
- Concurrency: every write handler executes:
  ```javascript
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return jsonError('LOCK_BUSY', 'Another update is in progress. Try again.');
  }
  try {
    // read, validate, write, SpreadsheetApp.flush()
  } finally {
    lock.releaseLock();
  }
  ```
- Formula-injection sanitization helper `sanitizeCellForSheet(value)`:
  ```javascript
  function sanitizeCellForSheet(value) {
    if (typeof value !== 'string') return value;
    const trimmed = value.replace(/\r\n/g, '\n');
    if (/^[=+\-@\t\r]/.test(trimmed)) {
      return "'" + trimmed;
    }
    return trimmed;
  }
  ```

---

## 5. QR Code Export and Printable Badge Pipeline

1. Live render uses `qrcode.react` `<QRCodeSVG>` encoding `${window.location.origin}${window.location.pathname}#/c/${card.slug}`.
2. QR matrix defaults to `#121A4A` (Deep Navy) with an option for `#1A6B78` (Deep Teal), pure `#FFFFFF` background, `includeMargin={true}`, and `level="H"` (30% error correction).
3. Optional centered emblem toggle overlays the SPMC SKTI logo (`./brand/spmc-skti-logo.jpg`) via `imageSettings={{ src: logoDataUri, height: 40, width: 40, excavate: true }}`.
4. To prevent tainted-canvas security errors during PNG export, `qrExport.ts` fetches `./brand/spmc-skti-logo.jpg` once and converts it to a base64 data URI before rendering into the export SVG and drawing onto a `1024x1024` offscreen `<canvas>`.
5. `Download SVG` serializes the rendered SVG node via `XMLSerializer` with an explicit `xmlns="http://www.w3.org/2000/svg"` header and downloads `skti-qr-${card.slug}.svg`.
6. `Download PNG` renders the serialized SVG onto a `1024x1024` canvas with a `#FFFFFF` background fill and triggers `canvas.toBlob` download as `skti-qr-${card.slug}.png`.
7. `Print Badge` renders `<PrintableBadge />` inside a dedicated `@media print` container (`85.6mm x 54mm` CR80 vertical or crisp half-page clinical card with SPMC SKTI seal, `card_code`, card title, QR code, and permanent NFC URL) and invokes `window.print()`.

---

## 6. Premium Motion Choreography Plan (Agent 5)

Motion direction is **animated and premium** within a calm clinical aesthetic.
Every animation uses GPU-composited `transform` and `opacity` only.

| Element / Moment | Choreography | Duration and Easing | `prefers-reduced-motion: reduce` Fallback |
| :--- | :--- | :--- | :--- |
| Public NFC card mount | Soft teal NFC pulse halo radiates once behind the SPMC SKTI seal (`scale(0.92 -> 1.18)`, `opacity(0.45 -> 0)`) as the card settles upward (`translateY(10px -> 0)`, `opacity(0 -> 1)`). | `420ms cubic-bezier(0.22, 1, 0.36, 1)` | Immediate `opacity: 1`, halo disabled |
| Public sub-link stack | Sequential stagger (`45ms` per link, capped at `270ms` total) lifting each button `8px` into place. | `280ms cubic-bezier(0.22, 1, 0.36, 1)` | Instant render, zero stagger |
| Clinical header sheen | Subtle diagonal light sheen sweeps once across the active card header band (`translateX(-100% -> 100%)`, `opacity: 0.14`). | `900ms ease-out`, single pass | Disabled |
| Admin directory cards/rows | Staggered entrance on initial load (`30ms` step, capped at `240ms`), instant swap on search typing so filtering never lags. | `240ms cubic-bezier(0.22, 1, 0.36, 1)` | Instant render |
| Button and chip press | Spring micro-interaction (`scale(0.98)` active press, crisp return) plus subtle `translateY(-1px)` hover elevation on desktop pointer devices. | `160ms cubic-bezier(0.34, 1.56, 0.64, 1)` | No scale transform, color shift only |
| QR and confirmation modals | Backdrop fades (`opacity 0 -> 1`) while dialog scales cleanly (`scale(0.96 -> 1)`, `translateY(8px -> 0)`). | `220ms cubic-bezier(0.22, 1, 0.36, 1)` | Instant open/close |
| Toast announcements | Slides smoothly from bottom/top edge (`translateY(12px -> 0)`, `opacity 0 -> 1`). | `200ms ease-out` | Instant appear/disappear |

---

## 7. Offline and Service Worker Strategy (Agent 18)

1. `public/sw.js` declares `const CACHE_NAME = 'watcher-id-shell-v1';`.
2. Client registers the Service Worker using a relative path and scope so GitHub Pages project subpaths (`https://<user>.github.io/<repo>/`) work without 404 errors: `navigator.serviceWorker.register('./sw.js', { scope: './' })`.
3. Inside `public/sw.js`, resolve every precache and runtime path against `self.registration.scope` (never root-absolute `/assets/*`, `/brand/*`, or `/index.html`):
   - Precache URLs resolved from `self.registration.scope`: `./`, `./index.html`, and `./brand/spmc-skti-logo.jpg`, then call `self.skipWaiting()`.
4. On `activate`, purge any cache keys not equal to `CACHE_NAME` and call `self.clients.claim()`.
5. Fetch routing (relative to `const scopePath = new URL(self.registration.scope).pathname`):
   - Never intercept `POST` requests or cross-origin Google Apps Script requests (`script.google.com`, `script.googleusercontent.com`).
   - Same-origin static assets whose `url.pathname` starts with `${scopePath}assets/` or `${scopePath}brand/` use Cache-First with background cache fill.
   - Same-origin HTML navigations under `scopePath` use Network-First with cache fallback to `new URL('./index.html', self.registration.scope)`.
6. Public card payload caching lives in `src/lib/offlineCache.ts` using `localStorage` keys `watcher-id:public:${slug}` storing `{ card, cachedAt }`.
7. When `PublicCardPage` encounters a network failure or `navigator.onLine === false`, it reads the cached entry, displays the card immediately, and renders a high-contrast `Offline cached view` banner showing the exact `cachedAt` timestamp and a `Retry` button.
8. Admin mutations are never queued offline to prevent silent spreadsheet conflicts.
   Offline admin edits display a clear `Offline: reconnect to save changes` banner.

---

## 8. Complete 14 UX Laws Mapping

Every one of the 14 required UX laws maps directly to concrete UI structures in `watcher-id` and will be audited by Agent 4 in `UX_LAWS_AUDIT.md`:

| # | UX Law | Concrete Application in `watcher-id` |
| :--- | :--- | :--- |
| 1 | **Hick's Law** | Limit top-level admin navigation to 3 destinations (`Cards`, `New Card`, `Audit Log`) and limit public view actions strictly to the enabled sub-links so watchers and admins decide without option overload. |
| 2 | **Fitts's Law** | Give every public mobile sub-link a full-width `>= 48px` tap target with generous spacing, and place high-frequency admin actions (`Copy NFC URL`, `QR Code`, `Edit`, `Save Changes`) in prominent, easily reachable `>= 44px` hit areas. |
| 3 | **Jakob's Law** | Follow familiar link-in-bio vertical stacking on `#/c/:slug` (like Linktree/Blinq) and standard search-plus-filter-plus-row-action patterns on `#/admin` so hospital staff need zero training. |
| 4 | **Miller's Law** | Group card editor controls into 4 concise logical sections (Hardware Identity, Watcher Assignment, Privacy Visibility, Sub-Links) with 3 to 6 fields per section instead of one flat 20-field form. |
| 5 | **Doherty Threshold** | Keep client-side search, filter chips, live public preview updates, and toggle changes under `100ms` (well below `400ms`), and render structured skeletons immediately on network reads. |
| 6 | **Peak-End Rule** | Create a crisp clinical peak moment when tapping a pass (SPMC SKTI seal + subtle NFC halo) and clear, reassuring completion states at the end of admin flows (`Saved to SKTI Sheet`, `Card cleared and ready for next watcher`, `QR PNG downloaded`). |
| 7 | **Aesthetic-Usability Effect** | Use the authentic SPMC SKTI light clinical palette (`#1A6B78`, `#3B6E4C`, `#121A4A`, `#F4F7F7`), balanced whitespace, crisp tabular monospace card codes, and purposeful no-photo typography so staff trust the pass immediately. |
| 8 | **Von Restorff Effect** | Make the primary CTA (`New Card` / `Save Changes` in `#1A6B78`) and critical destructive or lost states (`#9E1418` Renal Crimson) visually distinct against neutral white and clinical mist surfaces. |
| 9 | **Law of Proximity** | Place `Copy NFC URL` and `QR Code` directly beside the card slug/code, and pair each profile input directly with its corresponding public-visibility toggle or helper text. |
| 10 | **Law of Similarity** | Use consistent pill geometry for all four card statuses (`Available`, `Assigned`, `Inactive`, `Lost`), identical row button styling across directory items, and uniform button chrome for all public sub-links. |
| 11 | **Law of Common Region** | Enclose distinct functional groups (directory metrics bar, each card tile, editor field sections, live public preview frame, QR download panel) inside crisp `#FFFFFF` cards bordered by `#D8E4E6` / `#B5D1B8`. |
| 12 | **Law of Continuity** | Align directory columns, editor form labels, and the public sub-link stack along strong vertical axes so eyes scan downward from institutional seal to card code, title, status, and links without visual zig-zags. |
| 13 | **Law of Prägnanz (Simplicity)** | Remove photo placeholders, marketing chrome, analytics clutter, and decorative noise so every element serves pass identification, safe reuse, or QR distribution. |
| 14 | **Zeigarnik / Goal-Gradient Effect** | Display clear unsaved-change indicators on the editor save bar, show visible privacy exposure summary (`3 of 6 fields public`), and confirm step completion during `Clear / Reassign Card` so admins always know whether a pass is finished and ready to lend. |

---

## 9. Security 20-Check Audit Scope (Agent 16)

Agent 16 will verify all 20 controls in `security-audit.md` (any `FAIL` blocks release):

1. Zero plaintext admin password in `src/` or `dist/`.
2. Zero password hashes, salts, or signing secrets in `src/` or `dist/`.
3. Salted SHA-256 hash verification in `Code.gs` using `PropertiesService`.
4. Constant-time digest comparison in `Code.gs`.
5. Weak initial password warning (`sktidvo`) present in `Code.gs` and `SETUP.md`.
6. Opaque expiring session tokens stored in `CacheService` and validated on every admin action.
7. Failed-login rate limiting / lockout implemented in `Code.gs`.
8. Public `getPublicCard` strips internal `notes` unconditionally on server.
9. Public `getPublicCard` enforces all six `show_*` visibility flags on server.
10. Public `getPublicCard` withholds personal fields and sub-links when card status is `lost` or `inactive`.
11. Strict URL scheme allowlist (`https:`, `http:`, `tel:`, `mailto:`) enforced on both client and `Code.gs`.
12. `javascript:`, `data:`, `vbscript:`, and `file:` URLs rejected with automated test proof.
13. Google Sheets formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r` prefixed with `'`) enforced in `Code.gs` and tested.
14. `LockService.getScriptLock().tryLock(10000)` returning `LOCK_BUSY` on `false`, with `try/finally` calling `lock.releaseLock()` only after acquisition on every write action in `Code.gs`.
15. Rows addressed strictly by immutable `id`/`slug`, never client-supplied row indices.
16. External links include `rel="noopener noreferrer"`.
17. Zero `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function` sinks in `src/`.
18. Client logger redacts tokens, passwords, and sensitive patient fields.
19. `index.html` emits `noindex, nofollow` and `robots.txt` sets `Disallow: /`.
20. Dependency audit (`npm audit` or manifest review) confirms zero high/critical known vulnerabilities in production runtime dependencies.

---

## 10. Observability and Rollback Plan (Agent 19)

- Client structured logger (`src/lib/logger.ts`) writes level-tagged JSON entries in development and minimal safe warnings/errors in production while redacting keys matching `token`, `password`, `secret`, `contact_number`, and `patient_label`.
- Root `<ErrorBoundary>` catches unhandled React render exceptions and offers a one-click `Reload Application` recovery action.
- Admin footer includes a non-intrusive backend connection status pill (`Live Google Sheet` vs `Local Demo Mode`) with a manual `Test Connection` ping action.
- Rollback strategy:
  - GitHub Pages: redeploy previous git tag/commit via `npm run build` and GitHub Pages branch/artifact rollback.
  - Google Apps Script: switch Web App deployment back to the previous numbered Apps Script version inside Apps Script Deployments without modifying spreadsheet data.
  - Service Worker: bump `CACHE_NAME` to invalidate stale static shells cleanly.

---

## 11. Testing and Verification Plan

1. Type check: `npx tsc --noEmit` must exit `0`.
2. Unit and adapter tests (`npx vitest run`):
   - `tests/validation.test.ts`: URL allowlist, slug regex, formula-injection guard, date order validation.
   - `tests/privacy.test.ts`: `notes` stripping, default hidden toggles, `lost`/`inactive` field and link withholding.
   - `tests/localDemoAdapter.test.ts`: admin login/logout, create/edit card, sub-link reorder, `Clear / Reassign Card` immutability (`id`, `slug`, `card_code`), `AuditLog` append.
   - `tests/offlineCache.test.ts`: cache save/read/fallback behavior.
   - `tests/qrExport.test.ts`: SVG output validity and safe download filenames.
3. Production build: `npm run build` must succeed with `base: './'` and zero missing assets.
4. Browser QA: `browser-qa.mjs` run against built static preview at `1440x900` and `390x844` covering Public NFC view, Lost card view, Admin Login, Admin Directory, Card Editor, and QR Modal, verifying zero console errors, zero uncaught page errors, and zero horizontal overflow.

---

## 12. Constitutional Compliance Matrix

| Principle | Plan Section(s) | Verification Owner |
| :--- | :--- | :--- |
| `C1` Zero plaintext credentials | Sections 4.4, 9 | Agent 16, Agent 17 |
| `C2` Public privacy by default | Sections 3, 4.3, 9 | Agent 16, Agent 17, Agent 8 |
| `C3` Formula-injection & URL allowlist | Sections 3, 4.4, 9, 11 | Agent 16, Agent 17 |
| `C4` Reusable card immutable identity | Sections 3, 4.3, 4.4 | Agent 17, Agent 8 |
| `C5` Zero photos | Sections 2, 5, 8 | Agent 3, Agent 12, Agent 7 |
| `C6` Motion safety & WCAG 2.2 AA | Sections 6, 8 | Agent 5, Agent 10, Agent 4 |
| `C7` GitHub Pages portability & zero cost | Sections 1, 2, 4.1, 11 | Agent 2, Agent 20, Agent 12 |
| `C8` Private non-indexable deployment | Sections 2, 9 | Agent 6, Agent 16 |
