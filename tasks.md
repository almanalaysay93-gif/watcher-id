# Implementation Tasks: `watcher-id`

Document revision: `1.1`
Feature ID: `watcher-id-v1`
Date: `2026-12-28`
Planning mode: `Mode: Buildme Markdown adapter; native Spec Kit not run`
Author: Agent 21 (Markdown Planner / Author)

---

## 1. Phase Status and Prerequisites

### Completed Pre-Planning Work (Phase 1)
- Agent 15 (Competitor Researcher): Completed `research/FEATURE_APPROACHES.md`.
- Agent 11 (Reference Analyzer): Completed `REFERENCES.md` and `research/FEATURE_REVIEWS.md`.

### Active Gate (Phase 2.5)
- Agent 21 (Markdown Planner / Author): Authored `project_context.md`, `constitution.md`, `spec.md`, `plan.md`, and `tasks.md`.
- Agent 22 (Independent Planning Reviewer): Must review all five files and write `planning-review.md` with verdict `PASS` before `T001` begins.

### Out-of-Scope / Post-Deploy Agents
- Agent 14 (ADK Agent Builder): `not-applicable` (user confirmed no AI).
- Agent 13 (Post-Launch Monitor): `blocked` pending an authorized live GitHub Pages URL (`monitor/MONITOR.md`).

---

## 2. Sequential Task Queue (`T001` to `T024`)

Tasks marked `[P]` may execute in parallel with sibling `[P]` tasks once their listed dependencies complete and their allowed file scopes remain disjoint.

### `T001`: Architecture Specification and Boundary Rules
- **Owner:** Agent 20 (Architecture)
- **Depends on:** Agent 22 `PASS` in `planning-review.md`
- **Links:** `C7`, `NFR-007`, `plan.md` Sections 1, 2
- **Allowed files / Outputs:** `architecture.md`, `architecture-rules.json`
- **Scope:** Formalize module boundaries (`pages` -> `components` -> `services` -> `lib`/`types`), ban direct `fetch` calls inside UI components, ban `dangerouslySetInnerHTML`, and enforce zero-photo and relative-path rules in `architecture-rules.json`.
- **Verification:** Confirm `architecture-rules.json` is valid JSON (`node -e "JSON.parse(require('fs').readFileSync('architecture-rules.json','utf8'))"`) and matches `plan.md` Section 2 tree.

### `T002` `[P]`: Product and Visual Design Direction
- **Owner:** Agent 1 (Impeccable Director)
- **Depends on:** `T001`
- **Links:** `C5`, `C6`, `US-001`, `US-003`, `US-004`, `US-007`, `plan.md` Section 8
- **Allowed files / Outputs:** `PRODUCT.md`, `DESIGN.md`
- **Scope:** Codify the SPMC SKTI light clinical design tokens, typography hierarchy, no-photo card header anatomy, status pill visual matrix, mobile 390px and desktop 1440px layouts, and printable badge dimensions.
- **Verification:** Confirm every SPMC SKTI hex token from `project_context.md` Section 6 appears in `DESIGN.md` with explicit contrast pairings and zero photo/avatar slots.

### `T003` `[P]`: Clinical Microcopy and Voice Specification
- **Owner:** Agent 9 (Content Voice)
- **Depends on:** `T001`
- **Links:** `C1`, `C2`, `C5`, `US-001`..`US-008`, `FR-009`, `FR-015`
- **Allowed files / Outputs:** `VOICE.md`
- **Scope:** Author final clinical UI microcopy for public NFC cards, `lost`/`inactive` notices, offline banners, `Local Demo Mode` banner, Clear/Reassign confirmation dialog, validation errors, and weak-password rotation warnings.
- **Verification:** Review `VOICE.md` for concise, calm clinical wording with zero placeholders (`Lorem ipsum`) and zero em dashes or emoji.

### `T004` `[P]`: State Architecture and Google Apps Script Backend
- **Owner:** Agent 17 (State + Data)
- **Depends on:** `T001`
- **Links:** `C1`, `C2`, `C3`, `C4`, `FR-002`, `FR-003`, `FR-012`, `FR-013`, `FR-014`, `NFR-004`, `NFR-005`, `plan.md` Sections 3, 4
- **Allowed files / Outputs:** `state-architecture.md`, `google-apps-script/Code.gs`, `google-apps-script/SETUP.md`
- **Scope:** Document client state ownership and write the complete Apps Script Web App (`Code.gs`) implementing 3-tab Sheets CRUD (`Cards`, `Links`, `AuditLog`), `PropertiesService` salted SHA-256 auth via canonical helper `setAdminPassword(password)`, `CacheService` expiring tokens (6h rolling / 8h max) + 5-attempt lockout, `LockService.getScriptLock().tryLock(10000)` returning `LOCK_BUSY` on `false` with `try/finally` release after acquisition, `mark_lost` audit action when `updateCard` transitions status to `lost`, `text/plain` POST parsing, formula-injection guard, URL allowlist, and server-side public privacy projection, plus `SETUP.md` with weak-password warning for `sktidvo`.
- **Verification:** Static syntax check (`node --check` on extracted JS helpers or review of `Code.gs`), verify every action in `plan.md` Section 4.3 exists, and verify zero hardcoded secrets.

### `T005` `[P]`: Caching and Offline Strategy Specification
- **Owner:** Agent 18 (Caching + Offline)
- **Depends on:** `T001`
- **Links:** `C7`, `US-008`, `FR-016`, `NFR-001`, `plan.md` Section 7
- **Allowed files / Outputs:** `caching-strategy.md`
- **Scope:** Specify versioned Service Worker precache and runtime caching rules, cross-origin Apps Script bypass rules, `localStorage` public card cache schema and eviction policy, and offline banner UX states.
- **Verification:** Confirm `caching-strategy.md` explicitly excludes admin `POST` mutations from Service Worker caching and documents cache version bump invalidation.

### `T006` `[P]`: Observability and Rollback Specification
- **Owner:** Agent 19 (Observability)
- **Depends on:** `T001`
- **Links:** `C1`, `NFR-004`, `NFR-005`, `plan.md` Section 10
- **Allowed files / Outputs:** `observability-setup.md`, `rollback-plan.md`
- **Scope:** Define structured client logging with redaction rules (tokens, passwords, sensitive patient fields), root ErrorBoundary fallback contract, connection health ping diagnostic, and GitHub Pages + Apps Script version rollback procedures.
- **Verification:** Confirm redaction list covers `token`, `password`, `secret`, `patient_label`, and `contact_number`, and rollback plan covers static SPA, SW cache, and Apps Script deployment versions.

### `T007`: Frontend Project Scaffold, Tokens, and Hash Router
- **Owner:** Agent 2 (Frontend Architect)
- **Depends on:** `T001`, `T002`
- **Links:** `C6`, `C7`, `C8`, `FR-001`, `NFR-006`, `NFR-007`, `NFR-008`, `plan.md` Sections 1, 2
- **Allowed files / Outputs:** `rendering-decision.md`, `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`
- **Scope:** Initialize Vite + React + TypeScript + Tailwind CSS v4 (`tailwindcss` v4 + `@tailwindcss/vite`) project with `qrcode.react`, `zod`, `lucide-react`, and `vitest`, configure `base: './'`, emit `<meta name="robots" content="noindex, nofollow">` in `index.html`, define SPMC SKTI CSS custom properties and print media foundation, and wire hash routing for `#/c/:slug`, `#/admin/login`, `#/admin`, `#/admin/cards/new`, `#/admin/cards/:id`, and `#/admin/audit`.
- **Verification:** Run `npm install`, `npx tsc --noEmit`, and `npm run build` and confirm exit code `0`.

### `T008`: Domain Types, Validators, Privacy Guard, and Data Adapters
- **Owner:** Agent 17 (State + Data)
- **Depends on:** `T004`, `T007`
- **Links:** `C1`, `C2`, `C3`, `C4`, `FR-002`, `FR-003`, `FR-004`, `FR-013`, `FR-015`, `NFR-005`, `plan.md` Sections 3, 4
- **Allowed files / Outputs:** `src/types/watcher.ts`, `src/lib/config.ts`, `src/lib/validation.ts`, `src/lib/privacy.ts`, `src/services/adapter.ts`, `src/services/appsScriptAdapter.ts`, `src/services/localDemoAdapter.ts`, `src/services/demoSeed.ts`, `src/services/sessionStore.ts`
- **Scope:** Implement TypeScript types, Zod schemas, URL scheme allowlist, formula-injection sanitizer, public privacy projector, `AppsScriptAdapter` (`text/plain` POST + 12s timeout + `AUTH_EXPIRED` handler), `LocalDemoAdapter` with realistic seeded SKTI sample cards (assigned, available, inactive, lost) and zero-credential local demo login (one-click demo entry or username `skti` with any non-empty demo passphrase, never embedding, comparing, hashing, or hinting `sktidvo`), and `sessionStore`.
- **Verification:** Run `npx tsc --noEmit` and scan all client files under `src/` to confirm zero type errors and zero occurrences of `sktidvo`, password hashes, or signing secrets.

### `T009` `[P]`: Service Worker and Offline Public Card Cache
- **Owner:** Agent 18 (Caching + Offline)
- **Depends on:** `T005`, `T007`
- **Links:** `C7`, `US-008`, `FR-016`, `plan.md` Section 7
- **Allowed files / Outputs:** `public/sw.js`, `src/lib/offlineCache.ts`
- **Scope:** Implement versioned `public/sw.js` resolving `./`, `./index.html`, `./assets/`, and `./brand/` strictly against `self.registration.scope` (never root-absolute `/assets/*` or `/brand/*`) while bypassing `POST` and Apps Script origins, plus `src/lib/offlineCache.ts` for `localStorage` public card snapshots, online/offline status hooks, and relative SW registration (`navigator.serviceWorker.register('./sw.js', { scope: './' })`).
- **Verification:** Run `npx tsc --noEmit`, confirm `public/sw.js` parses cleanly with `node --check public/sw.js`, and verify zero root-absolute `/sw.js`, `/assets/`, or `/brand/` strings in `public/sw.js` and `src/lib/offlineCache.ts`.

### `T010` `[P]`: Redacted Logger and ErrorBoundary
- **Owner:** Agent 19 (Observability)
- **Depends on:** `T006`, `T007`
- **Links:** `NFR-004`, `NFR-005`, `plan.md` Section 10
- **Allowed files / Outputs:** `src/lib/logger.ts`, `src/components/layout/ErrorBoundary.tsx`
- **Scope:** Implement redacted structured client logger and accessible root React `ErrorBoundary` with clinical recovery screen and reload button, wired into `src/App.tsx`.
- **Verification:** Run `npx tsc --noEmit` and verify redaction strips sensitive keys in unit assertions.

### `T011`: Public NFC Tap / View Page (`#/c/:slug`)
- **Owner:** Agent 2 (Frontend Architect)
- **Depends on:** `T002`, `T003`, `T008`, `T009`, `T010`
- **Links:** `C2`, `C3`, `C5`, `C6`, `US-001`, `US-008`, `FR-001`, `FR-002`, `FR-016`, `NFR-002`, `NFR-006`
- **Allowed files / Outputs:** `src/components/layout/PublicHeader.tsx`, `src/components/cards/StatusPill.tsx`, `src/components/cards/PublicCardSurface.tsx`, `src/components/ui/Skeletons.tsx`, `src/pages/PublicCardPage.tsx`
- **Scope:** Build mobile-first read-only public NFC card view with SPMC SKTI seal, no-photo clinical header, monospace card code, status pill, privacy-filtered profile fields, `>= 48px` clickable sub-link stack (`rel="noopener noreferrer"`), `lost`/`inactive`/404 screens, skeleton loader, and offline cached banner with retry.
- **Verification:** Run `npx tsc --noEmit` and `npm run build`. Verify `#/c/skti-w-001` and `#/c/unknown-slug` render cleanly in preview.

### `T012`: Admin Login and Card Directory (`#/admin/login`, `#/admin`)
- **Owner:** Agent 2 (Frontend Architect)
- **Depends on:** `T002`, `T003`, `T008`, `T010`
- **Links:** `C1`, `C5`, `C6`, `C7`, `US-002`, `US-003`, `FR-003`, `FR-004`, `FR-005`, `FR-015`
- **Allowed files / Outputs:** `src/components/layout/AdminShell.tsx`, `src/components/ui/ToastRegion.tsx`, `src/pages/AdminLoginPage.tsx`, `src/pages/AdminDirectoryPage.tsx`
- **Scope:** Build single-admin login page with session expiry notice and, when `VITE_GAS_WEB_APP_URL` is unset, an unmistakable `Local Demo Mode` notice with a one-click `Enter Local Demo Admin` button (never showing or hinting `sktidvo`), AdminShell with navigation and connection health pill, and responsive Card Directory (1440px table/grid and 390px card stack) with live search, status filter chips, summary counts, `Copy NFC URL`, `QR Code`, `Preview`, `Edit`, and empty/reset-filter states.
- **Verification:** Run `npx tsc --noEmit` and `npm run build`. Verify login redirect, search and filter updates, and copy feedback.

### `T013`: Admin Card Editor, Sub-Link Manager, Clear/Reassign, and Audit Log
- **Owner:** Agent 2 (Frontend Architect)
- **Depends on:** `T011`, `T012`
- **Links:** `C2`, `C3`, `C4`, `C5`, `US-004`, `US-005`, `US-006`, `US-008`, `FR-006`, `FR-007`, `FR-008`, `FR-009`, `FR-012`
- **Allowed files / Outputs:** `src/components/ui/Modal.tsx`, `src/components/cards/SubLinkListEditor.tsx`, `src/components/cards/ReassignCardModal.tsx`, `src/pages/AdminCardEditorPage.tsx`, `src/pages/AdminAuditLogPage.tsx`
- **Scope:** Build two-column desktop (stacked mobile) Card Editor with grouped sections, 6 privacy visibility toggles, live `PublicCardSurface` preview, unsaved-changes indicator, sub-link add/edit/delete/toggle/Up-Down reorder with URL validation, `#9E1418` `Clear / Reassign Card` confirmation modal preserving `id`/`slug`/`card_code`, and Admin Audit Log view (`#/admin/audit`).
- **Verification:** Run `npx tsc --noEmit` and `npm run build`. Verify live preview mirrors toggle changes and Clear/Reassign resets assignment fields while keeping `slug`.

### `T014`: Custom Branded QR Code Modal, SVG/PNG Export, and Printable Badge
- **Owner:** Agent 2 (Frontend Architect)
- **Depends on:** `T012`, `T013`
- **Links:** `C5`, `C6`, `US-007`, `FR-010`, `FR-011`, `plan.md` Section 5
- **Allowed files / Outputs:** `src/lib/qrExport.ts`, `src/components/cards/QrCodeModal.tsx`, `src/components/print/PrintableBadge.tsx`
- **Scope:** Implement `qrcode.react` `QRCodeSVG` modal with selectable permanent NFC URL, `#121A4A`/`#1A6B78` foreground switcher, optional centered SPMC SKTI seal converted to base64 data URI, lossless `.svg` download, `1024x1024` `.png` canvas download, scan-test reminder, and `@media print` clinical ID badge view.
- **Verification:** Run `npx tsc --noEmit` and `npm run build`. Verify SVG and PNG export functions produce valid blobs without tainted-canvas errors.

### `T015`: Premium Motion Choreography and Reduced-Motion Fallback
- **Owner:** Agent 5 (Motion Specialist)
- **Depends on:** `T011`, `T012`, `T013`, `T014`
- **Links:** `C6`, `NFR-003`, `plan.md` Section 6
- **Allowed files / Outputs:** `src/lib/reducedMotion.ts`, motion styles in `src/index.css` and component classes, `motion-report.md`
- **Scope:** Implement GPU-composited (`transform`/`opacity` only) NFC tap pulse halo, staggered directory and sub-link reveals, spring micro-interactions, QR modal transition, and subtle clinical header sheen, with complete `prefers-reduced-motion: reduce` fallback and report evidence.
- **Verification:** Inspect CSS keyframes and transitions to verify zero layout-thrashing properties (`width`/`height`/`top`/`left`), verify reduced-motion media query disables transforms/loops, and run `npm run build`.

### `T016` `[P]`: Private Non-Indexable SEO and Robots Verification
- **Owner:** Agent 6 (AI Discoverability)
- **Depends on:** `T007`, `T011`
- **Links:** `C8`, `NFR-008`, `plan.md` Section 9
- **Allowed files / Outputs:** `public/robots.txt`, `SEO_AUDIT.md`
- **Scope:** Create `public/robots.txt` (`User-agent: *` and `Disallow: /`), confirm `<meta name="robots" content="noindex, nofollow">` in built `dist/index.html`, confirm zero public sitemap or tracking scripts, and document the reasoned private exclusion in `SEO_AUDIT.md`.
- **Verification:** Run `npm run build` and confirm `dist/robots.txt` contains `Disallow: /` and `dist/index.html` contains `noindex, nofollow`.

### `T017`: Automated Unit and Adapter Test Suite
- **Owner:** Agent 17 (State + Data)
- **Depends on:** `T008`, `T009`, `T014`
- **Links:** `C1`, `C2`, `C3`, `C4`, `FR-002`, `FR-009`, `FR-013`, `FR-015`, `FR-016`, `NFR-007`, `plan.md` Section 11
- **Allowed files / Outputs:** `tests/validation.test.ts`, `tests/privacy.test.ts`, `tests/localDemoAdapter.test.ts`, `tests/offlineCache.test.ts`, `tests/qrExport.test.ts`
- **Scope:** Write and execute Vitest suites testing URL scheme allowlist and rejections, formula-injection prefixing, `notes` stripping, `show_*` privacy projection, `lost`/`inactive` withholding, Clear/Reassign immutability, AuditLog recording, offline cache fallback, and QR SVG serialization.
- **Verification:** Run `npx vitest run`, `npx tsc --noEmit`, and `npm run build`. Record exact passing test counts in transcript.

### `T018`: Visual Distinction and Brand Polish Review
- **Owner:** Agent 3 (Taste Specialist)
- **Depends on:** `T015`
- **Links:** `C5`, `C6`, `NFR-006`, `plan.md` Section 8
- **Allowed files / Outputs:** `taste-review.md` (and targeted visual polish fixes if needed)
- **Scope:** Audit light clinical craft, SPMC SKTI palette adherence, typographic contrast, no-photo header balance, and visual distinction against `DESIGN.md` and `REFERENCES.md`.
- **Verification:** Document observed visual strengths and any resolved polish findings in `taste-review.md`.

### `T019`: Browser QA and Token Snapshots (1440px and 390px)
- **Owner:** Agent 12 (Token Snapshotter)
- **Depends on:** `T015`, `T018`
- **Links:** `C5`, `C6`, `C7`, `NFR-006`, `plan.md` Section 11
- **Allowed files / Outputs:** `.buildme/qa/*`, `token-snapshot.md`
- **Scope:** Serve the built `dist/` bundle locally, execute `browser-qa.mjs` at `1440x900` and `390x844` across `#/c/skti-w-001`, `#/c/skti-w-004` (`lost` card), `#/admin/login`, `#/admin`, `#/admin/cards/...`, and the QR modal, verify zero console/page errors and zero horizontal overflow, and confirm computed CSS tokens match `DESIGN.md`.
- **Verification:** Inspect captured screenshots and `browser-qa.mjs` JSON output. Record token drift check in `token-snapshot.md`.

### `T020` `[P]`: UI/UX and 14 UX Laws Audit
- **Owner:** Agent 4 (UI/UX Auditor)
- **Depends on:** `T019`
- **Links:** `C5`, `C6`, `US-001`..`US-008`, `plan.md` Section 8
- **Allowed files / Outputs:** `UX_LAWS_AUDIT.md`
- **Scope:** Audit all user journeys, empty/error/offline/lost edge states, mobile one-handed ergonomics, and all 14 UX laws mapped in `plan.md` Section 8 against live screenshots and rendered DOM evidence.
- **Verification:** Every one of the 14 UX laws receives an explicit evidence-backed verdict in `UX_LAWS_AUDIT.md`.

### `T021` `[P]`: Performance and WCAG 2.2 AA Accessibility Audit
- **Owner:** Agent 10 (Performance/A11y Auditor)
- **Depends on:** `T019`
- **Links:** `C6`, `NFR-001`, `NFR-002`, `NFR-003`, `NFR-006`
- **Allowed files / Outputs:** `perf-a11y-report.md`
- **Scope:** Measure built bundle size (`dist/assets/*`), contrast ratios, keyboard tab order, modal focus trapping, ARIA labels on icon buttons, `48px`/`44px` touch target dimensions, and `prefers-reduced-motion: reduce` behavior.
- **Verification:** Confirm gzipped initial JS `<= 250 KB`, zero WCAG 2.2 AA contrast failures, and zero keyboard traps in `perf-a11y-report.md`.

### `T022` `[P]`: Functional, Auth, and Edge-Case Bug Hunt
- **Owner:** Agent 8 (Bug Hunter)
- **Depends on:** `T017`, `T019`
- **Links:** `C1`..`C4`, `US-001`..`US-008`, `FR-001`..`FR-016`
- **Allowed files / Outputs:** `bug-report.md`
- **Scope:** Actively test edge cases including invalid NFC slugs, `lost`/`inactive` card privacy withholding, expired session redirect, duplicate slug creation, disallowed URL schemes, formula-injection payloads, Clear/Reassign link retention options, QR SVG/PNG downloads, and offline fallback.
- **Verification:** Document every tested scenario with pass/fail evidence and confirm zero open critical or high defects in `bug-report.md`.

### `T023` `[P]`: 20-Check Security Gate
- **Owner:** Agent 16 (Security Gate)
- **Depends on:** `T016`, `T017`, `T019`
- **Links:** `C1`, `C2`, `C3`, `C4`, `C8`, `NFR-004`, `plan.md` Section 9
- **Allowed files / Outputs:** `security-audit.md`
- **Scope:** Execute all 20 security checks listed in `plan.md` Section 9 across `src/`, `dist/`, `public/`, and `google-apps-script/Code.gs`, including bundle grep for plaintext credentials, DOM sink audit, and `npm audit`.
- **Verification:** All 20 checks record explicit `PASS` evidence in `security-audit.md`. Any `FAIL` blocks ship.

### `T024`: Anti-Slop Enforcer and Release Readiness Gate
- **Owner:** Agent 7 (Anti-Slop Enforcer)
- **Depends on:** `T020`, `T021`, `T022`, `T023`
- **Links:** `C1`..`C8`, `NFR-007`
- **Allowed files / Outputs:** `anti-slop-report.md`
- **Scope:** Run all 13 anti-slop detectors and validate `architecture-rules.json` against the final codebase, verify final `npx tsc --noEmit`, `npx vitest run`, and `npm run build` pass clean, and hand off release readiness status to Agent 0 (recording Agent 13 as `blocked` awaiting live GitHub Pages URL).
- **Verification:** Zero unresolved anti-slop or architecture-rule violations in `anti-slop-report.md`, and green final verification commands.

---

## 3. End-to-End Traceability Matrix

| Constitution | Spec Stories / Requirements | Plan Sections | Tasks | Verification Evidence |
| :--- | :--- | :--- | :--- | :--- |
| `C1` Zero plaintext creds | `US-002`, `FR-003`, `FR-004`, `NFR-004` | Sections 4.4, 9 | `T004`, `T008`, `T012`, `T017`, `T022`, `T023` | `dist/` credential scan, `Code.gs` hash review, `security-audit.md` |
| `C2` Public privacy default | `US-001`, `US-004`, `FR-001`, `FR-002`, `FR-006`, `FR-007` | Sections 3, 4.3, 9 | `T004`, `T008`, `T011`, `T013`, `T017`, `T023` | `tests/privacy.test.ts`, `security-audit.md`, `bug-report.md` |
| `C3` Formula & URL guard | `US-005`, `FR-008`, `FR-013`, `NFR-004` | Sections 3, 4.4, 9, 11 | `T004`, `T008`, `T013`, `T017`, `T023` | `tests/validation.test.ts`, `Code.gs` review, `security-audit.md` |
| `C4` Immutable card reuse | `US-003`, `US-004`, `US-006`, `US-008`, `FR-005`, `FR-006`, `FR-009`, `FR-012`, `FR-014`, `NFR-005` | Sections 3, 4.3, 4.4, 10 | `T004`, `T006`, `T008`, `T010`, `T012`, `T013`, `T017`, `T022` | `tests/localDemoAdapter.test.ts`, `Code.gs` LockService review |
| `C5` Zero photos | `US-001`, `US-004`, `US-007`, `FR-010`, `FR-011`, Out-of-Scope #1 | Sections 2, 5, 8 | `T002`, `T011`, `T013`, `T014`, `T018`, `T019`, `T024` | `taste-review.md`, `.buildme/qa/` screenshots, `anti-slop-report.md` |
| `C6` Motion & WCAG 2.2 AA | `US-001`..`US-008`, `FR-001`, `FR-005`, `FR-010`, `FR-011`, `NFR-002`, `NFR-003`, `NFR-006` | Sections 5, 6, 8 | `T002`, `T011`..`T015`, `T019`, `T020`, `T021` | `motion-report.md`, `UX_LAWS_AUDIT.md`, `perf-a11y-report.md` |
| `C7` GitHub Pages & zero cost | `US-001`, `US-008`, `FR-001`, `FR-015`, `FR-016`, `NFR-001`, `NFR-005`, `NFR-007` | Sections 1, 2, 4.1, 7, 11 | `T001`, `T005`, `T007`, `T009`, `T012`, `T017`, `T019` | `vite build`, `tests/offlineCache.test.ts`, `token-snapshot.md` |
| `C8` Private noindex | `NFR-008`, Out-of-Scope #5 | Sections 2, 9 | `T007`, `T016`, `T023` | `SEO_AUDIT.md`, `dist/robots.txt`, `dist/index.html` check |
