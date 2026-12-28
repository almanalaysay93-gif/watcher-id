# Constitution: `watcher-id`

Document revision: `1.1`
Feature ID: `watcher-id-v1`
Date: `2026-12-28`
Planning mode: `Mode: Buildme Markdown adapter; native Spec Kit not run`
Author: Agent 21 (Markdown Planner / Author)

---

## 1. Authority Chain

This document is the highest governing specification for `watcher-id`.
Every engineering decision, user interface element, backend script, and test must conform to the following strict authority order:

1. `constitution.md` (non-negotiable principles and security/privacy invariants)
2. `spec.md` (functional requirements, user stories, acceptance criteria, and exclusions)
3. `plan.md` (technical architecture, schemas, API contracts, UX laws, and verification strategy)
4. `tasks.md` (sequential owned tasks and verification gates)
5. `BUILD_BRIEF.md` (confirmed user intake brief)
6. Application source code and configuration files

If a lower document or code file conflicts with a higher document, the higher document wins until an authorized amendment is completed.

---

## 2. Non-Negotiable Principles (`C1` to `C8`)

### `C1`: Zero Plaintext Admin Credentials in Client Bundle
The client JavaScript bundle, HTML files, environment examples, and public repository assets must never contain a plaintext admin password, password hash, or session signing secret.
In production mode, the Google Apps Script backend must verify the admin password against a salted SHA-256 hash stored exclusively in `PropertiesService.getScriptProperties()`.
The Apps Script backend must issue an opaque expiring session token stored in `CacheService.getScriptCache()` and validate that token on every admin read and write action.
Because the user requested weak initial password `sktidvo`, the setup documentation and setup helper (`setAdminPassword(password)`) must emit an explicit weak-password warning and support one-step password rotation.
In Local Demo mode (`VITE_GAS_WEB_APP_URL` unset), demo authentication must be explicitly labeled as local demo-only, must use a one-click `Enter Local Demo Admin` trigger or non-empty demo passphrase without embedding, checking, or hinting `sktidvo` (plaintext or hashed), and must never claim production security.

**Enforcement checks:**
- Build artifact scan confirms zero occurrences of `sktidvo`, password hashes, or signing secrets in `dist/`.
- Code review of `google-apps-script/Code.gs` confirms salted SHA-256 verification via `Utilities.computeDigest`, `PropertiesService` storage, `CacheService` expiring tokens, and failed-login throttling.
- Security Gate (Agent 16) blocks release if any credential leaks into client source or bundle.

### `C2`: Public NFC View Privacy by Default
The public NFC view (`#/c/:slug`) must expose only non-sensitive card identity fields and fields explicitly toggled public by the administrator.
Internal `notes` has no public toggle and must never be included in public card payloads or rendered on the public view.
Sensitive operational fields (`patient_label`, `patient_room`, `contact_number`) must default to hidden (`FALSE`) on card creation.
When a card status is `lost` or `inactive`, the public API and UI must withhold all watcher details, patient details, contact fields, validity dates, and sub-links, displaying only the institutional header, card code, and a clear safe status notice.

**Enforcement checks:**
- Unit tests verify that the public card projector strips `notes` and every field whose `show_*` flag is `FALSE`.
- Unit tests verify that `lost` and `inactive` cards return empty sub-links and nullified personal fields on public read.
- Code review of `google-apps-script/Code.gs` confirms server-side field filtering before returning JSON for `getPublicCard`.

### `C3`: Formula-Injection Neutralization and URL Scheme Allowlist
Every untrusted string written to Google Sheets (`Cards`, `Links`, `AuditLog`) must be neutralized against spreadsheet formula injection by prefixing any value starting with `=`, `+`, `-`, `@`, tab (`\t`), or carriage return (`\r`) with a leading single quote (`'`) before calling `Range.setValues()`.
Every sub-link URL must pass a strict URL scheme allowlist accepting only `https:`, `http:`, `tel:`, and `mailto:` on both the client validator and the Apps Script backend.
Dangerous schemes including `javascript:`, `data:`, `vbscript:`, `blob:`, and `file:` must be rejected with a clear validation error.
All external HTTP/HTTPS sub-links rendered in the UI must open safely with `rel="noopener noreferrer"`.
The client application must never use `dangerouslySetInnerHTML`, `eval`, or `new Function`.

**Enforcement checks:**
- Vitest unit tests verify formula-injection neutralization for all trigger prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
- Vitest unit tests verify URL allowlist acceptance (`https:`, `http:`, `tel:`, `mailto:`) and rejection (`javascript:`, `data:`, `vbscript:`, malformed URLs).
- Agent 16 security audit verifies identical validation inside `google-apps-script/Code.gs` and zero unsafe DOM sinks in `src/`.

### `C4`: Reusable Card Lifecycle with Immutable Hardware Identity
Each physical NFC card has an immutable `id` (UUID v4) and an immutable permanent `slug` used in `#/c/:slug`.
Editing card details, toggling sub-links, changing status, or executing `Clear / Reassign Card` must preserve `id`, `slug`, and `card_code` so the physical NFC tag and printed QR code never break.
Every card lifecycle mutation (`create_card`, `update_card`, `reassign_card`, `mark_lost`, `update_links`, `delete_card`) must append a non-sensitive entry to the `AuditLog` tab.
Apps Script write handlers must acquire `LockService.getScriptLock()` and resolve target rows by immutable `id` or `slug`, never by client-supplied spreadsheet row index.

**Enforcement checks:**
- Unit and adapter tests confirm `Clear / Reassign Card` clears assignment fields while keeping `id`, `slug`, and `card_code` identical and appending an `AuditLog` record.
- Code review of `google-apps-script/Code.gs` confirms `LockService.getScriptLock().tryLock(10000)` returning `LOCK_BUSY` on `false`, with `try/finally` calling `lock.releaseLock()` only after lock acquisition on every write action.

### `C5`: Zero Photos Anywhere in the Product
The application must not provide photo upload controls, camera capture, profile picture URL fields, image storage buckets, or empty circular avatar placeholders.
Every card header and public NFC view must use a deliberate no-photo clinical typography layout anchored by the official SPMC SKTI seal (`./brand/spmc-skti-logo.jpg`), monospace `card_code`, deep navy title (`#121A4A`), and high-contrast status pill.

**Enforcement checks:**
- Code search confirms zero `<input type="file">`, zero avatar placeholder components, and zero `photo` or `avatar` schema columns.
- Visual review by Agent 3 (Taste Specialist) and Agent 12 (Token Snapshotter) confirms clean no-photo headers at `1440px` and `390px`.

### `C6`: Motion Safety and WCAG 2.2 AA Accessibility
All UI animations must animate only GPU-composited properties (`transform` and `opacity`) and never animate layout properties (`width`, `height`, `top`, `left`, `margin`, `padding`).
When `prefers-reduced-motion: reduce` is active, the application must disable motion transforms, stagger delays, parallax effects, and continuous pulse loops while preserving state visibility and instant transitions.
All text and interactive components must meet WCAG 2.2 AA contrast ratios (at least `4.5:1` for normal text and `3.0:1` for large text and UI boundaries).
All interactive controls must support full keyboard navigation with visible focus rings, ARIA labels on icon-only buttons, modal focus trapping with `Escape` dismissal, and minimum touch target sizes (`48px` height on public mobile sub-links, at least `44x44px` on all controls).

**Enforcement checks:**
- Agent 5 (`motion-report.md`) verifies GPU-only keyframes and reduced-motion behavior.
- Agent 10 (`perf-a11y-report.md`) verifies WCAG 2.2 AA contrast, keyboard navigation, focus traps, and touch targets.

### `C7`: Static GitHub Pages Portability and Zero-Cost Architecture
The frontend must build into a self-contained static bundle (`dist/`) with relative asset paths (`base: './'`) and hash-based routing (`#/c/:slug`, `#/admin/...`) so GitHub Pages serves every route without server-side rewrite rules.
The system must incur zero recurring hosting, database, authentication, or third-party API fees.
When `VITE_GAS_WEB_APP_URL` is unset, the app must operate cleanly in a clearly labeled Local Demo mode so local development, automated tests, and visual QA work without external credentials.

**Enforcement checks:**
- `npm run build` succeeds cleanly with `base: './'` and zero missing relative assets.
- `browser-qa.mjs` loads `#/c/:slug` and `#/admin` directly from built static assets without 404 responses or external paid calls.

### `C8`: Private Non-Indexable Deployment
Because the application manages hospital watcher pass metadata, all pages must remain private from search engine indexing.
`index.html` must include `<meta name="robots" content="noindex, nofollow">`.
`public/robots.txt` must disallow all user agents (`User-agent: *` and `Disallow: /`).
The application must not generate a public sitemap, structured SEO rich snippets, or third-party analytics trackers.

**Enforcement checks:**
- Agent 6 (`SEO_AUDIT.md`) verifies `noindex, nofollow` in built HTML and `Disallow: /` in `dist/robots.txt`.
- Network inspection during `browser-qa.mjs` confirms zero third-party analytics or ad-network requests.

---

## 3. Amendment and Versioning Rules

1. No agent may weaken, bypass, or silently ignore any principle `C1` to `C8` during implementation or review.
2. Weakening or removing a constitutional principle requires explicit written user approval recorded in `ORCHESTRATOR.md`.
3. Agent 21 is the sole authoring owner for constitutional amendments and must increment the document revision (`1.0` to `1.1` for clarifying additions, `2.0` for principle changes) and append a change log entry below.
4. Agent 22 must independently review any constitutional amendment and issue a new `PASS` verdict in `planning-review.md` before affected code changes proceed.

## 4. Revision Log

| Revision | Date | Author | Summary |
| :--- | :--- | :--- | :--- |
| `1.0` | `2026-12-28` | Agent 21 | Initial governing constitution for `watcher-id-v1` (`C1` to `C8`). |
| `1.1` | `2026-12-28` | Agent 21 | Align `LockService` on `tryLock(10000)` (`A2`), clarify Local Demo auth zero-credential contract (`A3`), and unify `setAdminPassword(password)` name (`A4`). |
