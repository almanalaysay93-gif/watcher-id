# UX Laws Audit: `watcher-id`

Project: `watcher-id` (SKTI Watcher ID)
Auditor: Agent 4 (UI/UX Auditor)
Date: `2026-12-28`
Review Round: `Round 2 (Post-Repair Verification)`
Scope: `src/pages/*`, `src/components/*`, `src/styles/*`, `src/hooks/*`, `src/services/localDemoAdapter.ts`, `src/lib/seedData.ts`, `src/App.tsx`, `VOICE.md`, and `DESIGN.md`
Verdict: **PASS**

## 1. Executive Summary

This Round 2 audit independently verifies the Repair Round 1 fixes in `watcher-id` against all 14 mandatory UX laws in `plan.md` Section 8, every user and admin journey, mobile 390px ergonomics, and async state handling.
All 2 Round 1 UX law failures (`Fitts's Law` and `Zeigarnik / Goal-Gradient Effect`) and all 5 High severity findings (`F1` through `F5`) are resolved in the updated source files.
No blocking defects remain, and only 5 low-priority polish notes stay open for future refinement.

Summary counts (Round 2):
- 14 UX Laws: `10 PASS`, `4 WARN`, `0 FAIL`
- Blocking Findings: `0 High`, `0 Medium`
- Non-blocking Polish Notes: `5 Low`

## 2. Mandatory 14 UX Laws Audit Table (Round 2)

| # | UX Law | Round 1 | Round 2 | Component Evidence and Assessment |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Hick's Law | WARN | WARN | `src/components/AdminShell.tsx:18-28` limits top navigation to 3 destinations (`Cards`, `New Card`, `Audit Log`) and `src/components/PublicCardSurface.tsx:214-253` restricts public actions to enabled links. `src/pages/AdminDirectoryPage.tsx:257-279` now isolates reuse and delete actions behind a visual divider, though tiles still present 7 controls. |
| 2 | Fitts's Law | FAIL | WARN | High-frequency actions now meet touch sizing: public sub-links use `min-h-[48px]` (`PublicCardSurface.tsx:224`), offline `Retry` uses `min-h-[44px]` (`PublicCardPage.tsx:40`), top nav and Sign Out use `min-h-[44px]` (`AdminShell.tsx:80, 96`), all 7 directory row controls use `min-h-[44px]` (`AdminDirectoryPage.tsx:214-279`), `LinksEditor` inputs and buttons use `min-h-[44px]` (`LinksEditor.tsx:125-298`), modal dismiss and toast dismiss use `min-h-[44px] min-w-[44px]` (`ConfirmDialog.tsx:107`, `QrCodeModal.tsx:126`, `Toast.tsx:50`), and the sticky mobile save bar puts `Discard` and `Save Changes` (`min-h-[44px]`) in thumb reach (`AdminCardEditorPage.tsx:365-394`). Minor secondary controls remain `32px` to `42px` (see `N1`). |
| 3 | Jakob's Law | WARN | PASS | `src/pages/AdminAuditPage.tsx:24-33, 73-82, 126-130` maps raw action enums to readable labels (`Created Card`, `Updated Card`, `Reassigned`, `Marked Lost`, `Sign In`). `src/pages/AdminDirectoryPage.tsx:71` includes `patient_room` in search. `ConfirmDialog.tsx:17-68` and `QrCodeModal.tsx:24-71` implement initial focus, Tab focus trapping, and focus restoration. `LinksEditor.tsx:117-290` binds programmatic labels to every input and select. |
| 4 | Miller's Law | PASS | PASS | `src/components/CardForm.tsx` and `src/components/LinksEditor.tsx` organize card editing into 4 focused sections (`Hardware Identity`, `Watcher Assignment`, `Privacy Visibility`, `Sub-Links`) with 3 to 7 items per section. |
| 5 | Doherty Threshold | PASS | PASS | Client-side search and status filtering (`AdminDirectoryPage.tsx:61-75, 200`) and live public card preview (`AdminCardEditorPage.tsx:157-186`) run synchronously via `useMemo` under 100ms, with layout skeletons on all async reads. |
| 6 | Peak-End Rule | WARN | PASS | `src/pages/PublicCardPage.tsx:13, 81-106` distinguishes `Connection Unavailable` (offline or `NETWORK_ERROR`) from `Pass Not Found`. `src/pages/AdminCardEditorPage.tsx:207-216` checks `onSaveLinks` on new-card creation and surfaces explicit error toasts on partial failure. `src/pages/AdminDirectoryPage.tsx:166-192` provides `Reset Filters` and `Create First Card` recovery buttons. |
| 7 | Aesthetic-Usability Effect | WARN | PASS | `src/pages/AdminBadgePage.tsx:88-89` uses `overflow-x-auto p-4 sm:p-8` with `shrink-0` so the CR80 badge fits cleanly within 390px without page overflow. `src/styles/tokens.css:15, 31` darkens `--color-ink-muted` to `#4B5B6B`, achieving `6.48:1` on `#F4F7F7` and `6.98:1` on `#FFFFFF` (WCAG AA compliant). Em dashes are removed from `PublicCardPage.tsx:19` and `AdminShell.tsx:35`, and the runtime audit semicolon is removed from `localDemoAdapter.ts:384`. |
| 8 | Von Restorff Effect | WARN | PASS | `src/pages/AdminDirectoryPage.tsx:257-279` styles `Clear / Reassign` in calm teal/sage (`border-soft-sage bg-teal-mist/50 text-teal-dark`) distinct from crimson `Delete` (`text-renal-crimson`). `src/pages/AdminCardEditorPage.tsx:365-394` renders a high-salience sticky unsaved-changes bar with modal shadow and sage border. |
| 9 | Law of Proximity | WARN | WARN | Card identity, privacy toggles with helper text, and side-by-side live preview stay tightly grouped. Minor note remains that `Copy` and `QR` sit in the card footer bar instead of inline beside `#/c/:slug` (`AdminDirectoryPage.tsx:210-255`), and `Internal Staff Notes` sits inside the `Privacy Visibility` card (`CardForm.tsx:321-334`). |
| 10 | Law of Similarity | WARN | WARN | `StatusBadge.tsx`, `PublicCardSurface.tsx`, and the separated `Clear / Reassign` vs `Delete` styling now preserve clear semantic distinction. Minor note remains that the directory card action bar mixes 2 labeled buttons (`Edit`, `QR`) with 5 icon-only buttons (`AdminDirectoryPage.tsx:214-279`). |
| 11 | Law of Common Region | PASS | PASS | Distinct functional regions remain enclosed in crisp `#FFFFFF` containers with `#D8E4E6` or `#B5D1B8` borders across all pages and dialogs. |
| 12 | Law of Continuity | PASS | PASS | Public view (`max-w-[440px]`), admin shell (`max-w-[1200px]`), form grids, and tabular audit columns maintain clean vertical alignment with `tabular-nums`, and live preview now uses `headingLevel="h2"` (`AdminCardEditorPage.tsx:361`, `PublicCardSurface.tsx:24, 52`) to preserve single `<h1>` hierarchy. |
| 13 | Law of Pragnanz (Simplicity) | PASS | PASS | Zero photo placeholders, zero marketing clutter, and minimal `lost` and `inactive` withholding states remain intact across all screens. |
| 14 | Zeigarnik / Goal-Gradient Effect | FAIL | PASS | `src/pages/AdminCardEditorPage.tsx:111-119, 365-394` adds a sticky unsaved-changes bar with `Discard` and `Save Changes`, adds a `beforeunload` guard, tracks `savedLinks` for clean discard, and validates `onSaveLinks` on card creation (`L207-216`). `AdminDirectoryPage.tsx:166-192` adds `Reset Filters` and `Create First Card` next-step actions alongside live privacy and link counters. |

## 3. Round 1 Finding Resolution Ledger (`F1` to `F12`)

| ID | Round 1 Severity | Round 2 Status | Verification Evidence |
| :--- | :--- | :--- | :--- |
| F1 | High | Resolved (minor residual in `N1`) | `AdminDirectoryPage.tsx:214-279`, `PublicCardPage.tsx:40`, `AdminShell.tsx:80, 96`, `LinksEditor.tsx:125-298`, `ConfirmDialog.tsx:107`, `QrCodeModal.tsx:126`, `Toast.tsx:50` all upgraded to `min-h-[44px]` (`min-w-[44px]` on icon targets). |
| F2 | High | Resolved | `AdminCardEditorPage.tsx:111-119, 365-394` adds sticky bottom unsaved-changes bar (`Discard` and `Save Changes` at `44px`) plus `beforeunload` warning. |
| F3 | High | Resolved | `AdminBadgePage.tsx:88-89` uses `overflow-x-auto p-4 sm:p-8` and `shrink-0` (`355.5px` total inside `358px` content width on 390px screens). |
| F4 | High | Resolved | `PublicCardPage.tsx:13, 81-106` branches `isNetworkFailure` to `Connection Unavailable` with `WifiOff` icon and reconnect instructions. |
| F5 | High | Resolved | `AdminCardEditorPage.tsx:207-216` inspects `linksRes.ok` and shows an explicit error toast if initial link persistence fails. |
| F6 | Medium | Partially Resolved (residual in `N2`) | `AdminDirectoryPage.tsx:166-192` adds `Reset Filters` and `Create First Card`. Inline `Retry` buttons on admin fetch-error boxes remain open as low-priority `N2`. |
| F7 | Medium | Resolved | `AdminDirectoryPage.tsx:257-279` visually isolates `Clear / Reassign` (teal/sage) from `Delete` (crimson) behind a right-aligned divider with `title` and `aria-label`. |
| F8 | Medium | Resolved (minor residual in `N3`) | `ConfirmDialog.tsx:17-68` and `QrCodeModal.tsx:24-71` implement focus init, Tab trap, and focus restore. `LinksEditor.tsx:117-290` binds labels on every field. |
| F9 | Medium | Resolved | `AdminAuditPage.tsx:24-33, 73-82, 126-130` maps action enums to plain labels. `AdminDirectoryPage.tsx:71` searches `patient_room`. |
| F10 | Medium | Mostly Resolved (residual in `N4`) | Em dashes removed from `PublicCardPage.tsx:19` and `AdminShell.tsx:35`. Semicolon removed from `localDemoAdapter.ts:384`. One seed audit string remains (`N4`). |
| F11 | Low | Resolved | `src/styles/tokens.css:15, 31` updates `--color-ink-muted` to `#4B5B6B` (`6.48:1` on canvas, `6.98:1` on white). |
| F12 | Low | Partially Resolved (residual in `N5`) | `src/App.tsx:22-97, 113-136` preserves `?next=` deep-link redirects and renders a clean `Page Not Found` route fallback. |

## 4. Remaining Non-Blocking Polish Notes (Low)

- **N1 (Fitts's Law, Low):** Secondary controls remain slightly below `44px` height: status filter chips `min-h-[34px]` (`src/pages/AdminDirectoryPage.tsx:137`), top editor bar controls `40px` to `42px` (`src/pages/AdminCardEditorPage.tsx:257-294, 339-349`), QR color chips `min-h-[32px]` (`src/components/QrCodeModal.tsx:161, 172`), audit filter select `min-h-[38px]` (`src/pages/AdminAuditPage.tsx:71`), and badge back link `h-10 w-10` (`src/pages/AdminBadgePage.tsx:66`).
- **N2 (Recovery States, Low):** Fetch-error alert panels in `src/pages/AdminDirectoryPage.tsx:159-164`, `src/pages/AdminCardEditorPage.tsx:235-244`, and `src/pages/AdminBadgePage.tsx:41-50` do not include inline `Retry` buttons.
- **N3 (Keyboard Polish, Low):** `src/components/LinksEditor.tsx:247-290` does not trigger `handleAdd` on pressing Enter in the new-link inputs, and in-app SPA `<a href="#/admin">` navigation in `src/pages/AdminCardEditorPage.tsx:254` does not prompt via `ConfirmDialog` when `dirty` is true (only browser `beforeunload` fires).
- **N4 (VOICE.md Copy, Low):** One seeded demo audit entry in `src/lib/seedData.ts:285` still contains a semicolon character, `src/components/PublicCardSurface.tsx:201` still uses `Quick Links`, and the search placeholder in `src/pages/AdminDirectoryPage.tsx:125` omits `room` even though `patient_room` is now searched.
- **N5 (Admin Utilities, Low):** `resetDemoData` (`src/hooks/useCards.ts:328`) and a footer `Test Connection` ping action are not wired into `src/components/AdminShell.tsx`, and `src/pages/AdminLoginPage.tsx:144-150` displays the sample `#/c/skti-w-001` preview link even when `isDemoMode` is false.

## 5. Final Verdict

**Verdict: PASS**

All 14 mandatory UX laws pass or hold minor non-blocking warnings (`10 PASS`, `4 WARN`, `0 FAIL`), all 5 Round 1 High blockers are verified fixed in source, and `watcher-id` clears the Phase 3/5 UI/UX quality gate.
