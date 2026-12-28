# Anti-Slop and Architecture Audit Report: watcher-id

Project: `watcher-id` (SPMC SKTI Watcher ID)
Auditor: Agent 7 (Anti-Slop Enforcer), BuildMe v5 Phase 3/5
Audit Date: 2026-12-28
Scope: `src/`, `public/`, `google-apps-script/`, `index.html`, `dist/`, `vite.config.ts`, `architecture-rules.json`, `VOICE.md`
Verdict: **PASS** (0 BLOCK, 2 ARCH WARN, 4 Detector WARN)

## 1. Executive Summary

All 20 error-level architecture rules (`ARCH-001` through `ARCH-019`, `ARCH-022`) pass on disk with 0 blocking violations.
Both warning-level architecture rules (`ARCH-020`, `ARCH-021`) report truthful non-blocking warnings.
Across the 13 deterministic anti-slop detectors, 9 pass cleanly, 4 report non-blocking warnings, and 0 block release.
The built bundle in `dist/` matches `public/` byte-for-byte on static assets, preserves relative `./` subpath links, enforces `noindex, nofollow`, excludes banned purple/indigo hues, and leaks zero plaintext credentials.

| Category | Total | PASS | WARN | BLOCK |
| :--- | ---: | ---: | ---: | ---: |
| Architecture Rules (`ARCH-001`..`ARCH-022`) | 22 | 20 | 2 | 0 |
| Anti-Slop Detectors (`D01`..`D13`) | 13 | 9 | 4 | 0 |
| Combined Totals | 35 | 29 | 6 | 0 |

## 2. Architecture Rules Audit (`ARCH-001`..`ARCH-022`)

Every rule in `architecture-rules.json` ran directly against files on disk with Node.js checks.

| Rule ID | Severity | Status | Files Scanned | Exact Evidence and Citations |
| :--- | :--- | :--- | ---: | :--- |
| `ARCH-001` | error | PASS | 15 | 0 violations in `src/pages/` and `src/components/`. UI imports only `services/apiClient` (`isDemoMode`) or hooks, never concrete adapters or seed data. |
| `ARCH-002` | error | PASS | 6 | 0 violations in `src/lib/` and `src/types/`. No imports from `services/`, `hooks/`, `components/`, or `pages/`. |
| `ARCH-003` | error | PASS | 3 | 0 violations in `src/services/`. No imports from `hooks/`, `components/`, or `pages/`. |
| `ARCH-004` | error | PASS | 4 | 0 violations in `src/hooks/`. No imports from `components/` or `pages/`. |
| `ARCH-005` | error | PASS | 19 | 0 direct `fetch()` calls in `src/pages/`, `src/components/`, or `src/hooks/`. Network calls route through `src/services/gasAdapter.ts:144,167`. |
| `ARCH-006` | error | PASS | 29 | 0 direct `localStorage` or `sessionStorage` calls outside `src/lib/storage.ts`. Storage access is centralized at `src/lib/storage.ts:14`. |
| `ARCH-007` | error | PASS | 43 | 0 occurrences of `sktidvo` across `src/`, `public/`, `index.html`, `dist/`, and `google-apps-script/`. |
| `ARCH-008` | error | PASS | 30 | 0 occurrences of `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `eval(`, or `new Function(` in `src/`. |
| `ARCH-009` | error | PASS | 15 | 1 `target="_blank"` link at `src/components/PublicCardSurface.tsx:224`, paired with `rel="noopener noreferrer"` at `src/components/PublicCardSurface.tsx:225`. |
| `ARCH-010` | error | PASS | 1 | Matched `base: './'` at `vite.config.ts:7`. |
| `ARCH-011` | error | PASS | 30 | Matched `navigator.serviceWorker.register('./sw.js', { scope: './' })` at `src/main.tsx:22`. |
| `ARCH-012` | error | PASS | 35 | 0 root-absolute `/assets/`, `/brand/`, `/sw.js`, or `/index.html` strings in `src/`, `public/sw.js`, or `index.html`. |
| `ARCH-013` | error | PASS | 1 | 0 root-absolute `/assets/` or `/brand/` attributes in `dist/index.html`. All links use `./brand/spmc-skti-logo.jpg` (`dist/index.html:9`) and `./assets/...` (`dist/index.html:17-18`). |
| `ARCH-014` | error | PASS | 1 | Matched `@theme {` at `src/styles/tokens.css:3`. |
| `ARCH-015` | error | PASS | 1 | All 14 required SPMC SKTI brand hex tokens found in `src/styles/tokens.css:5-18`. |
| `ARCH-016` | error | PASS | 34 | 0 banned purple, violet, fuchsia, or indigo hexes or utility classes across `src/` and `dist/assets/index-Cx-JEwKi.css`. |
| `ARCH-017` | error | PASS | 30 | 0 `type="file"` inputs and 0 `avatarUrl`, `photoUrl`, `profilePhoto`, `avatar_url`, or `photo_url` fields in `src/`. |
| `ARCH-018` | error | PASS | 2 | Matched `<meta name="robots" content="noindex, nofollow" />` at `index.html:6` and `dist/index.html:6`. |
| `ARCH-019` | error | PASS | 2 | All 6 route contracts (`/c/`, `/admin`, `/admin/login`, `/admin/cards/`, `/admin/badge/`, `/admin/audit`) implemented in `src/hooks/useHashRoute.ts:23-61` and routed in `src/App.tsx:48-174`. |
| `ARCH-020` | warning | WARN | 15 | 3 of 15 component/page files exceed 300 lines. See Section 3 for the complete line-count table. |
| `ARCH-021` | warning | WARN | 0 | `src/index.css` does not exist on disk. `src/main.tsx:3-5` imports `./styles/tokens.css`, `./styles/motion.css`, and `./styles/print.css` directly. No raw theme duplication exists. |
| `ARCH-022` | error | PASS | 3 | Matched `prefers-reduced-motion: reduce` at `src/styles/tokens.css:98` and `src/styles/motion.css:162`, compiled into 2 media blocks in `dist/assets/index-Cx-JEwKi.css`. Truthful note: `src/styles/print.css` (67 lines, print-only stylesheet with zero animations or transitions) omits this media query, and `.animate-pulse` is not overridden in `src/styles/motion.css:162-189`. |

## 3. Component and Page Line Counts (`ARCH-020`)

Limit is 300 physical lines (warning severity).
3 files exceed 300 lines, and 12 files stay under the limit.

| File | Total Lines | Non-Empty Lines | Status |
| :--- | ---: | ---: | :--- |
| `src/pages/AdminCardEditorPage.tsx` | 426 | 405 | WARN (+126 over 300) |
| `src/components/CardForm.tsx` | 338 | 323 | WARN (+38 over 300) |
| `src/pages/AdminDirectoryPage.tsx` | 325 | 304 | WARN (+25 over 300) |
| `src/components/LinksEditor.tsx` | 285 | 273 | PASS |
| `src/components/PublicCardSurface.tsx` | 281 | 264 | PASS |
| `src/components/QrCodeModal.tsx` | 213 | 200 | PASS |
| `src/pages/AdminLoginPage.tsx` | 157 | 146 | PASS |
| `src/pages/AdminBadgePage.tsx` | 152 | 140 | PASS |
| `src/pages/AdminAuditPage.tsx` | 135 | 124 | PASS |
| `src/components/AdminShell.tsx` | 119 | 110 | PASS |
| `src/components/ConfirmDialog.tsx` | 116 | 107 | PASS |
| `src/pages/PublicCardPage.tsx` | 115 | 107 | PASS |
| `src/components/Toast.tsx` | 77 | 68 | PASS |
| `src/components/ErrorBoundary.tsx` | 58 | 50 | PASS |
| `src/components/StatusBadge.tsx` | 44 | 41 | PASS |

## 4. Deterministic Anti-Slop Detectors (`D01`..`D13`)

| ID | Detector | Status | Hits | Exact Citations and Technical Assessment |
| :--- | :--- | :--- | ---: | :--- |
| `D01` | Visual defaults | PASS | 0 | `index.html:12-15` loads `Plus Jakarta Sans` and `JetBrains Mono`. `src/styles/tokens.css:5-18` defines all 14 SPMC SKTI brand tokens. No generic default Tailwind `bg-blue-*`, `bg-gray-*`, or `bg-slate-*` card shells. `Roboto` appears only as a system fallback at `src/styles/tokens.css:35`. |
| `D02` | Purple/indigo/violet gradients | PASS | 0 | 0 purple, indigo, violet, or fuchsia hues in `src/`, `public/`, `google-apps-script/`, `index.html`, or `dist/`. The sole `linear-gradient()` at `src/styles/motion.css:120` is a single-pass translucent white sheen. |
| `D03` | Generic AI hero banners | PASS | 0 | 0 SaaS hero sections, marketing hype headlines, or landing-page CTAs. Public NFC scans render directly into the 440px credential card (`src/pages/PublicCardPage.tsx:16`). |
| `D04` | Blank photo circles | PASS | 0 | All 19 `rounded-full` usages are verified SPMC SKTI institutional seals, status pills/dots, filter chips, or icon alert circles. Zero blank user avatars, zero file upload inputs, and zero photo fields. |
| `D05` | Fake metrics / lorem ipsum | PASS | 0 | 0 lorem ipsum strings, 0 fabricated KPI counters, and 0 `TODO`/`FIXME` placeholders. Synthetic records in `src/lib/seedData.ts` carry explicit `(Demo Data)` labels, `Demo Case` titles, and `isDemoData: true`. |
| `D06` | Banned buzzwords and `VOICE.md` copy | WARN | 5 | 0 banned marketing, SaaS, or AI buzzwords from `VOICE.md` Section 10. 0 exclamation marks in clinical notices and 0 emoji in UI files. Non-blocking `VOICE.md` drift found in 5 client locations plus 2 backend comment/seed lines: em dashes at `src/components/AdminShell.tsx:37` and `src/pages/PublicCardPage.tsx:19` (also present in `dist/assets/index-D7k53Sao.js`), semicolons in audit summary strings at `src/lib/seedData.ts:281` and `src/services/localDemoAdapter.ts:377`, forbidden word `Visitor` instead of `Watcher` at `src/lib/seedData.ts:172`, plus backend em dashes at `google-apps-script/Code.gs:2,113`. |
| `D07` | Excessive drop shadows / blur bloat | PASS | 0 | 0 `backdrop-blur`, `blur-*`, `shadow-xl`, `shadow-2xl`, `shadow-lg`, or `drop-shadow` utilities. All 5 component shadow bindings use the quiet clinical tokens in `src/styles/tokens.css:46-49`. Print removes shadows at `src/styles/print.css:56,62`. |
| `D08` | Inconsistent border radii | WARN | 29 | `src/styles/tokens.css:39-43` declares 5 radii (`16px`, `12px`, `10px`, `6px`, `9999px`) plus `3mm` print (`src/styles/print.css:12`). 29 utility classes drift to off-scale `8px` and `4px` values: 17 `rounded-[8px]` (`src/components/LinksEditor.tsx:125,138,158,243,252,259,271`, `src/pages/AdminAuditPage.tsx:63`, `src/pages/AdminCardEditorPage.tsx:335,344`, `src/pages/AdminDirectoryPage.tsx:212,221,229,237,246,257,265`), 10 `rounded-lg` (`src/components/ConfirmDialog.tsx:82`, `src/components/LinksEditor.tsx:179,188,197,220`, `src/components/PublicCardSurface.tsx:238`, `src/components/QrCodeModal.tsx:107`, `src/pages/AdminCardEditorPage.tsx:393`, `src/pages/AdminDirectoryPage.tsx:297`, `src/pages/PublicCardPage.tsx:40`), and 2 bare `rounded` (`src/pages/AdminBadgePage.tsx:114,126`). |
| `D09` | Crimson overuse | PASS | 0 | All 42 crimson references (`renal-crimson`, `soft-crimson`, `#EBB4B6`) stay strictly within sanctioned semantic roles: lost pass notice and status badge (`src/components/StatusBadge.tsx:29-30`, `src/components/PublicCardSurface.tsx:147`), emergency sub-link highlight (`src/components/PublicCardSurface.tsx:233-260`), destructive delete/reassign actions (`src/components/ConfirmDialog.tsx:64,106`, `src/pages/AdminCardEditorPage.tsx:320-344`, `src/pages/AdminDirectoryPage.tsx:257,265`), and error/offline alerts (`src/components/AdminShell.tsx:45`, `src/pages/AdminLoginPage.tsx:82,91`). Zero branding or decorative misuse. |
| `D10` | Infinite animation loops | WARN | 11 | 0 decorative infinite loops in custom CSS (`src/styles/motion.css` runs all `.skti-*` animations once with `1 forwards` or `both`). 11 loading skeleton elements use Tailwind `animate-pulse` (`pulse 2s infinite` in `dist/assets/index-Cx-JEwKi.css`) at `src/pages/AdminAuditPage.tsx:78`, `src/pages/AdminBadgePage.tsx:54`, `src/pages/AdminCardEditorPage.tsx:230`, `src/pages/AdminDirectoryPage.tsx:159`, and `src/pages/PublicCardPage.tsx:54,56,57,59,61,62,63`. |
| `D11` | Missing reduced-motion | WARN | 2 | Custom motion classes and smooth scrolling are covered by `@media (prefers-reduced-motion: reduce)` at `src/styles/tokens.css:98-102` and `src/styles/motion.css:162-189`. Gap 1: `.animate-pulse` (11 loading skeletons) is not stopped inside `prefers-reduced-motion: reduce` in `src/styles/motion.css` or `dist/assets/index-Cx-JEwKi.css`. Gap 2: `src/styles/print.css` has no `prefers-reduced-motion` rule because it defines zero animations or transitions. |
| `D12` | Root-absolute subpath breaks | PASS | 0 | 0 root-absolute path breaks in `src/`, `public/`, `index.html`, or `dist/`. `vite.config.ts:7` sets `base: './'`, `public/manifest.webmanifest:5-13` uses `./` and `./brand/spmc-skti-logo.jpg`, `public/sw.js:3-8` precaches `./` paths resolved against `self.registration.scope`, and `dist/sw.js`, `dist/manifest.webmanifest`, `dist/robots.txt`, and `dist/brand/spmc-skti-logo.jpg` match `public/` exactly. |
| `D13` | Plaintext secrets / passwords | PASS | 0 | 0 plaintext secrets, API keys, private keys, or `sktidvo` references across `src/`, `public/`, `google-apps-script/`, `index.html`, and `dist/`. `google-apps-script/Code.gs:142-163` hashes admin passwords with salted SHA-256 in Script Properties and warns below 12 characters. `src/pages/AdminLoginPage.tsx:21` initializes password state to `''`. |

## 5. Recommended Non-Blocking Cleanup Items

1. Replace the em dashes in `src/components/AdminShell.tsx:37` and `src/pages/PublicCardPage.tsx:19` with colons or hyphens, replace the semicolons in `src/lib/seedData.ts:281` and `src/services/localDemoAdapter.ts:377` with periods, and rename `Visitor Meal & Pass Request` to `Watcher Meal & Pass Request` at `src/lib/seedData.ts:172`.
2. Add `.animate-pulse { animation: none !important }` inside `@media (prefers-reduced-motion: reduce)` in `src/styles/motion.css:162-189` so loading skeletons respect reduced-motion preferences.
3. Standardize the 27 `8px` (`rounded-[8px]` and `rounded-lg`) and 2 `4px` (`rounded`) utilities to the declared `10px` (`rounded-[10px]`) or `6px` (`rounded-md`) tokens in `src/styles/tokens.css:39-43`.
4. Split `src/pages/AdminCardEditorPage.tsx` (426 lines), `src/components/CardForm.tsx` (338 lines), and `src/pages/AdminDirectoryPage.tsx` (325 lines) below 300 lines if further features are added, and optionally add a thin `src/index.css` wrapper importing `./styles/tokens.css` to clear `ARCH-021`.

## 6. Final Verdict

**PASS** (0 BLOCK violations across 22 architecture rules and 13 anti-slop detectors, 6 non-blocking WARN items documented with exact file and line citations).
