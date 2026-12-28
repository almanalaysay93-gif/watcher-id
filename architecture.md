# Architecture Specification: `watcher-id`

Document revision: `1.0`
Feature ID: `watcher-id-v1`
Date: `2026-12-28`
Owner: Agent 20 (Architecture)
Governing spec: `constitution.md` (`v1.1`), `plan.md` (`v1.1`), `tasks.md` (`v1.1`)
Machine-readable companion: `architecture-rules.json`

---

## 1. Authoritative Folder Tree

Every source file, backend script, static asset, and test must live under the paths below.

```text
watcher-id/
├── public/
│   ├── brand/
│   │   └── spmc-skti-logo.jpg          # Official SPMC SKTI seal (served as ./brand/spmc-skti-logo.jpg)
│   ├── robots.txt                      # Disallow all crawling (User-agent: * / Disallow: /)
│   └── sw.js                           # Versioned app-shell Service Worker (scope ./)
├── google-apps-script/
│   ├── Code.gs                         # Apps Script Web App backend (Cards, Links, AuditLog)
│   └── SETUP.md                        # Sheet setup, PropertiesService, weak-password warning
├── src/
│   ├── main.tsx                        # React mount and relative ./sw.js registration
│   ├── App.tsx                         # Hash router, ErrorBoundary, Toast and Motion providers
│   ├── index.css                       # Imports Tailwind CSS v4 and ./styles/tokens.css, print CSS
│   ├── styles/
│   │   └── tokens.css                  # Tailwind CSS v4 @theme token source of truth
│   ├── types/
│   │   └── watcher.ts                  # Card, SubLink, AuditLogEntry, PublicCardView, ApiResponse
│   ├── lib/
│   │   ├── config.ts                   # Env flags (VITE_GAS_WEB_APP_URL, mode detection)
│   │   ├── storage.ts                  # Sole gateway for localStorage and sessionStorage
│   │   ├── validation.ts               # Zod schemas, URL scheme allowlist, slug and formula guards
│   │   ├── privacy.ts                  # Public card projector (strips notes, enforces show_* and status)
│   │   ├── qrExport.ts                 # SVG serialization, data-URI emblem, 1024px PNG export
│   │   ├── offlineCache.ts             # Public card cache helper (calls lib/storage.ts)
│   │   ├── logger.ts                   # Redacted structured client logger
│   │   └── reducedMotion.ts            # prefers-reduced-motion media query helper
│   ├── services/
│   │   ├── adapter.ts                  # DataAdapter interface and factory
│   │   ├── appsScriptAdapter.ts        # Fetch client (text/plain POST, 12s timeout, redirect follow)
│   │   ├── localDemoAdapter.ts         # Local Demo adapter (uses lib/storage.ts, zero credentials)
│   │   ├── demoSeed.ts                 # Seeded SPMC SKTI sample cards
│   │   └── sessionStore.ts             # Session token lifecycle (uses lib/storage.ts)
│   ├── hooks/
│   │   ├── useHashRoute.ts             # Typed hash router state and navigation helper
│   │   ├── useOnlineStatus.ts          # Browser online and offline state hook
│   │   └── useCards.ts                 # Data-fetching and mutation hooks wrapping DataAdapter
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AdminShell.tsx          # Header, nav, Demo Mode banner, Sign Out, Reset Demo
│   │   │   ├── PublicHeader.tsx        # Compact clinical SPMC SKTI no-photo header
│   │   │   └── ErrorBoundary.tsx       # Root crash fallback with recovery action
│   │   ├── cards/
│   │   │   ├── StatusPill.tsx          # Status badge (available, assigned, inactive, lost)
│   │   │   ├── PublicCardSurface.tsx   # Reusable no-photo card renderer
│   │   │   ├── SubLinkListEditor.tsx   # Add, edit, toggle, delete, Up/Down reorder sub-links
│   │   │   ├── ReassignCardModal.tsx   # Renal Crimson (#9E1418) Clear/Reassign confirmation dialog
│   │   │   └── QrCodeModal.tsx         # QRCodeSVG, color switcher, SVG/PNG export, badge link
│   │   ├── print/
│   │   │   └── PrintableBadge.tsx      # CR80 / clinical @media print badge layout
│   │   └── ui/
│   │       ├── Modal.tsx               # Focus-trapped accessible dialog with Escape dismissal
│   │       ├── Skeletons.tsx           # Layout-matched loading skeletons (CLS <= 0.1)
│   │       └── ToastRegion.tsx         # Accessible aria-live status announcements
│   └── pages/
│       ├── PublicCardPage.tsx          # #/c/:slug
│       ├── AdminLoginPage.tsx          # #/admin/login
│       ├── AdminDirectoryPage.tsx      # #/admin
│       ├── AdminCardEditorPage.tsx     # #/admin/cards/new and #/admin/cards/:id
│       ├── AdminBadgePage.tsx          # #/admin/badge/:id
│       └── AdminAuditLogPage.tsx       # #/admin/audit
├── tests/
│   ├── validation.test.ts              # URL allowlist, slug rules, formula-injection tests
│   ├── privacy.test.ts                 # notes stripping, show_* filtering, lost/inactive withholding
│   ├── localDemoAdapter.test.ts        # CRUD, auth, reassignment immutability, AuditLog tests
│   ├── offlineCache.test.ts            # Public cache read, write, expiry, fallback tests
│   └── qrExport.test.ts                # SVG serializer and filename sanitization tests
├── index.html                          # lang="en", noindex/nofollow, root mount
├── package.json
├── tsconfig.json
└── vite.config.ts                      # base: './', @tailwindcss/vite, Vitest config
```

Notes on reconciliation with `plan.md` Section 2:
- `src/styles/tokens.css` is added as the dedicated Tailwind CSS v4 `@theme` source of truth imported by `src/index.css`.
- `src/lib/storage.ts` is added as the sole module permitted to touch `localStorage` and `sessionStorage`.
- `src/hooks/` is added so UI pages and components read state through hooks rather than calling adapters directly.
- `src/pages/AdminBadgePage.tsx` is added to serve the dedicated `#/admin/badge/:id` print badge route.

---

## 2. Module Dependency Boundaries

Dependencies flow strictly downward.
Lower layers must never import from higher layers.

```text
Layer 1: UI (src/pages/*, src/components/*)
    |
    v
Layer 2: Hooks and State (src/hooks/*)
    |
    v
Layer 3: Domain and Adapters (src/services/*)
    |
    v
Layer 4: Core Utilities and Contracts (src/lib/*, src/types/*)
```

| Code | Rule | Allowed | Forbidden |
| :--- | :--- | :--- | :--- |
| `B1` | UI layer imports | `src/hooks/*`, `src/components/*`, `src/lib/validation.ts`, `src/lib/qrExport.ts`, `src/lib/reducedMotion.ts`, `src/types/*` | Direct `fetch()`, direct `localStorage` or `sessionStorage`, direct `services/appsScriptAdapter` or `services/localDemoAdapter` imports |
| `B2` | Hooks layer imports | `src/services/adapter.ts`, `src/services/sessionStore.ts`, `src/lib/*`, `src/types/*` | Imports from `src/pages/*` or `src/components/*`, direct `localStorage` or `sessionStorage` |
| `B3` | Services layer imports | `src/lib/*`, `src/types/*`, sibling `src/services/*` | Imports from `src/pages/*`, `src/components/*`, `src/hooks/*`, direct `localStorage` or `sessionStorage` |
| `B4` | Storage isolation | `src/lib/storage.ts` only | Any reference to `localStorage` or `sessionStorage` outside `src/lib/storage.ts` |
| `B5` | Network isolation | `src/services/appsScriptAdapter.ts` (API calls) and `src/lib/qrExport.ts` (local emblem data URI fetch) | Direct `fetch(` inside `src/pages/*`, `src/components/*`, or `src/hooks/*` |
| `B6` | Core layer imports | `src/types/*` and external zero-cost libraries (`zod`) | Imports from `src/services/*`, `src/hooks/*`, `src/components/*`, `src/pages/*` |
| `B7` | Types layer imports | Type-only imports from sibling `src/types/*` | Any runtime import or side effect |
| `B8` | Component responsibility cap | Focused UI modules (`<= 300` lines per component, `<= 1` primary responsibility) | Monolithic page files mixing API calls, validation logic, and print markup |

---

## 3. Tailwind CSS v4 Token Source of Truth (`src/styles/tokens.css`)

All design tokens live exclusively inside `src/styles/tokens.css` under Tailwind CSS v4 `@theme`.
Components must reference Tailwind theme utility classes or CSS custom properties (`var(--color-*)`), never raw arbitrary hex strings or banned generic colors (such as purple `#8b5cf6`).

| Code | CSS Variable | Hex Value | Tailwind Role |
| :--- | :--- | :--- | :--- |
| `T01` | `--color-teal-primary` | `#1A6B78` | Primary action, active nav, NFC accent |
| `T02` | `--color-teal-dark` | `#145560` | Primary hover and active press |
| `T03` | `--color-teal-mist` | `#E8F3F5` | Selected chips, light badge fills |
| `T04` | `--color-clinical-green` | `#3B6E4C` | Assigned or active status pill, save confirmation |
| `T05` | `--color-soft-green` | `#EAF3ED` | Active status badge background tint |
| `T06` | `--color-soft-sage` | `#B5D1B8` | Card frame rings, clinical dividers |
| `T07` | `--color-renal-crimson` | `#9E1418` | Lost or revoked state, destructive dialogs only |
| `T08` | `--color-soft-crimson` | `#FCEBEC` | Alert banner and lost-card tint |
| `T09` | `--color-deep-navy` | `#121A4A` | Headings, card titles, primary QR foreground |
| `T10` | `--color-ink-body` | `#334155` | Body copy and profile values |
| `T11` | `--color-ink-muted` | `#64748B` | Labels, timestamps, helper text |
| `T12` | `--color-surface` | `#FFFFFF` | Card surfaces, modals, QR quiet zone |
| `T13` | `--color-canvas` | `#F4F7F7` | Application page background |
| `T14` | `--color-border-cool` | `#D8E4E6` | Table rules, input borders, section dividers |

Note: `src/styles/tokens.css` is the only file permitted to declare these raw palette hex values.
QR SVG components (`src/components/cards/QrCodeModal.tsx`, `src/lib/qrExport.ts`) may read resolved token constants (`#121A4A`, `#1A6B78`, `#FFFFFF`) when serializing standalone SVG/PNG output that lacks document CSS context.

---

## 4. Hash-Route Contract

All navigation uses URL hash fragments so GitHub Pages serves every route without server rewrites or HTTP `404` responses.

| Code | Route Pattern | Page Component | Auth Required | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `RT1` | `#/c/:slug` | `PublicCardPage.tsx` | No | Public read-only NFC tap and QR scan destination |
| `RT2` | `#/admin/login` | `AdminLoginPage.tsx` | No | Single-admin sign-in and Local Demo Mode entry |
| `RT3` | `#/admin` | `AdminDirectoryPage.tsx` | Yes | Admin card inventory, search, filters, quick actions |
| `RT4` | `#/admin/cards/new` | `AdminCardEditorPage.tsx` | Yes | Create new physical NFC card record |
| `RT5` | `#/admin/cards/:id` | `AdminCardEditorPage.tsx` | Yes | Edit card profile, privacy flags, sub-links, Clear/Reassign |
| `RT6` | `#/admin/badge/:id` | `AdminBadgePage.tsx` | Yes | Dedicated printable CR80 / clinical ID badge view |
| `RT7` | `#/admin/audit` | `AdminAuditLogPage.tsx` | Yes | Reverse-chronological admin audit log viewer |

Fallback rules:
- Empty hash (`""` or `"#/"`) redirects to `#/admin` when authenticated or `#/admin/login` otherwise.
- Unknown `#/c/:slug` renders a calm clinical not-found card without leaking admin state.
- Unknown `#/admin/*` route redirects to `#/admin` (or `#/admin/login` when unauthenticated).
- Unauthenticated visit to `RT3` through `RT7` redirects to `#/admin/login` with a safe return target.

---

## 5. Relative GitHub Pages Subpath Rules

GitHub Pages project sites serve the app under `https://<user>.github.io/<repo>/`.
Every asset, service worker, and route reference must survive arbitrary subpath prefixes.

1. `vite.config.ts` must set `base: './'`.
2. `src/main.tsx` or `src/lib/offlineCache.ts` must register the Service Worker with a relative URL and scope: `navigator.serviceWorker.register('./sw.js', { scope: './' })`.
3. `public/sw.js` must resolve every precache and fallback path against `self.registration.scope` (`./`, `./index.html`, `./brand/spmc-skti-logo.jpg`).
4. `src/`, `index.html`, and `public/sw.js` must never use root-absolute paths starting with `/assets/`, `/brand/`, `/sw.js`, or `/index.html`.
5. Brand asset references inside React must use `./brand/spmc-skti-logo.jpg`.
6. QR target URLs must be built from `${window.location.origin}${window.location.pathname}#/c/${slug}` so the full repository subpath is preserved.
7. `public/sw.js` must never intercept `POST` requests or cross-origin Google Apps Script requests (`script.google.com`, `script.googleusercontent.com`).

---

## 6. Security, Privacy, and Zero-Photo Guardrails

1. Plaintext admin passwords (including `sktidvo`), hashes, salts, and signing secrets must never appear anywhere in `src/`, `public/`, `index.html`, or `dist/`.
2. `src/` must never use `dangerouslySetInnerHTML`, `innerHTML`, `eval(`, or `new Function(`.
3. External sub-links rendered in UI must include `rel="noopener noreferrer"` and accept only `https:`, `http:`, `tel:`, or `mailto:` schemes.
4. No `<input type="file">`, camera capture control, avatar URL field, or circular photo placeholder may exist anywhere in `src/`.
5. `index.html` must include `<meta name="robots" content="noindex, nofollow">` and `public/robots.txt` must disallow all crawling.
6. All animations must use GPU-composited `transform` and `opacity` only, with `prefers-reduced-motion: reduce` fallback.

---

## 7. Validation Workflow

Agent 7 (Anti-Slop Enforcer) validates this specification by evaluating `architecture-rules.json` against `src/`, `public/`, `index.html`, and built `dist/`.
Any rule with severity `error` blocks release until resolved.
