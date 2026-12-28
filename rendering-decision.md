# Rendering Decision: `watcher-id` (SKTI Watcher ID)

Date: `2026-12-28`
Owner: Agent 2 (Frontend Architect)
Deployment Target: GitHub Pages (static hosting, arbitrary subpath `https://<user>.github.io/<repo>/`)
Router Mode: Client-side Hash Routing (`#/path`)

## Route-to-Strategy Matrix

| Route | Strategy | Auth | Data Source | Why |
| :--- | :--- | :--- | :--- | :--- |
| `#/c/:slug` | Client-Side Rendered (CSR) SPA + Offline Local Cache (`watcher-id:public-cache:<slug>`) | Public | Google Apps Script `GET ?action=getPublicCard&slug=...` (or `LocalDemoAdapter` when unset) | Physical NFC cards and printed QR codes encode permanent `#/c/:slug` URLs that update dynamically without redeploying GitHub Pages. Static hosting has no SSR runtime or rewrite rules for path-based dynamic routes. Local cache ensures resilient hospital-corridor reads when connectivity drops. |
| `#/admin/login` | CSR SPA (static shell) | Public | Apps Script `POST login` (or one-click Demo Admin entry) | Single-admin auth entry point. No sensitive credentials or hashes are embedded in the static HTML bundle. |
| `#/admin` | CSR SPA (auth-guarded) | Admin | Apps Script `POST listCards` (or `LocalDemoAdapter`) | Interactive searchable and filterable inventory table/card grid with client-side filtering under 100ms. Authenticated state lives in `sessionStorage` only. |
| `#/admin/cards/new` | CSR SPA (auth-guarded) | Admin | Apps Script `POST createCard` | Interactive form with live no-photo preview, privacy toggles, and Zod validation before persisting. |
| `#/admin/cards/:id` | CSR SPA (auth-guarded) | Admin | Apps Script `POST getCardAdmin`, `updateCard`, `saveLinks`, `reassignCard`, `deleteCard` | Real-time card editor with sub-link Up/Down reorder, unsaved-change bar, and immutable hardware identity preservation. |
| `#/admin/badge/:id` | CSR SPA (auth-guarded) + `@media print` | Admin | Apps Script `POST getCardAdmin` | Generates crisp CR80 (`85.6mm x 54mm`) printable badge directly in the browser with `QRCodeSVG` and zero server PDF dependency. |
| `#/admin/audit` | CSR SPA (auth-guarded) | Admin | Apps Script `POST listAuditLog` | Reverse-chronological view of the 200 most recent admin and auth events; private operational data never pre-rendered into static HTML. |

## Why Static Hash-Routed SPA (No SSR / SSG / Server Rewrites)

1. **Zero Recurring Cost:** GitHub Pages serves static HTML/CSS/JS free forever with no serverless cold starts or hosting bills.
2. **Subpath Portability:** `vite.config.ts` uses `base: './'` and all assets use relative paths (`./brand/spmc-skti-logo.jpg`, `./sw.js`), so the bundle works identically on root domains and `/<repo>/` project subpaths.
3. **Permanent NFC URLs Without 404s:** Hash fragments (`#/c/:slug`) are never sent to GitHub Pages, so tapping any card resolves directly to `index.html` without needing a `404.html` redirect hack.
4. **Private & Non-Indexable:** All pages emit `<meta name="robots" content="noindex, nofollow">` and `robots.txt` disallows crawling; SSR/SEO provides zero value and increases operational complexity.
5. **Instant Offline App Shell:** Service Worker caches the single static shell so repeat NFC taps load immediately even on weak hospital cellular signals.
