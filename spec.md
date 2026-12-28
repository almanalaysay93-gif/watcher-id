# Product Specification: `watcher-id`

Document revision: `1.1`
Feature ID: `watcher-id-v1`
Date: `2026-12-28`
Planning mode: `Mode: Buildme Markdown adapter; native Spec Kit not run`
Author: Agent 21 (Markdown Planner / Author)

---

## 1. Product Goal and Scope

`watcher-id` provides SPMC SKTI with a reusable NFC-linked Watcher ID card database.
One SKTI administrator manages physical NFC cards, edits assigned watcher details and sub-links, generates custom branded QR codes, and resets cards when lent to new watchers.
Watchers and hospital staff tap a physical NFC card or scan its QR code to view a clean, read-only mobile ID page with clickable sub-links.

---

## 2. User Roles and Permissions Matrix

| Capability | Public Unauthenticated User | Authenticated Single Admin (`skti`) |
| :--- | :--- | :--- |
| View active public card (`#/c/:slug`) | Allowed (public-flagged fields and enabled links only) | Allowed |
| View `lost` or `inactive` card (`#/c/:slug`) | Allowed (safe status notice only, zero personal data or links) | Allowed (full record visible inside Admin Editor) |
| View internal `notes` or hidden `show_*=FALSE` fields | Forbidden (stripped before response) | Allowed inside Admin views |
| View Card Directory (`#/admin`) | Forbidden (redirect to `#/admin/login`) | Allowed |
| Create, edit, clear/reassign, or delete card | Forbidden (server rejects without valid session token) | Allowed |
| Add, edit, toggle, reorder, or delete sub-links | Forbidden | Allowed |
| Generate and download custom QR (SVG/PNG) and print badge | Forbidden (admin workflow) | Allowed |
| View Audit Log (`#/admin/audit`) | Forbidden | Allowed |

---

## 3. Prioritized User Stories (`US-001` to `US-008`)

### `US-001` (P0): Public Watcher NFC Tap and QR Scan View
As a hospital watcher or staff member, I want to tap a physical NFC card or scan its QR code and immediately view the Watcher ID details and clickable sub-links on my phone without logging in.

**Acceptance Criteria:**
- **Given** an `assigned` or `available` card exists for slug `skti-w-001` with enabled sub-links,
  **When** a user opens `#/c/skti-w-001` on a 390px mobile browser,
  **Then** the page renders the SPMC SKTI seal, card code, card title, status pill, only fields whose `show_*` toggle is `TRUE`, and a vertical stack of enabled sub-links (`>= 48px` tap height) with no photo placeholder and no admin edit buttons.
- **Given** a card has internal `notes` and `show_patient_label = FALSE` and `show_contact = FALSE`,
  **When** an unauthenticated user opens `#/c/:slug`,
  **Then** neither `notes`, `patient_label`, nor `contact_number` appears in the DOM or public API payload.
- **Given** a card has status `lost` or `inactive`,
  **When** an unauthenticated user opens `#/c/:slug`,
  **Then** the page displays a clear clinical status notice in `#9E1418` accent (for `lost`) or muted slate (for `inactive`) and hides all watcher/patient fields and sub-links.

### `US-002` (P0): Single Admin Authentication and Session Handling
As the SKTI administrator, I want to sign in securely with my admin account so that only I can view the directory and edit reusable cards.

**Acceptance Criteria:**
- **Given** an unauthenticated visitor opens `#/admin` or `#/admin/cards/:id`,
  **When** the route loads,
  **Then** the app redirects to `#/admin/login` without rendering protected card records.
- **Given** the admin enters valid credentials on `#/admin/login`,
  **When** the form submits,
  **Then** the backend verifies the salted SHA-256 password hash, returns an opaque expiring session token, and navigates to `#/admin` (or the requested return route).
- **Given** an active admin session expires or is invalidated on the server,
  **When** the admin triggers any admin read or write action,
  **Then** the app clears local session state, shows an explicit session-expired notice, and redirects to `#/admin/login`.

### `US-003` (P0): Admin Card Directory
As the SKTI administrator, I want to search, filter, and manage all physical NFC cards from one directory screen so I can locate any card in seconds.

**Acceptance Criteria:**
- **Given** the admin is signed in on `#/admin`,
  **When** the directory loads,
  **Then** it displays total and per-status counts, a search input, status filter chips (`All`, `Available`, `Assigned`, `Inactive`, `Lost`), a `New Card` button, and each card with `card_code`, title, watcher name, status pill, sub-link count, last updated timestamp, `Copy NFC URL`, `QR Code`, `Preview`, and `Edit` actions.
- **Given** the admin types a query or selects a status chip that matches zero cards,
  **When** results update,
  **Then** the directory renders a clear empty-filter state with a `Reset Filters` button.
- **Given** the admin clicks `Copy NFC URL` on a card row,
  **When** clipboard copy completes,
  **Then** the full permanent URL (`<origin><pathname>#/c/:slug`) is copied and inline confirmation feedback appears.

### `US-004` (P0): Admin Create and Edit Card Profile with Privacy Toggles
As the SKTI administrator, I want to create cards and update watcher and patient assignment details with per-field public visibility toggles and live preview so I never leak sensitive details on public scans.

**Acceptance Criteria:**
- **Given** the admin creates a new card on `#/admin/cards/new`,
  **When** they enter `card_code`, `slug`, and `title` and save,
  **Then** the backend generates an immutable UUID `id`, defaults `show_patient_label`, `show_patient_room`, and `show_contact` to `FALSE`, saves the row, and logs a `create_card` audit entry.
- **Given** the admin edits an existing card on `#/admin/cards/:id`,
  **When** they modify fields or toggle any `show_*` switch,
  **Then** the live no-photo public preview updates immediately to reflect exact public visibility, and `id` and `slug` remain immutable.

### `US-005` (P0): Admin Manage Card Sub-Links
As the SKTI administrator, I want to add, edit, reorder, toggle, and delete clickable sub-links on a card so watchers reach the right hospital guides, contacts, and forms.

**Acceptance Criteria:**
- **Given** the admin is editing a card,
  **When** they add a sub-link with a valid `https:`, `http:`, `tel:`, or `mailto:` URL,
  **Then** the link appears in the editor list and live preview, and persists with sequential integer `sort_order` upon save.
- **Given** the admin enters a `javascript:` or `data:` URL,
  **When** they submit the link,
  **Then** inline validation blocks the save with an explicit allowed-scheme message.
- **Given** a card has two or more sub-links,
  **When** the admin clicks the accessible `Move Up` or `Move Down` control (or toggles `Enabled`),
  **Then** the order or visibility updates immediately in the editor and preview and persists cleanly on save.

### `US-006` (P0): One-Click Clear and Reassign Physical Card
As the SKTI administrator, I want to clear and reassign a returned NFC card in one safe step so I can lend it to a new watcher without breaking the physical NFC URL.

**Acceptance Criteria:**
- **Given** an `assigned` card is open in the editor,
  **When** the admin clicks `Clear / Reassign Card`,
  **Then** a `#9E1418`-accented confirmation dialog explains what fields will clear, offers a checkbox to keep or clear reusable sub-links (checked by default to keep hospital links), and requires explicit confirmation.
- **Given** the admin confirms `Clear / Reassign Card`,
  **When** the action completes,
  **Then** `watcher_name`, `patient_label`, `patient_room`, `contact_number`, `valid_from`, `valid_until`, and `notes` are cleared, `status` becomes `available`, `id`, `slug`, and `card_code` stay unchanged, and a `reassign_card` entry is appended to `AuditLog`.

### `US-007` (P0): Custom Branded QR Export and Printable ID Badge
As the SKTI administrator, I want to generate, download, and print a custom SPMC SKTI QR code for any card so watchers can scan the physical pass even without NFC.

**Acceptance Criteria:**
- **Given** the admin opens the QR modal from the directory or editor,
  **When** the modal renders,
  **Then** it shows the exact permanent NFC URL in selectable text, a high-contrast `QRCodeSVG` (`level="H"`, quiet zone included), foreground color toggle (`#121A4A` Deep Navy or `#1A6B78` Deep Teal on `#FFFFFF`), and an optional centered SPMC SKTI seal toggle.
- **Given** the QR modal is open,
  **When** the admin clicks `Download SVG`, `Download PNG`, or `Print Badge`,
  **Then** the browser downloads a valid `.svg` file, downloads a crisp `1024x1024` `.png` file, or triggers the clean `@media print` clinical ID badge layout.

### `US-008` (P1): Admin Audit Log and Offline Public Card Resilience
As the SKTI administrator and as a hospital watcher, I want traceable card lifecycle logs and offline fallback caching for previously opened public cards so ward connectivity drops do not block pass verification.

**Acceptance Criteria:**
- **Given** the admin opens `#/admin/audit`,
  **When** the log loads,
  **Then** recent card lifecycle entries display timestamp, card code or ID, action type, summary, and actor without exposing passwords or secrets.
- **Given** a watcher previously opened `#/c/skti-w-001` online,
  **When** the device goes offline and reloads `#/c/skti-w-001`,
  **Then** the Service Worker serves the app shell and the page renders the cached card data from `localStorage` under a visible `Offline cached view` banner showing the last synced timestamp.

---

## 4. Functional Requirements (`FR-001` to `FR-016`)

- `FR-001` (Public NFC Card View): Route `#/c/:slug` renders read-only card identity (`card_code`, `title`, `status`), approved public profile fields, and enabled sub-links sorted by `sort_order` in a mobile-first vertical stack without authentication.
- `FR-002` (Public Privacy Projection): Both Apps Script `getPublicCard` and the Local Demo adapter must strip `notes`, hide every field whose `show_*` boolean is `FALSE`, and withhold all watcher/patient fields and sub-links when `status` is `lost` or `inactive`.
- `FR-003` (Single Admin Authentication): Route `#/admin/login` authenticates username `skti` against a salted SHA-256 hash in Apps Script `PropertiesService` and returns an opaque expiring session token (6-hour rolling `CacheService` window with 8-hour absolute ceiling) required for all admin actions.
  When `VITE_GAS_WEB_APP_URL` is unset, `#/admin/login` enters clearly labeled Local Demo mode via a one-click `Enter Local Demo Admin` button (or username `skti` with any non-empty demo passphrase) without storing, comparing, or hinting `sktidvo`.
- `FR-004` (Session Expiry Recovery): Any `AUTH_EXPIRED` or `AUTH_REQUIRED` response clears client session storage, displays an explicit notice, and redirects to `#/admin/login` while preserving the return hash path.
- `FR-005` (Admin Card Directory): Route `#/admin` displays summary metrics, live search across `card_code`, `title`, `watcher_name`, `patient_room`, `ward_unit`, and `slug`, status filter chips (`All`, `Available`, `Assigned`, `Inactive`, `Lost`), and per-card quick actions (`Copy NFC URL`, `QR Code`, `Preview`, `Edit`).
- `FR-006` (Card Creation): Route `#/admin/cards/new` creates a card with server-generated UUID `id`, unique validated `slug` (`/^[a-z0-9][a-z0-9-]{2,47}$/`), `card_code`, `title`, initial status, and privacy-safe defaults (`show_patient_label=FALSE`, `show_patient_room=FALSE`, `show_contact=FALSE`).
- `FR-007` (Card Editing and Live Preview): Route `#/admin/cards/:id` edits all mutable card fields, all six `show_*` visibility toggles, and internal `notes`, paired with a live no-photo public preview reflecting exact public visibility and unsaved-changes detection.
- `FR-008` (Sub-Link Management): Card editor supports creating, editing (`label`, `url`, `category`), enabling/disabling (`is_enabled`), deleting (with confirmation), and reordering sub-links via accessible Up/Down buttons and optional drag handle, persisting integer `sort_order`.
- `FR-009` (Clear and Reassign Workflow): One-click `Clear / Reassign Card` opens a confirmation dialog with an option to keep or clear sub-links, wipes personal assignment fields (`watcher_name`, `patient_label`, `patient_room`, `contact_number`, `valid_from`, `valid_until`, `notes`), sets `status` to `available`, preserves `id`/`slug`/`card_code`, and logs `reassign_card`.
- `FR-010` (Custom Branded QR Modal): QR modal renders `qrcode.react` `<QRCodeSVG>` for the exact permanent NFC URL with `level="H"`, quiet zone margin, `#121A4A`/`#1A6B78` foreground selector on `#FFFFFF`, optional centered SPMC SKTI seal toggle, and a print scan-test reminder.
- `FR-011` (QR Export and Printable Badge): QR modal provides one-click `.svg` download, `1024x1024` `.png` canvas download (converting the local seal to an inline data URI to avoid canvas tainting), and a print-ready clinical ID badge view styled via `@media print`.
- `FR-012` (Append-Only Audit Log): Every card mutation and sign-in event appends a row to `AuditLog` (`id`, `timestamp`, `card_id`, `action`, `summary`, `actor`) with zero secret leakage, viewable at `#/admin/audit` with action filtering.
- `FR-013` (Validation and Sanitization): Client and Apps Script server enforce strict URL scheme allowlist (`https:`, `http:`, `tel:`, `mailto:`), field length limits, slug format, and Google Sheets formula-injection neutralization (prefixing leading `=`, `+`, `-`, `@`, `\t`, `\r` with `'`).
- `FR-014` (Serialized Writes and Stable Addressing): Apps Script acquires `LockService.getScriptLock().tryLock(10000)`, returns `LOCK_BUSY` immediately if `false`, executes mutations inside `try/finally { lock.releaseLock(); }` only after lock acquisition, and looks up rows strictly by immutable `id` or `slug`.
- `FR-015` (Local Demo Fallback Mode): When `VITE_GAS_WEB_APP_URL` is unset, the app activates `LocalDemoAdapter` with realistic seeded SPMC SKTI sample cards persisted in `localStorage`, shows an unmistakable `Local Demo Mode` banner, and includes a `Reset Demo Data` control in the admin bar.
- `FR-016` (Offline Public Card Caching): Versioned Service Worker (`public/sw.js`) caches the static app shell and institutional seal, and `localStorage` caches last-viewed public card snapshots with timestamped `Offline cached view` banners and retry controls.

---

## 5. Non-Functional Requirements (`NFR-001` to `NFR-008`)

- `NFR-001` (Performance): Public NFC page reaches Largest Contentful Paint (LCP) `<= 2.5s` on mobile simulation, Cumulative Layout Shift (CLS) `<= 0.1`, initial gzipped JS bundle target `<= 250 KB`, and client directory search filters up to 500 cards in `< 50ms`.
- `NFR-002` (Accessibility): Full WCAG 2.2 AA compliance including `>= 4.5:1` normal text contrast, `>= 3.0:1` UI/large-text contrast, keyboard reachability for every control, visible focus rings, modal focus traps with `Escape` close, ARIA labels on icon buttons, and `48px` mobile sub-link tap targets.
- `NFR-003` (Motion Craft and Safety): Premium light-theme motion uses only GPU-composited `transform` and `opacity` at 60fps target, and disables motion transforms, staggers, and pulse animations completely under `prefers-reduced-motion: reduce`.
- `NFR-004` (Security and Privacy): Zero plaintext credentials in client bundle, salted SHA-256 password verification in Apps Script `PropertiesService`, opaque expiring session tokens in `CacheService` (6-hour rolling window, 8-hour absolute ceiling), failed-login throttle (5 failed attempts trigger 5-minute cooldown), zero `dangerouslySetInnerHTML`, formula-injection guard, and strict URL scheme allowlist.
- `NFR-005` (Reliability and Error Handling): `12s` client fetch timeout with user-friendly retry UI, React `ErrorBoundary` wrapping the application root, and Apps Script lock contention handling returning clear retryable `LOCK_BUSY` errors.
- `NFR-006` (Responsive Design and Browser Support): Verified at `1440x900` desktop and `390x844` mobile viewports with zero horizontal overflow across current Chrome, Safari, Edge, and Firefox mobile and desktop browsers.
- `NFR-007` (Code Quality and Portability): Zero TypeScript errors (`tsc --noEmit`), clean `vite build` with `base: './'`, clean Vitest suite, and zero violations against `architecture-rules.json`.
- `NFR-008` (Non-Indexable Privacy and Zero Cost): `<meta name="robots" content="noindex, nofollow">`, `Disallow: /` in `robots.txt`, zero third-party analytics, and zero recurring hosting or API cost.

---

## 6. UI States and Edge Cases

| Edge Case / State | Expected Behavior |
| :--- | :--- |
| Loading data (public or admin) | Render structured clinical skeleton placeholders with reserved heights (`CLS <= 0.1`), never blank flashes. |
| Empty directory (zero cards) | Display clear empty state explaining reusable NFC cards with a primary `Create First Card` button. |
| Empty search or status filter | Display `No cards match your current filter` with a one-click `Reset Filters` button. |
| Card with zero enabled sub-links | Render card identity header cleanly with a calm clinical notice `No public links are attached to this pass`. |
| Invalid or unknown NFC slug | Render branded SPMC SKTI `Card Not Found` screen explaining the tag is unregistered, with no leaked admin links. |
| Card marked `lost` or `inactive` | Public page shows safe status banner (`This watcher pass is currently inactive` or `This watcher pass has been reported lost, please return to SKTI station`) and hides all personal data and sub-links. |
| Offline with cached public card | Service Worker loads app shell, app displays cached card snapshot from `localStorage` plus `Offline cached view` banner with sync time and `Retry` button. |
| Offline without cached public card | Service Worker loads app shell, app displays clear offline unavailable state with `Retry Connection` button. |
| Network or Apps Script error | Show inline clinical error alert (`Unable to reach SKTI card database`) with a `Retry` button and preserve unsaved editor form state. |
| Expired admin session | Clear session token, show `Your admin session expired, please sign in again`, and redirect to `#/admin/login?next=<encodedHash>`. |
| Formula injection input (`=CMD(...)`, `+1+1`, `-2`, `@SUM`) | Accepted as literal text if valid, prefixed with `'` on sheet write, never executed as a spreadsheet formula, and rendered safely as plain text. |
| Disallowed URL scheme (`javascript:alert(1)`, `data:text/html,...`) | Rejected by both client form validation and Apps Script server with error code `INVALID_URL_SCHEME`. |
| Concurrent write lock contention | Apps Script returns `LOCK_BUSY` after 10s wait. Client preserves editor draft and prompts retry. |
| Duplicate `slug` or `card_code` on create | Rejected with `DUPLICATE_SLUG` or `DUPLICATE_CARD_CODE` inline field error. |

---

## 7. Explicit Out-of-Scope Exclusions

1. Photo uploads, profile avatars, image hosting, or camera selfie capture (`C5`).
2. Native iOS or Android mobile applications.
3. Multi-role RBAC, multiple admin accounts, or self-service user registration.
4. In-product AI features, chatbots, or LLM integrations (Agent 14 is `not-applicable`).
5. Public SEO, search-engine indexing, sitemaps, or marketing landing pages (`C8`).
6. Paid SaaS integrations, paid cloud databases, SMS host paging, or lobby kiosk thermal printers.
7. Web NFC hardware writing inside the browser (tags are written once externally using standard NFC writer tools).
