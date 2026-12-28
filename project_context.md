# Project Context: `watcher-id`

Document revision: `1.0`
Feature ID: `watcher-id-v1`
Date: `2026-12-28`
Planning mode: `Mode: Buildme Markdown adapter; native Spec Kit not run`
Author: Agent 21 (Markdown Planner / Author)

---

## 1. Product Identity

`watcher-id` is a reusable NFC-linked Watcher ID card database web application for the Southern Philippines Medical Center Kidney and Transplant Institute (SPMC SKTI).
The application eliminates disposable watcher ID card waste by binding each physical NFC card to one permanent web URL.
A single SKTI administrator lends physical cards to hospital watchers and updates card profiles and sub-links inside the web application when a card moves to a new watcher.
Hospital watchers and staff tap a physical NFC card or scan its custom QR code to open a read-only mobile web page without installing a native app.

---

## 2. Observed Workspace Facts

Direct workspace inspection on `2026-12-28` using PowerShell `Get-ChildItem`, `git status`, `node -v`, `npm -v`, and `git --version` established the following observed state:

- Workspace path: `D:\al ai\projects\watcher-id`
- Repository state: Greenfield directory with no `.git` directory yet (`Test-Path .git` returned `False`, `git status` returned `not a git repository`).
- Application source code: None exists yet (`package.json`, `src/`, `index.html`, `google-apps-script/`, and `tests/` are absent).
- Existing files inspected:
  - `D:\al ai\projects\watcher-id\BUILD_BRIEF.md` (11,604 bytes, confirmed Round 1 and Round 2 requirements)
  - `D:\al ai\projects\watcher-id\ORCHESTRATOR.md` (2,217 bytes, BuildMe v5 decisions log and phase gate tracker)
  - `D:\al ai\projects\watcher-id\REFERENCES.md` (10,937 bytes, Agent 11 reference teardown of Blinq, Linktree, and Vizito/Visitly)
  - `D:\al ai\projects\watcher-id\research\FEATURE_APPROACHES.md` (9,725 bytes, Agent 15 competitor and technical discovery)
  - `D:\al ai\projects\watcher-id\research\FEATURE_REVIEWS.md` (10,447 bytes, Agent 11 independent technical review)
  - `D:\al ai\projects\watcher-id\public\brand\spmc-skti-logo.jpg` (84,737 bytes, official SPMC SKTI institutional seal)

---

## 3. Observed Local Toolchain

Commands executed in `D:\al ai\projects\watcher-id` confirmed the installed local toolchain:

| Tool | Observed Version / Status | Source Command |
| :--- | :--- | :--- |
| Node.js | `v22.23.2` | `node -v` |
| npm | `12.0.2` | `npm -v` |
| Git | `2.56.1.windows.1` | `git --version` |
| Agent-Reach | `1.6.1` (uv) | Recorded in `ORCHESTRATOR.md` and `BUILD_BRIEF.md` |
| `browser-qa.mjs` | Present | Recorded in `ORCHESTRATOR.md` prerequisites check |
| Operating System | Windows 11 Pro | Environment metadata |

---

## 4. Confirmed Target Stack and Hosting

The user confirmed the following production stack in `BUILD_BRIEF.md` (v1.0-confirmed):

1. Frontend SPA: `Vite` + `React` + `TypeScript` + `Tailwind CSS`.
2. Hosting target: GitHub Pages static deployment (`dist/`, Vite `base: './'`).
3. Routing strategy: Hash routing (`#/c/:slug` for public NFC cards and `#/admin/...` for admin routes) so direct NFC taps never return HTTP `404` on GitHub Pages.
4. Production backend: Google Apps Script Web App (`google-apps-script/Code.gs`) bound to a user-owned Google Sheet with three tabs (`Cards`, `Links`, `AuditLog`).
5. Local fallback backend: Clearly labeled Local Demo adapter backed by browser `localStorage` when `VITE_GAS_WEB_APP_URL` is unset.
6. QR code library: `qrcode.react` (`QRCodeSVG`) with SPMC SKTI brand colors, optional centered emblem, SVG export, canvas PNG export, and print badge layout.
7. Offline support: Versioned Service Worker (`public/sw.js`) for the static app shell plus `localStorage` caching of recently viewed public cards.
8. Automated verification: `Vitest` unit and adapter tests, `tsc --noEmit`, `vite build`, and `browser-qa.mjs` visual checks at `1440px` and `390px`.

---

## 5. Architecture Reconciliation Note

Agent 15 (`research/FEATURE_APPROACHES.md`) and Agent 11 (`research/FEATURE_REVIEWS.md`) initially recommended Google Sheets API v4 with a Service Account and `iron-session` under the assumption of a Node.js server runtime.
In Round 2 confirmation (`BUILD_BRIEF.md`), the user selected Option `3A` (Google Apps Script Web App) paired with GitHub Pages static hosting.
Because GitHub Pages serves static files only and cannot execute server-side Node.js routes or hold Service Account private keys, the Google Apps Script Web App is the authoritative backend architecture.
Apps Script replaces the server-side runtime by providing `PropertiesService` for secret storage, `CacheService` for session tokens, and `LockService` for serialized sheet writes.

---

## 6. Brand Palette and Visual Assets

Official institutional seal asset: `D:\al ai\projects\watcher-id\public\brand\spmc-skti-logo.jpg` (served at runtime as `./brand/spmc-skti-logo.jpg`).

Confirmed light clinical color system extracted from the SPMC SKTI seal:

| Token Role | Name | Hex Value | Usage Scope |
| :--- | :--- | :--- | :--- |
| Primary action | Deep Teal | `#1A6B78` | Primary buttons, active navigation, NFC accents, QR foreground option |
| Primary hover | Dark Teal | `#145560` | Hover and active press state for primary controls |
| Primary soft surface | Mist Teal | `#E8F3F5` | Selected chips, light badge fills, subtle focus backgrounds |
| Secondary clinical | Clinical Green | `#3B6E4C` | Assigned or active status pills, save confirmation states |
| Secondary soft | Soft Green | `#EAF3ED` | Active status badge background tint |
| Border accent | Soft Sage | `#B5D1B8` | Card frame rings, clinical dividers |
| Alert and destructive | Renal Crimson | `#9E1418` | Lost or revoked card state, destructive confirmation dialogs only |
| Alert soft | Soft Crimson | `#FCEBEC` | Alert banner and lost-card status tint |
| Primary ink | Deep Navy | `#121A4A` | Headings, card titles, primary QR matrix foreground |
| Body ink | Slate | `#334155` | Body copy and profile values |
| Muted ink | Muted Slate | `#64748B` | Labels, timestamps, helper text |
| Surface | Pure White | `#FFFFFF` | Card surfaces, modals, QR quiet-zone background |
| App canvas | Clinical Mist | `#F4F7F7` | Page background canvas |
| Hairline border | Cool Border | `#D8E4E6` | Table rules, input borders, section separators |

---

## 7. Policy Constraints and Exclusions

1. Zero-cost policy: Every hosting layer, backend component, library, and QA tool must operate at zero recurring cost.
2. Zero photos: No photo upload, no avatar URL field, and no empty circular avatar placeholder may appear anywhere in the application.
3. Single administrator: No multi-role RBAC, no self-registration flow, and no external OAuth dependency.
4. No in-product AI: Agent 14 (`adk-agent-builder`) is marked `not-applicable`.
5. Private non-indexable deployment: All routes must emit `noindex, nofollow` metadata, and `public/robots.txt` must disallow all crawling.
6. Motion craft: Animated and premium light-theme motion is required, restricted to GPU-composited properties with full `prefers-reduced-motion: reduce` fallback.

---

## 8. Proposals, Assumptions, and Open Unknowns

### Confirmed Proposals (Not Yet Built)
- `P-01`: Initialize the git repository and scaffold the Vite React TypeScript Tailwind project only after Agent 22 issues a `PASS` on this Phase 2.5 planning set.
- `P-02`: Deliver `google-apps-script/Code.gs` and `google-apps-script/SETUP.md` as ready-to-paste deployment artifacts so the user can bind them to their private SKTI Google Sheet.

### Explicit Assumptions
- `A-01` (Assumption): Physical NFC tags will be NTAG213 or NTAG215 cards programmed externally with a standard NDEF URI record pointing to `https://<github-user>.github.io/<repo>/#/c/<slug>`.
- `A-02` (Assumption): Modern hospital smartphones (Android Chrome and iOS Safari) can open hash-routed HTTPS URLs directly from OS NFC tag readers and camera QR scanners.
- `A-03` (Assumption): SKTI manages fewer than 500 physical watcher cards and operates with one administrator editing at a time, well within Google Apps Script execution limits (30 concurrent executions, 6-minute max runtime).

### Open Unknowns (Honest Blockers for Post-Build Deployment)
- `U-01` (Blocked for live deploy): The user's production Google Sheet ID and deployed Google Apps Script Web App URL (`VITE_GAS_WEB_APP_URL`) do not exist yet.
Local build, unit tests, and visual QA proceed using the Local Demo adapter until the user deploys `google-apps-script/Code.gs`.
- `U-02` (Blocked for Agent 13): No live GitHub Pages repository URL is configured yet.
Agent 13 (`Post-Launch Monitor`) remains `blocked` until an authorized live GitHub Pages URL is deployed.
- `U-03` (Security risk requiring user action at deploy): The user requested initial password `sktidvo`, which is weak against dictionary guessing.
The setup script stores only a salted SHA-256 hash inside Apps Script `PropertiesService` and surfaces a mandatory change-password warning during setup.
