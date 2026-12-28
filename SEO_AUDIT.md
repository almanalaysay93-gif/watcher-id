# SEO and AI Discoverability Audit

Project: `watcher-id` (SPMC SKTI reusable NFC watcher pass)
Agent: Agent 6 (AI Discoverability / Free SEO)
Phase: BuildMe v5 Phase 3
Date: 2026-12-28
Scope Classification: **private / noindex**
Verdict: **PASS (Intentionally Excluded from Public Indexing)**

## 1. Executive Summary

`watcher-id` is a private operational tool for Southern Philippines Medical Center Kidney and Transplant Institute (SKTI) watchers and a single SKTI administrator. Public search indexing, XML sitemaps, structured data, and public `llms.txt` files are intentionally excluded.

This audit confirms that crawl blocking, robots meta directives, and endpoint isolation match the confirmed scope in [BUILD_BRIEF.md](file:///D:/al%20ai/projects/watcher-id/BUILD_BRIEF.md).

## 2. Rationale for Private / Noindex Exclusion

1. **Operational privacy**: Cards store hospital watcher pass metadata, ward assignments, room labels, and validity dates. Indexing these routes would expose internal hospital workflow details to search engines and AI scrapers.
2. **Non-public discovery model**: Authorized users open a card only by tapping a physical NFC card (`#/c/:slug`) or scanning its printed QR code. Organic search traffic is not a product goal.
3. **No public catalog**: There are zero approved indexable marketing pages, blog posts, or documentation routes.
4. **LLM crawler exclusion**: Publishing an `llms.txt` file would invite automated indexing and summarization of a restricted hospital pass utility.

## 3. Control Verification

| Control | Target File | Expected State | Verified State | Result |
| --- | --- | --- | --- | --- |
| Crawler block | [robots.txt](file:///D:/al%20ai/projects/watcher-id/public/robots.txt) | `User-agent: *` and `Disallow: /` | Lines 1 to 2 contain `User-agent: *` and `Disallow: /` | PASS |
| Robots meta tag | [index.html](file:///D:/al%20ai/projects/watcher-id/index.html#L6) | `<meta name="robots" content="noindex, nofollow" />` | Line 6 sets `content="noindex, nofollow"` | PASS |
| Language attribute | [index.html](file:///D:/al%20ai/projects/watcher-id/index.html#L2) | `lang="en"` | Line 2 sets `<html lang="en">` | PASS |
| Public sitemap | `public/sitemap.xml` | Absent | File does not exist in `public/` | PASS |
| AI discovery file | `public/llms.txt` | Absent | File does not exist in `public/` | PASS |
| Structured data | [index.html](file:///D:/al%20ai/projects/watcher-id/index.html) | No JSON-LD (`application/ld+json`) | None present | PASS |
| Social preview metadata | [index.html](file:///D:/al%20ai/projects/watcher-id/index.html) | No Open Graph or Twitter card tags | None present | PASS |
| Canonical URL tag | [index.html](file:///D:/al%20ai/projects/watcher-id/index.html) | Absent | None present | PASS |
| Source maps | [vite.config.ts](file:///D:/al%20ai/projects/watcher-id/vite.config.ts#L11) | `sourcemap: false` | Line 11 sets `sourcemap: false` | PASS |

## 4. Public Asset Inventory

Files verified under `D:\al ai\projects\watcher-id\public\`:

- `public/robots.txt` (global `Disallow: /`)
- `public/manifest.webmanifest` (generic app name `SKTI Watcher ID`, no backend URLs, no sensitive metadata)
- `public/sw.js` (offline app shell service worker)
- `public/brand/spmc-skti-logo.jpg` (official SKTI seal asset)

No sitemap, RSS feed, `llms.txt`, `humans.txt`, or verification token file exists.

## 5. Private Endpoint Exposure Check

Inspected files:

- [apiClient.ts](file:///D:/al%20ai/projects/watcher-id/src/services/apiClient.ts): Reads `import.meta.env.VITE_GAS_WEB_APP_URL` at build time. Falls back to `localDemoAdapter` when unset. Zero hardcoded URLs or credentials.
- [gasAdapter.ts](file:///D:/al%20ai/projects/watcher-id/src/services/gasAdapter.ts): Accepts `webAppUrl` as a parameter. Sends no `Authorization` header. Admin write actions (`listCards`, `getCardAdmin`, `createCard`, `updateCard`, `reassignCard`, `deleteCard`, `saveLinks`, `listAuditLog`) require an opaque server-issued session token in the POST body.
- [index.html](file:///D:/al%20ai/projects/watcher-id/index.html): Contains only Google Fonts preconnect/stylesheet links and relative `./brand/spmc-skti-logo.jpg` and `./src/main.tsx` references. Zero API endpoints or secrets.
- [manifest.webmanifest](file:///D:/al%20ai/projects/watcher-id/public/manifest.webmanifest): Uses relative `./` for `start_url` and `scope`. Zero API endpoints.

Result: **PASS** (zero hardcoded private endpoints or credentials exposed in static client assets or metadata).

## 6. Operational Note for Deployment

GitHub Pages serves `public/robots.txt` and `index.html` from the repository root (`base: './'`). Remember that `robots.txt` and `<meta name="robots" content="noindex, nofollow">` deter compliant search engines and AI crawlers, but they are not access control mechanisms. Real protection for admin data and non-public fields relies on Google Apps Script session authentication and the per-field privacy toggles defined in [BUILD_BRIEF.md](file:///D:/al%20ai/projects/watcher-id/BUILD_BRIEF.md).

## 7. Sign-Off

- Indexable routes approved: **0**
- Excluded routes: **All (`*`, `#/c/:slug`, admin views)**
- Sitemap required: **No**
- Structured data required: **No**
- Public `llms.txt` required: **No**
- Final verdict: **PASS**
