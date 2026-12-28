# Feature Approaches & Competitor Research — `watcher-id`

> **Agent 15 (Competitor & Repository Researcher)** | Public, keyless research for **SKTI Watcher ID** (Southern Philippines Medical Center - Kidney Transplant Institute).

---

## 1. Competitors & Alternatives

| Product / Tool | Category | Verified URL | Core Features Relevant to `watcher-id` | Pricing / Model | Gaps vs. SKTI `watcher-id` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Blinq** | Reusable NFC Digital Card | https://blinq.me | NFC card + dynamic QR code, branded colors, multi-card management, team admin controls. | Free (2 cards); Premium ~$9.99/mo; Business from ~$4.99/user/mo. | Paid per-user SaaS; built for sales networking, AI notetaker, CRM sync — not reusable hospital pass inventory. |
| **HiHello** | Enterprise NFC Digital Card | https://hihello.com | Works with any standard NFC tag; team/admin governance; QR sharing. | Free (2 cards); Pro ~$6–$8/mo; Business ~$5–$6/user/mo (5-seat min). | Overkill enterprise CRM/email-signature focus; recurring per-seat cost; no Google Sheets DB ownership. |
| **Popl** | NFC Hardware + Card Platform | https://popl.co | Reusable physical NFC tags/cards, dynamic QR, custom link types. | Free (limited); Pro ~$7.99/mo; Teams custom quote. | Lead-capture & trade-show focus; proprietary SaaS lock-in. |
| **Linktree** | Link-in-Bio + QR Hub | https://linktr.ee | Simple public URL with reorderable sub-links, light/custom themes. | Free (ads/branding); Starter ~$5–$8/mo; Pro ~$9–$15/mo. | Per-page branding costs; not a multi-card reusable pass directory with single-admin CRUD. |
| **Visitly / Vizito** | Hospital Visitor / Pass VMS | https://visitly.io / https://vizito.eu | Touchless QR check-in, per-ward pass visibility, compliance/audit trails, time-bound passes. | Commercial SaaS (enterprise/healthcare plans). | Built for lobby kiosks, printed badges, and HIPAA BAA — heavy cost & complexity vs. simple lent NFC watcher card + sub-links. |

### UX & Product Patterns to Borrow (for Agent 11)
- **From Blinq / HiHello:** Stable short URL per physical NFC tag (`/c/[cardId]`) so tags are written **once** and reused forever by editing card profile + sub-links in admin UI.
- **From Linktree:** Clean mobile-first public link-in-bio stack (card name, role/details, no photo, reorderable sub-links) optimized for quick phone scanning at hospital wards.
- **From Vizito / Visitly:** Clear active/status metadata and instant visual hierarchy (ward/department/date clarity) in light theme with high contrast.

---

## 2. Open-Source GitHub Repositories & Patterns

### A. Link-in-Bio + QR Reference Repos
| Repository | URL | Stack | Why Useful | Cons / Limits |
| :--- | :--- | :--- | :--- | :--- |
| **LittleLink-Server** | https://github.com/timothystewart6/littlelink-server | Next.js, React, TypeScript | Stateless link-in-bio architecture; clean public profile layout pattern. | Driven by env vars, no multi-card admin editor or Google Sheets CRUD. |
| **LinkStack** | https://github.com/LinkStackOrg/linkstack | PHP / Laravel (web toolchain UI) | Reference for self-hosted admin panel + multi-profile link management + QR sharing. | PHP/Laravel backend; not React/TS or Google Sheets. |
| **LinkBreeze** | https://github.com/Manak-hash/LinkBreeze | Next.js, Drizzle ORM, Tailwind/shadcn | Modern auto-generated SVG/PNG QR code per bio page + clean dashboard UX. | Uses SQL/Drizzle instead of Google Sheets; good UI/QR reference only. |

### B. Client-Side Custom SVG QR Code Generation (React/TypeScript)
| Package / Repo | URL | Pros | Cons |
| :--- | :--- | :--- | :--- |
| **`qrcode.react`** | https://github.com/zpao/qrcode.react | Lightweight, native React `<QRCodeSVG />`, built-in TypeScript types, SSR/Next.js friendly, supports `fgColor`/`bgColor`, error correction (`level="H"`), and center logo (`imageSettings` with `excavate: true`). | Standard square modules only (no rounded/dot shapes or gradients). |
| **`qr-code-styling`** | https://github.com/kozakdenys/qr-code-styling | Built-in TS types, SVG output (`type: 'svg'`), custom dot shapes (`rounded`, `dots`, `classy`), corner square styling, color gradients, direct `.download({ extension: 'svg' })`. | Imperative DOM API (needs `useRef`/`useEffect`); relies on `window`/`document`, so Next.js needs client component or dynamic import with `ssr: false`. |

**Recommendation:** Use **`qrcode.react`** for fast, zero-hassle, SSR-safe SVG QR rendering with SPMC SKTI brand colors + optional logo. Choose **`qr-code-styling`** only if Agent 11 requires rounded dots, custom corner finders, or gradients.

### C. Google Sheets Backend Wrapper & Pattern
| Package / Repo | URL | Notes |
| :--- | :--- | :--- |
| **`google-spreadsheet`** (`theoephraim/node-google-spreadsheet`) | https://github.com/theoephraim/node-google-spreadsheet | Popular TypeScript-ready Node.js wrapper for Google Sheets API v4; supports Service Account JWT via `google-auth-library`, row-based and cell-based CRUD, and bulk updates. |
| Official `googleapis` v4 client | npm: `googleapis` | Zero extra abstraction; direct `spreadsheets.values.get/append/update/batchUpdate` calls with service account JWT. |

---

## 3. Google Sheets Backend Tradeoffs: Service Account vs. Apps Script Web App

| Factor | Google Sheets API v4 (Service Account) | Google Apps Script Web App (`doGet`/`doPost`) |
| :--- | :--- | :--- |
| **Where code runs** | Your app server / Next.js API routes / Server Actions | Google servers |
| **Rate limits & quotas** | **300 read / 300 write req/min per project**; **60 req/min per user per project**. Note: all service account calls count as **1 user**, so effective cap is **60 req/min** unless quota increased. Use batching + exponential backoff for `429`. | No strict REST RPM quota for native `SpreadsheetApp`; capped by **simultaneous executions** (~30 concurrent on standard accounts) and **6-minute max runtime** per request. `UrlFetchApp`: 20k/day (consumer) or 100k/day (Workspace). |
| **Concurrency / Locking** | Poor native parallel write locking — simultaneous writes can race/overwrite. Best for low-traffic single-admin writes. | Supports **`LockService.getDocumentLock()`** with `waitLock(10000)` + `try...finally { lock.releaseLock(); }` to serialize concurrent writes cleanly. |
| **Caching & Latency** | High per-call latency (~500ms–1.5s). **Must cache reads** (e.g., Next.js `unstable_cache` with `tags: ['sheets-data']` + `revalidateTag('sheets-data')` on mutations, or TanStack Query on client). | Slower cold starts & redirects on `doPost`; harder to integrate cleanly with server-side tag revalidation and typed schemas. |
| **Credentials / Security** | Service account JSON email + private key stored strictly in server env vars (never exposed to browser). Fix literal `\n` escapes on deploy. | No external cloud key needed ("Execute as Me"), **but** public web app URL requires shared secret/token validation inside `doPost` to block unauthorized callers. |
| **Row Editing / Reorder** | Track unique `cardId` (not fragile row index alone) or batch-update `sub_links` rows cleanly by `cardId` + `sort_order`. | Same schema; `LockService` makes multi-step replace/reorder safer against double-submit races. |

### Recommended Backend Architecture for `watcher-id`
- **Primary:** **Google Sheets API v4 + Service Account** (`google-spreadsheet` or `googleapis`) inside **server-only API routes / Server Actions**.
  - **Why:** Single-admin editor has low write concurrency (well below 60 req/min cap). Public NFC card views hit **cached server reads** (`unstable_cache` / in-memory TTL cache with immediate invalidation on admin save), keeping public card loads fast and avoiding `429` errors.
  - **Guardrails:** Serialize/batch sub-link updates (`batchUpdate` counts as 1 request), map rows by stable `cardId` (never raw row number from client), and retry transient `429` with exponential backoff.

---

## 4. Single-Admin Auth with Google Sheets Backend

- **Pattern:** Stateless encrypted `HttpOnly` cookie session (e.g., `iron-session` — no database table required).
- **Config (server env only):**
  - `SESSION_SECRET` (minimum 32 random characters).
  - `ADMIN_PASSWORD` (or better: hashed secret verified server-side, compared safely; never shipped in client bundle).
- **Cookie Flags:** `httpOnly: true`, `sameSite: 'lax'`, `secure: true` in production.
- **Data Access Rule:** Keep **public NFC view routes** read-only (return only card display name, non-sensitive watcher profile fields, and public sub-links). Protect **all admin directory/edit/create/delete/reorder routes** behind `session.isAdmin === true` server check.

---

## 5. Shortlist Recommendation for Agent 11

1. **UX Blueprint:** Adapt **Blinq/HiHello** (permanent NFC tag URL -> mutable DB record) + **Linktree** (clean mobile-first sub-link stack, no photo) + **light-theme SPMC SKTI colors** with high contrast.
2. **Backend Stack:** **Google Sheets API v4 + Service Account** (`googleapis` or `google-spreadsheet`) with **read caching + tag/manual invalidation on write** + `batchUpdate` for sub-link reorder.
3. **QR Generation:** **`qrcode.react`** (`QRCodeSVG`) for fast, SSR-safe custom-colored SVG QR codes + PNG/SVG download helper (upgrade to `qr-code-styling` only if rounded dots/gradients requested).
4. **Auth:** **Stateless encrypted cookie** (`iron-session`) with server-only `ADMIN_PASSWORD` + `SESSION_SECRET`. Zero extra DB dependency.
5. **Sheet Schema Tip:** Two tabs — `Cards` (`id`, `slug`, `card_name`, `profile_note`, `status`, `updated_at`) and `Links` (`id`, `card_id`, `label`, `url`, `sort_order`). Store stable IDs so deleting/reordering never corrupts NFC URLs.
