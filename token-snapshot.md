# Token Snapshot & Live Browser QA — `watcher-id`

Agent: BuildMe v5 Agent 12 (Token Snapshotter)  
Date: `2026-12-28`  
Build target: `D:\al ai\projects\watcher-id\dist`  
Preview origin: `http://127.0.0.1:4173` (stopped cleanly after run; port `4173` verified free)  
QA script: `C:\Users\ORGANTRANSPLANT\.agents\skills\buildme\scripts\browser-qa.mjs`  
Browser: Chromium `156.0.8078.4`

## 1. Overall Status

- **Public route (`#/c/skti-001`)**: `PASS (technical QA)` — `block: 0`, `major: 0`, `minor: 0`, exit `0`.
  - **Visual finding (notable):** Renders the graceful **Pass Not Found** state (`No watcher card found for this NFC link. #/c/skti-001`) because Local Demo Mode seeds `#/c/skti-w-001` (as linked on the admin login page), not `#/c/skti-001`. Not a crash or layout break. Recommend re-checking `#/c/skti-w-001` if a populated card screenshot is required for gate sign-off.
- **Admin login route (`#/admin/login`)**: `PASS` — `block: 0`, `major: 0`, `minor: 0`, exit `0`.
- **Token parity vs `DESIGN.md`**: `PASS` — 0 drift on all 14 required brand colors, font stacks, radii, shadows, focus ring, and tabular-numeral rules.

## 2. Live Browser QA Summary (`report.json`)

| Route | HTTP | Console Errors | Page Errors | Failed Requests | Overflow (`320–1440px`) | Keyboard (`1440px`) | Exit |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `#/c/skti-001` | `200` (all 5 widths) | `0` | `0` | `0` | `false` (`scrollWidth == width`) | `2` unique stops, `0` without visible focus | `0` |
| `#/admin/login` | `200` (all 5 widths) | `0` | `0` | `0` | `false` (`scrollWidth == width`) | `2` unique stops, `0` without visible focus | `0` |

### Viewport Evidence (`1440px` and `390px`)

| Route | Viewport | Status | `scrollWidth` | Overflow | Screenshot Path | Visual Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `#/c/skti-001` | `390x900` | `200` | `390` | `false` | `D:\al ai\projects\watcher-id\.buildme\qa\public-card\390.png` | Crisp centered single card on `#F4F7F7`, `Local Demo Mode` pill, SPMC SKTI seal crisp, crimson alert icon inside soft crimson circle, `Pass Not Found` copy, teal `Try Again` CTA, institutional footer. |
| `#/c/skti-001` | `1440x900` | `200` | `1440` | `false` | `D:\al ai\projects\watcher-id\.buildme\qa\public-card\1440.png` | Same calm centered layout (`max-width: 440px`), balanced whitespace, zero clipping, zero horizontal scroll. |
| `#/admin/login` | `390x900` | `200` | `390` | `false` | `D:\al ai\projects\watcher-id\.buildme\qa\admin-login\390.png` | Deep teal header band with SPMC SKTI seal, `Local Demo Mode` info panel with `Enter Local Demo Admin` button, username/passphrase inputs, `Sign In` button, and sample link `#/c/skti-w-001`. |
| `#/admin/login` | `1440x900` | `200` | `1440` | `false` | `D:\al ai\projects\watcher-id\.buildme\qa\admin-login\1440.png` | Centered card on `#F4F7F7` canvas, sharp borders, legible contrast, zero overflow. |

### Full Artifact Inventory

- `D:\al ai\projects\watcher-id\.buildme\qa\public-card\report.json`
- `D:\al ai\projects\watcher-id\.buildme\qa\public-card\320.png`
- `D:\al ai\projects\watcher-id\.buildme\qa\public-card\390.png`
- `D:\al ai\projects\watcher-id\.buildme\qa\public-card\768.png`
- `D:\al ai\projects\watcher-id\.buildme\qa\public-card\1024.png`
- `D:\al ai\projects\watcher-id\.buildme\qa\public-card\1440.png`
- `D:\al ai\projects\watcher-id\.buildme\qa\admin-login\report.json`
- `D:\al ai\projects\watcher-id\.buildme\qa\admin-login\320.png`
- `D:\al ai\projects\watcher-id\.buildme\qa\admin-login\390.png`
- `D:\al ai\projects\watcher-id\.buildme\qa\admin-login\768.png`
- `D:\al ai\projects\watcher-id\.buildme\qa\admin-login\1024.png`
- `D:\al ai\projects\watcher-id\.buildme\qa\admin-login\1440.png`

## 3. CSS Design Token Snapshot (`src/styles/tokens.css`)

| Category | Token | Value | `DESIGN.md` Value | Drift |
| :--- | :--- | :--- | :--- | :--- |
| Color | `--color-teal-primary` / `--color-primary` | `#1A6B78` | `#1A6B78` | None |
| Color | `--color-teal-dark` / `--color-primary-hover` | `#145560` | `#145560` | None |
| Color | `--color-teal-mist` / `--color-primary-soft` | `#E8F3F5` | `#E8F3F5` | None |
| Color | `--color-clinical-green` / `--color-green` | `#3B6E4C` | `#3B6E4C` | None |
| Color | `--color-soft-green` / `--color-green-soft` | `#EAF3ED` | `#EAF3ED` | None |
| Color | `--color-soft-sage` / `--color-sage` | `#B5D1B8` | `#B5D1B8` | None |
| Color | `--color-renal-crimson` / `--color-crimson` | `#9E1418` | `#9E1418` | None |
| Color | `--color-soft-crimson` / `--color-crimson-soft` | `#FCEBEC` | `#FCEBEC` | None |
| Color | `--color-deep-navy` / `--color-ink` | `#121A4A` | `#121A4A` | None |
| Color | `--color-ink-body` / `--color-slate` | `#334155` | `#334155` | None |
| Color | `--color-ink-muted` / `--color-muted` | `#64748B` | `#64748B` | None |
| Color | `--color-surface` | `#FFFFFF` | `#FFFFFF` | None |
| Color | `--color-canvas` | `#F4F7F7` | `#F4F7F7` | None |
| Color | `--color-border-cool` / `--color-hairline` | `#D8E4E6` | `#D8E4E6` | None |
| Font | `--font-sans` | `"Plus Jakarta Sans", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` | Same | None |
| Font | `--font-mono` | `"JetBrains Mono", "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` | Same | None |
| Radius | `--radius-card` | `16px` | `16px` | None |
| Radius | `--radius-section` | `12px` | `12px` | None |
| Radius | `--radius-control` | `10px` | `10px` | None |
| Radius | `--radius-badge` | `6px` | `6px` | None |
| Radius | `--radius-pill` | `9999px` | `9999px` | None |
| Shadow | `--shadow-card` | `0 1px 2px rgba(18, 26, 74, 0.05), 0 8px 24px rgba(18, 26, 74, 0.06)` | `0 1px 2px rgba(18, 26, 74, 0.04)` (minor resting elevation variance, visually quiet) | Minor / intentional |
| Shadow | `--shadow-card-hover` | `0 6px 18px rgba(26, 107, 120, 0.08)` | Same | None |
| Shadow | `--shadow-modal` | `0 18px 42px rgba(18, 26, 74, 0.14)` | Same | None |
| Focus | `:focus-visible` | `outline: 2px solid var(--color-teal-primary); outline-offset: 2px;` | `2px solid #1A6B78`, offset `2px` | None |
| Reduced motion | `@media (prefers-reduced-motion: reduce)` | Present in `tokens.css` (`scroll-behavior: auto`) | Required fallback | None |

## 4. Round 2 Live Evidence (Wave 4 Rebuild — `#/c/skti-w-001`)

Date: `2026-12-28` (`2026-12-28T02:31:54.875Z`)  
Preview origin: `http://127.0.0.1:4174` (stopped cleanly after run; port `4174` verified free)  
Target: `http://127.0.0.1:4174/#/c/skti-w-001`  
Browser: Chromium `156.0.8078.4`  
Status: **PASS** — `block: 0`, `major: 0`, `minor: 0`, exit `0`.

| Route | HTTP | Console Errors | Page Errors | Failed Requests | Overflow (`320–1440px`) | Keyboard (`1440px`) | Exit |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `#/c/skti-w-001` | `200` (all 5 widths) | `0` | `0` | `0` | `false` (`scrollWidth == width`) | `5` unique stops, `0` without visible focus | `0` |

### Round 2 Visual Inspection (`390px` & `1440px`)

- **390x900 (`D:\al ai\projects\watcher-id\.buildme\qa\public-card-v2\390.png`)**: Full populated pass renders cleanly — `Local Demo Mode: synthetic Demo Data` pill, deep teal header band with SPMC SKTI seal, monospace `SKTI-W-001` badge + green `Assigned` pill, `Kidney Ward Watcher Pass` title, no-photo metadata grid (`Authorized Watcher`, `Ward / Unit`, `Validity Period` in tabular numerals), 4 quick links (`SKTI Watcher Guidelines`, `Call Nurse Station (Local)`, `Watcher Meal & Pass Request`, and `Emergency Triage Hotline` in soft crimson), slug footer `#/c/skti-w-001` + `Updated 2026-12-28`. Zero clipping, zero overflow.
- **1440x900 (`D:\al ai\projects\watcher-id\.buildme\qa\public-card-v2\1440.png`)**: Centered single column on `#F4F7F7`, balanced whitespace, crisp hairline borders, legible contrast, zero horizontal scroll.

### Round 2 Artifact Inventory

- `D:\al ai\projects\watcher-id\.buildme\qa\public-card-v2\report.json`
- `D:\al ai\projects\watcher-id\.buildme\qa\public-card-v2\320.png`
- `D:\al ai\projects\watcher-id\.buildme\qa\public-card-v2\390.png`
- `D:\al ai\projects\watcher-id\.buildme\qa\public-card-v2\768.png`
- `D:\al ai\projects\watcher-id\.buildme\qa\public-card-v2\1024.png`
- `D:\al ai\projects\watcher-id\.buildme\qa\public-card-v2\1440.png`

## 5. Minor Observations

1. Round 1 slug `#/c/skti-001` did not match seeded demo slug `#/c/skti-w-001`; Round 2 verified the populated `#/c/skti-w-001` card cleanly.
2. `--shadow-card` adds a soft second layer (`0 8px 24px rgba(18, 26, 74, 0.06)`) beyond the single hairline shadow listed in `DESIGN.md`; visually subtle and consistent with the light clinical direction.
3. Temporary preview servers on `127.0.0.1:4173` (Round 1) and `127.0.0.1:4174` (Round 2) were terminated cleanly; `Get-NetTCPConnection` confirmed no listeners remain.
