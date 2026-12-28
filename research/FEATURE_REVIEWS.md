# Feature Reviews: Independent Technical Comparison (`watcher-id`)

Agent 11 (Reference Analyzer) independent review of Agent 15's Rule 1 discoveries in `research/FEATURE_APPROACHES.md`.
All recommendations are calibrated for **SKTI Watcher ID**: a light-theme, single-admin, no-photo hospital NFC card web app backed by Google Sheets.

---

## T1. Google Sheets Backend: Sheets API v4 (Service Account) vs. Apps Script Web App

| Criterion | Sheets API v4 + Service Account | Apps Script Web App (`doGet` / `doPost`) | Winner for `watcher-id` |
| :--- | :--- | :--- | :--- |
| **Type safety & DX** | Runs directly in Next.js server routes or Server Actions with TypeScript schemas (`zod`). | Separate `.gs` codebase deployed inside Google Drive, weak typing, manual versioning. | **Sheets API v4** |
| **Rate limits & scale** | 60 req/min effective per service account user (default project quota). Batching + caching easily absorb SKTI traffic. | No strict REST RPM cap, ~30 concurrent executions, 6-minute execution limit. | **Tie** (both fit SKTI scale) |
| **Read latency** | ~500ms to 1.5s uncached, sub-50ms with Next.js `unstable_cache` + tag invalidation. | Adds Google Apps Script cold starts and HTTP `302` redirect hops on `POST`. | **Sheets API v4** |
| **Write concurrency** | Weak native row locking. Low risk for single admin, guarded with `batchUpdate` and stable IDs. | Native `LockService.getDocumentLock()` prevents concurrent write races cleanly. | **Apps Script** |
| **Secret handling** | Standard server env vars (`GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`) never sent to browser. | No GCP key needed, but public web app URL must validate a shared secret inside `doPost`. | **Sheets API v4** |
| **Cache invalidation** | Direct `revalidateTag('watcher-cards')` right after any admin mutation. | Requires extra webhook or TTL polling because Apps Script cannot directly purge Next.js cache. | **Sheets API v4** |
| **Operational risk** | Private key `\n` escaping mistakes on deploy, `429` bursts without caching. | Accidental "Anyone" deploy without secret check, hard-to-debug silent redirects. | **Sheets API v4** |

### Verdict (`T1`)
**Use Google Sheets API v4 + Service Account** via the official `googleapis` client (lightweight, zero wrapper abstraction drift) or `google-spreadsheet`.
Add these mandatory guardrails:
1. Keep every Google Sheets call inside server-only code (`server-only` import or Route Handlers / Server Actions).
2. Cache public NFC reads (`unstable_cache` with tag `cards` and short fallback `revalidate` window) and call `revalidateTag('cards')` on every admin write.
3. Never address rows by client-supplied row index alone. Look up rows by stable `id` or `slug` on the server.
4. Use `batchUpdate` for sub-link reorders and `429` exponential backoff (max 3 retries).
5. Normalize `process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n')` during client init.

When Apps Script would win instead: only if SKTI cannot create a Google Cloud project for a service account or requires multi-admin concurrent writes on the exact same sheet.

---

## T2. QR Code Generation: `qrcode.react` vs. `qr-code-styling`

| Criterion | `qrcode.react` (`QRCodeSVG`) | `qr-code-styling` | Winner for `watcher-id` |
| :--- | :--- | :--- | :--- |
| **SSR / Next.js safety** | Renders pure declarative SVG markup inside React Server or Client Components. | Imperative DOM/canvas library requiring `'use client'`, `useRef`, `useEffect`, or `ssr: false`. | **`qrcode.react`** |
| **Bundle weight** | Very small with zero heavy canvas/shape layout engine. | Larger bundle due to shape renderers and canvas utilities. | **`qrcode.react`** |
| **Brand colors & logo** | Supports `fgColor` (`#121A4A` or `#1A6B78`), `bgColor` (`#FFFFFF`), `level="H"`, and centered logo via `imageSettings` (`excavate: true`). | Supports gradients, rounded dots, custom corner finders, and auto-margin center logo. | **`qr-code-styling`** (cosmetic only) |
| **Hospital scan reliability** | Classic square modules offer maximum scan reliability on older Android/iOS cameras and thermal/office printers. | Styled dots and gradients can lower contrast and reduce scan speed on cheap prints. | **`qrcode.react`** |
| **Download export** | Needs a 10-line helper (`XMLSerializer` for SVG, offscreen `<canvas>` for PNG). | Built-in `.download({ extension: 'svg' | 'png' })`. | **`qr-code-styling`** |

### Verdict (`T2`)
**Use `qrcode.react` (`QRCodeSVG`).**
For hospital watcher badges, **scan reliability and print crispness beat decorative dot shapes**.
Render `#121A4A` (deep navy) or `#1A6B78` (deep teal) on pure `#FFFFFF` with `includeMargin={true}` (quiet zone) and `level="H"` if overlaying a small centered SPMC SKTI logo.
Pair it with a tiny shared helper exporting SVG (lossless print) and PNG (1024x1024 for pasting into Word/docs).
Only adopt `qr-code-styling` later if SKTI explicitly asks for rounded dots or gradient styles.

---

## T3. Single-Admin Auth: `iron-session` vs. Sheet-Stored Hash vs. Google OAuth

| Criterion | `iron-session` (Env Secret + Password Hash) | Sheet-Stored Admin Hash | Google OAuth (Single Allowed Email) |
| :--- | :--- | :--- | :--- |
| **Setup complexity** | Low. Needs `SESSION_SECRET` (32+ chars) and `ADMIN_PASSWORD_HASH` in env vars. | Medium. Adds `Admin` tab, password reset flow, and read latency on login. | High. Requires OAuth consent screen, callback URLs, and allowed-email config. |
| **Password rotation / sign-up** | Password change requires updating host env var and redeploying. | Supports in-app first-time admin sign-up or password update directly in Sheet. | No password to manage, delegates MFA and recovery to Google Workspace. |
| **Attack surface** | Minimal. Stateless encrypted `HttpOnly` cookie, no DB table, no OAuth redirect risk. | Higher risk if Google Sheet is accidentally shared with staff who can read or edit the hash cell. | Very low if restricted to one SKTI email, but requires strict `email === ALLOWED_ADMIN_EMAIL` check. |
| **Cost & dependencies** | Zero external auth service cost, tiny dependency. | Zero external auth service cost, tight coupling to Sheet availability. | Free, depends on Google OAuth app config and redirect URI maintenance. |
| **Hospital readiness** | Works immediately even if SKTI admin uses a shared workstation without Google login. | Weak separation between app data (cards) and auth credentials (hash). | Strongest option if SKTI mandates corporate Google account sign-in with 2FA. |

### Verdict (`T3`)
**Use `iron-session` with server-only env vars for v1** when a single fixed admin password is acceptable.
Use `ADMIN_PASSWORD_HASH` (Node built-in `crypto.scryptSync` + `crypto.timingSafeEqual`) instead of plaintext `ADMIN_PASSWORD` in env, and require `SESSION_SECRET` of at least 32 random characters.
Set cookie flags `httpOnly: true`, `sameSite: 'lax'`, `secure: process.env.NODE_ENV === 'production'`.
Note on brief wording: `BUILD_BRIEF.md` mentions "single admin sign up".
If the user expects an **in-app first-run sign-up form** rather than an env-configured password, add a bootstrap-only `Config` tab storing a single `scrypt` hash once (locked after first admin is created) OR switch to **Google OAuth** restricted to one allowed email.
Never store a plaintext password in Google Sheets, and never expose `/api/cards` mutations without checking `session.isAdmin === true` on the server.
Add simple per-IP or global login rate limiting (for example, brief delay/lockout after repeated failures) to stop brute-force guessing.

---

## T4. Google Sheets Schema: 2 Tabs vs. Adding `AuditLog`

Agent 15 proposed two tabs: `Cards` and `Links`.
Independent review evaluates adding an optional third tab: `AuditLog`.

### Recommended Tab Structure

1. **`Cards` tab** (1 row per physical NFC card)
   - `id` (immutable UUID or short ID, never reused)
   - `slug` (permanent NFC URL token used in `/c/:slug`)
   - `card_code` (human-readable printed label, e.g., `SKTI-W-001`)
   - `card_name` (displayed heading, e.g., watcher name or pass label)
   - `profile_note` (short non-sensitive note, e.g., ward or instructions)
   - `status` (`available` | `assigned` | `inactive` | `lost`)
   - `updated_at` (ISO 8601 UTC timestamp)

2. **`Links` tab** (0 to N rows per card)
   - `id` (immutable UUID)
   - `card_id` (foreign key matching `Cards.id`)
   - `label` (button text shown on public page)
   - `url` (validated `https://` or `http://` or `tel:` / `mailto:` link)
   - `sort_order` (integer order, `0, 1, 2, ...`)
   - `is_active` (`TRUE` | `FALSE`, optional toggle without deleting)

3. **`AuditLog` tab** (optional, strongly recommended append-only log)
   - `id` (immutable UUID)
   - `timestamp` (ISO 8601 UTC timestamp)
   - `action` (`create_card` | `update_card` | `reassign_card` | `mark_lost` | `delete_link` | `reorder_links`)
   - `card_id` (foreign key matching `Cards.id`)
   - `summary` (short non-sensitive action summary, never passwords or secrets)

### Verdict (`T4`)
**Start with 2 required tabs (`Cards`, `Links`) plus 1 append-only `AuditLog` tab.**
Why `AuditLog` earns its tiny cost:
- Append-only writes are 1 cheap API call per admin mutation (does not slow public reads).
- Hospital pass governance needs traceability when a physical card is reassigned or marked `lost`.
- Keeps `Cards` clean with only current active state so public page reads stay fast and small.

Additional schema safety rule:
- Validate every submitted `url` on the server to reject `javascript:` and `data:` URIs before writing to `Links`.
- Prefix untrusted text fields against Google Sheets formula injection if starting with `=`, `+`, `-`, or `@` (or always write using `valueInputOption: 'RAW'`).

---

## Final Recommendation Summary

| Area | Decision | Key Guardrail |
| :--- | :--- | :--- |
| **T1. Backend** | Google Sheets API v4 + Service Account | Server-only, cached public reads, `revalidateTag` on write, `valueInputOption: 'RAW'` |
| **T2. QR Code** | `qrcode.react` (`QRCodeSVG`) | High-contrast `#121A4A`/`#1A6B78` on `#FFFFFF`, quiet zone, `level="H"` with logo, SVG+PNG export |
| **T3. Auth** | `iron-session` (`scrypt` hash in env) | `HttpOnly` + `SameSite=Lax` + `Secure` prod cookie. Confirm in-app sign-up vs env password in Round 2. |
| **T4. Schema** | `Cards` + `Links` + append-only `AuditLog` | Immutable `id`/`slug`, safe URL protocol validation, `batchUpdate` reorder |
