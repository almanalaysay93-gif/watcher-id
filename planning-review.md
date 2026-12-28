# Independent Planning Review: `watcher-id`

Document revision: `2.0` (Round 2 Re-Review)
Feature ID: `watcher-id-v1`
Date: `2026-12-28`
Reviewer: Agent 22 (Independent Planning Reviewer)
Verdict: `PASS`

---

## 1. Executive Summary

This report records the independent Phase 2.5 planning review for `watcher-id` across Round 1 and Round 2.
In Round 1, Agent 22 issued a `FAIL` verdict with 0 `BLOCK`, 3 `MAJOR` (`F1`..`F3`), and 3 `MINOR` (`F4`..`F6`) findings.
Agent 21 applied repairs `A1` through `A6` and bumped `constitution.md`, `spec.md`, `plan.md`, and `tasks.md` to revision `1.1`.
In Round 2, Agent 22 independently inspected all updated files and verified that every finding (`F1`..`F6`) is resolved with zero regressions.
The Phase 2.5 Markdown planning gate now passes, and Phase 3 (`T001`) is cleared to begin.

| Severity | Round 1 Count | Round 2 Open Count | Status |
| :--- | :---: | :---: | :--- |
| `BLOCK` | `0` | `0` | Clear |
| `MAJOR` | `3` (`F1`, `F2`, `F3`) | `0` | All resolved |
| `MINOR` | `3` (`F4`, `F5`, `F6`) | `0` | All resolved |

---

## 2. Inspected Artifacts and Filesystem Evidence (Round 2)

Direct workspace inspection confirmed the updated revision `1.1` documents and clean repository state on `2026-12-28`.

| Artifact / Check | Observed State | Status |
| :--- | :--- | :--- |
| `D:\al ai\projects\watcher-id\project_context.md` | 9,033 bytes, rev `1.0` | Verified |
| `D:\al ai\projects\watcher-id\constitution.md` | 10,622 bytes, rev `1.1` (revision log updated) | Verified |
| `D:\al ai\projects\watcher-id\spec.md` | 19,487 bytes, rev `1.1` | Verified |
| `D:\al ai\projects\watcher-id\plan.md` | 31,366 bytes, rev `1.1` | Verified |
| `D:\al ai\projects\watcher-id\tasks.md` | 22,304 bytes, rev `1.1` | Verified |
| `D:\al ai\projects\watcher-id\BUILD_BRIEF.md` | 11,604 bytes | Verified |
| `D:\al ai\projects\watcher-id\REFERENCES.md` | 10,937 bytes | Verified |
| `D:\al ai\projects\watcher-id\research\FEATURE_REVIEWS.md` | 10,447 bytes | Verified |
| `D:\al ai\projects\watcher-id\public\brand\spmc-skti-logo.jpg` | Exists, 84,737 bytes | Verified |
| Premature application code check | No `.git`, `package.json`, `src/`, `index.html`, `google-apps-script/`, or `tests/` | Verified clean |
| Local toolchain check (`node -v`, `npm -v`, `git --version`) | `v22.23.2`, `12.0.2`, `2.56.1.windows.1` (matches `project_context.md:38-40`) | Verified |

---

## 3. Review Checklist Results (Round 2)

| # | Checklist Area | Round 1 | Round 2 | Evidence Summary |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Cross-document consistency | `FAIL` | `PASS` | `LockService` (`tryLock(10000)`), `setAdminPassword(password)`, diagram TTL, `mark_lost` audit mapping, and Tailwind CSS v4 align across all files. |
| 2 | Security and privacy controls | `FAIL` | `PASS` | Zero plaintext `sktidvo` or hashes in client bundle. Local Demo auth contract explicitly excludes `sktidvo`. Apps Script `PropertiesService` salted SHA-256, `text/plain` CORS POST, 6h rolling / 8h max `CacheService` TTL, formula neutralization, URL allowlist, and `show_*` privacy defaults are verified. |
| 3 | Requirements traceability | `PASS with MINOR` | `PASS` | All `C1`..`C8`, `US-001`..`US-008`, `FR-001`..`FR-016`, and `NFR-001`..`NFR-008` trace to `plan.md`, owned tasks `T001`..`T024`, and `tasks.md` Section 3 (`tasks.md:227-236`). |
| 4 | 14 UX laws mapping | `PASS` | `PASS` | `plan.md:274-293` maps all 14 UX laws substantively to concrete `watcher-id` controls and states. |
| 5 | Agent roster coverage | `PASS` | `PASS` | Agents `0`..`13` and `15`..`22` are accounted for in `BUILD_BRIEF.md:83-105` and `tasks.md`. Agent `14` is `not-applicable` ("no ai"). Agent `13` is `blocked` awaiting a live GitHub Pages URL. |
| 6 | GitHub Pages feasibility | `FAIL` | `PASS` | `base: './'`, hash routing `#/c/:slug`, relative `./sw.js` registration (`{ scope: './' }`), `self.registration.scope`-relative asset routing, and zero Node SSR dependency are verified. |
| 7 | Actual workspace file state | `PASS` | `PASS` | `public/brand/spmc-skti-logo.jpg` exists (84,737 bytes). No premature application code exists. |

---

## 4. Finding Resolution Verification (`F1` to `F6`)

### `F1` (`MAJOR` -> `RESOLVED`): GitHub Pages Service Worker relative scoping and registration
- **Round 1 issue:** `plan.md` matched root-absolute `/assets/*` and `/brand/*` and omitted relative `./sw.js` registration.
- **Round 2 evidence:** `plan.md:45`, `plan.md:54`, `plan.md:260-267`, and `tasks.md:112-113` (`T009`) now mandate `navigator.serviceWorker.register('./sw.js', { scope: './' })` and resolve `./`, `./index.html`, `./assets/`, and `./brand/` strictly against `self.registration.scope` via `scopePath`.
`T009` verification checks for zero root-absolute `/sw.js`, `/assets/`, or `/brand/` strings.
- **Status:** `RESOLVED`.

### `F2` (`MAJOR` -> `RESOLVED`): `LockService` contract alignment across `constitution.md`, `spec.md`, and `plan.md`
- **Round 1 issue:** `constitution.md:77` and `spec.md:138` mandated `waitLock(10000)` while `plan.md` implemented `tryLock(10000)`.
- **Round 2 evidence:** `constitution.md:77`, `spec.md:139`, `plan.md:214-222`, `plan.md:315`, and `tasks.md:72` (`T004`) now align on `LockService.getScriptLock().tryLock(10000)` returning `LOCK_BUSY` on `false`, with `try/finally` releasing the lock only after acquisition.
`constitution.md:125` records the revision `1.1` amendment entry.
- **Status:** `RESOLVED`.

### `F3` (`MAJOR` -> `RESOLVED`): Local Demo authentication contract near `C1` boundary
- **Round 1 issue:** Local Demo login behavior was unspecified, creating a risk of embedding or checking `sktidvo` in client code.
- **Round 2 evidence:** `constitution.md:33`, `spec.md:128`, `plan.md:203-206`, `tasks.md:103-104` (`T008`), and `tasks.md:130` (`T012`) now define explicit local-demo-only authentication via a one-click `Enter Local Demo Admin` button (or username `skti` with any non-empty demo passphrase), explicitly banning `sktidvo` (plaintext or hashed) across all client files.
`T008` verification scans all files under `src/` for zero occurrences of `sktidvo`, password hashes, or signing secrets.
- **Status:** `RESOLVED`.

### `F4` (`MINOR` -> `RESOLVED`): Apps Script password helper name unified
- **Round 1 issue:** `constitution.md` named `setAdminPassword` while `plan.md` named `setupAdminCredentials`.
- **Round 2 evidence:** `constitution.md:32`, `plan.md:202`, and `tasks.md:72` (`T004`) now unify on `setAdminPassword(password)`.
- **Status:** `RESOLVED`.

### `F5` (`MINOR` -> `RESOLVED`): Complete traceability matrix in `tasks.md`
- **Round 1 issue:** `tasks.md` Section 3 omitted `FR-001`, `FR-005`, `FR-010`, `FR-011`, and `NFR-005`, and `T008` omitted `NFR-005`.
- **Round 2 evidence:** `tasks.md:101` (`T008`) now links `NFR-005`.
`tasks.md:227-236` now includes all `C1`..`C8`, `US-001`..`US-008`, `FR-001`..`FR-016`, and `NFR-001`..`NFR-008`.
- **Status:** `RESOLVED`.

### `F6` (`MINOR` -> `RESOLVED`): Diagram TTL label, `mark_lost` audit mapping, and Tailwind CSS version pin
- **Round 1 issue:** `plan.md:26` said `8h opaque tokens`, `plan.md:188` omitted `mark_lost` logging on `updateCard`, and `plan.md:47` left Tailwind v4/v3 unpinned.
- **Round 2 evidence:** `plan.md:26` now reads `CacheService (6h rolling / 8h max tokens + throttle)`.
`plan.md:188` and `tasks.md:72` (`T004`) state that `updateCard` writes `AuditLog` action `mark_lost` when `status` transitions to `lost`.
`plan.md:47`, `plan.md:88`, and `tasks.md:93` (`T007`) pin Tailwind CSS v4 (`tailwindcss` v4 + `@tailwindcss/vite`).
- **Status:** `RESOLVED`.

---

## 5. Final Verdict

**Verdict: `PASS`**
Open findings: `0 BLOCK`, `0 MAJOR`, `0 MINOR`.
The Phase 2.5 Markdown planning gate is satisfied, and Phase 3 implementation (`T001`..`T024`) may proceed.
