# Confirmed build brief

Version / date / user confirmation: v1.0-confirmed / 2026-12-28 / Round 1 + Round 2 confirmed by user

## Product and platform
Audience: SKTI watchers (cards lent to watchers) and single SKTI admin.
Problem: Eliminates waste from disposable watcher ID cards by making NFC cards reusable. Admin reassigns and edits the card profile and sub-links inside the app when a card is lent to a new watcher.
Platform: Static web app hosted on **GitHub Pages** (`Vite + React + TypeScript + Tailwind CSS`), English language.
Top 3 jobs and screens (confirmed):
1. Card directory / list (search, status filter, NFC link copy, QR modal/download, printable badge)
2. Card editor (edit card name, profile details, patient privacy toggles, add/delete/reorder/toggle sub-links, one-click Clear/Reassign Card, no photo)
3. Public NFC tap / view page opened by standard URL (`#/c/:slug`) + custom QR code per profile link
Repo: new repo at `D:\al ai\projects\watcher-id`.
Backend: **Google Apps Script Web App** (`google-apps-script/Code.gs`) connected to the user's Google Sheet (chosen option 3A; pairs cleanly with GitHub Pages). Includes a clearly labeled Local Demo fallback mode when `VITE_GAS_WEB_APP_URL` is unset so the app builds, runs, and passes local QA immediately.
Exclusions: no photo upload, no native app, no multi-role RBAC, no in-product AI, no public SEO/indexing.

## Journeys and permissions
- Public watcher tap (unauthenticated): open standard NFC URL (`#/c/:slug`) or scan custom QR code -> view read-only Watcher ID card name, approved public profile fields, status pill, and clickable enabled sub-links. Sensitive fields (patient full identifier, internal contact, internal notes) stay hidden on public view unless explicitly flagged public by admin.
- Single admin sign in: username `skti`, initial password set in Apps Script `PropertiesService` (never plaintext in the GitHub Pages JS bundle). User requested initial password `sktidvo` (flagged weak; stored only as salted SHA-256 hash inside Apps Script `PropertiesService` setup instructions and changeable via setup function). Server issues expiring opaque session token validated on every write.
- Admin journeys: sign in, view/search/filter cards, create card, edit card name and profile details, add/delete/reorder/toggle sub-links, Clear/Reassign card for reuse, preview public view, export custom QR (PNG/SVG), print ID badge, view Audit Log, sign out.
- Recovery/edge states: loading skeletons, empty directory/links state, offline cached read banner, network/Apps Script error with retry, invalid/lost card state, expired admin session redirect to login.

## Design and content
Theme: Light theme with SPMC SKTI brand colors extracted from `public/brand/spmc-skti-logo.jpg`:
- Primary deep teal: `#1A6B78` (hover `#145560`, soft `#E8F3F5`)
- Secondary clinical green: `#3B6E4C` (soft `#EAF3ED`), sage ring border `#B5D1B8`
- Accent renal crimson: `#9E1418` (soft `#FCEBEC`, destructive/lost/alerts only)
- Deep navy ink: `#121A4A` (primary headings), slate body `#334155`, muted `#64748B`
- Light canvas: `#FFFFFF` card surface, `#F4F7F7` app canvas, `#D8E4E6` hairlines
Logo: `D:\al ai\projects\watcher-id\public\brand\spmc-skti-logo.jpg` (official seal: Southern Philippines Medical Center - Kidney and Transplant Institute).
Motion: **Animated and premium** (user Round 2 #7). Activate Agent 5 with premium craft choreography (staggered card reveal, spring micro-interactions, NFC tap pulse halo, QR reveal, smooth drawer/modal transitions, subtle ambient sheen), strictly GPU-composited (`transform`/`opacity`), crisp clinical pacing, and full `prefers-reduced-motion` fallback.
Language: English.
Design Arena: skipped (visual direction settled on SPMC SKTI light clinical palette + official logo).

## Data, backend and integrations
Backend: Google Apps Script Web App (`google-apps-script/Code.gs`) bound to Google Sheet with 3 tabs:
- `Cards`: `id`, `slug`, `card_code`, `title`, `watcher_name`, `patient_label`, `patient_room`, `ward_unit`, `contact_number`, `status`, `valid_from`, `valid_until`, `notes`, `show_watcher_name`, `show_patient_label`, `show_patient_room`, `show_ward_unit`, `show_contact`, `show_valid_dates`, `updated_at`
- `Links`: `id`, `card_id`, `label`, `url`, `category`, `sort_order`, `is_enabled`, `updated_at`
- `AuditLog`: `id`, `timestamp`, `card_id`, `action`, `summary`, `actor`
Safety rules: `LockService.getScriptLock()` for serialized writes, neutral formula-injection prefixing (`'` before leading `=`, `+`, `-`, `@`), URL scheme allowlist (`https:`, `http:`, `tel:`, `mailto:`), strict JSON envelope, `PropertiesService` secrets.
QR generation: `qrcode.react` (`QRCodeSVG`) with SPMC SKTI `#121A4A`/`#1A6B78` modules, `level="H"`, optional centered SPMC SKTI emblem, PNG/SVG download, printable badge layout.
Photos: excluded ("no photo").
Payments/external paid APIs: none (zero-cost default).

## Mobile, motion and accessibility
Mobile-first public NFC tap page (`/c/:slug`, 390px target, 48px tap targets, one-handed use).
Responsive admin dashboard (desktop 1440px table/grid + mobile 390px card stack).
Offline: versioned service worker (`sw.js`) for app shell + `localStorage` cache of last-viewed public cards with clear offline banner.
Motion: animated and premium, `prefers-reduced-motion: reduce` disables transforms/parallax/stagger loops cleanly.
Accessibility: WCAG 2.2 AA contrast, keyboard navigation, visible focus rings, ARIA labels on icon buttons, modal focus trapping, 14 UX laws mapped and audited in `UX_LAWS_AUDIT.md`.

## AI
Not required (user Round 2 #8: "no ai"). Agent 14 is `not-applicable`.

## Research capabilities
Agent-Reach 1.6.1 installed via uv. Public/keyless research completed:
- Agent 15: `research/FEATURE_APPROACHES.md`
- Agent 11: `REFERENCES.md` and `research/FEATURE_REVIEWS.md`
Decision note: Rule 1 originally favored Sheets API v4 + Service Account assuming a Node server. User chose Option 3A (Google Apps Script Web App) + #10 (GitHub Pages static host), which makes Apps Script Web App the authoritative architecture decision (with `LockService`, `PropertiesService`, and client-side read cache).

## Acceptance and delivery
Hosting target: GitHub Pages (static `dist/`, Vite `base: './'`, hash routing `#/c/:slug` so deep NFC links never 404 on GitHub Pages).
Automated tests: Vitest unit tests (validation, URL sanitization, formula-injection guard, state/cache, Demo API adapter) + `tsc --noEmit` + `vite build`.
QA gates: `browser-qa.mjs` at 1440px and 390px, security audit (20 checks), bug hunt, perf/a11y audit, observability setup, token snapshots, SEO/noindex audit, VOICE.md, anti-slop enforcer (13 detectors + `architecture-rules.json`), UX_LAWS_AUDIT.md.
Pre-deploy live monitoring (Agent 13): `blocked` awaiting authorized live GitHub Pages URL.

## Model routing (confirmed)
- Planning (Agent 21): `Gemini Neon (High)`
- Quality checkers (Agents 22, 16, 8, 10, 7, 4): `Gemini Neon (High)`
- Other subagents (Agents 1, 2, 3, 5, 6, 9, 11, 12, 15, 17, 18, 19, 20): `Gemini Helium (Medium)`

## Agent activation matrix

| ID | Role | Disposition | Requirement / reason | Phase / dependencies | Output / evidence |
| --- | --- | --- | --- | --- | --- |
| 0 | Master Orchestrator | active | Coordinates all phases, budgets, gates | All phases | ORCHESTRATOR.md |
| 1 | Impeccable Director | active | Product and design direction | Phase 3 after references | PRODUCT.md, DESIGN.md |
| 2 | Frontend Architect | active | Rendering decision, UI tokens, core app | Phase 3 after Agent 20 | rendering-decision.md, src/ |
| 3 | Taste Specialist | active | Visual distinction review | Phase 3 | taste-review.md |
| 4 | UI/UX Auditor | active | Journeys, states, mobile, 14 UX laws | Phase 3 (Neon High) | UX_LAWS_AUDIT.md |
| 5 | Motion Specialist | active | Premium animated motion + reduced-motion | Phase 3 | motion-report.md |
| 6 | AI Discoverability | active | Private/noindex reasoned exclusion | Phase 3 / 6 | SEO_AUDIT.md, public/robots.txt |
| 7 | Anti-Slop Enforcer | active | 13 detectors + architecture-rules.json | Phase 3 / 5 (Neon High) | anti-slop-report.md |
| 8 | Bug Hunter | active | Functional, auth, edge-case QA | Phase 3 / 5 (Neon High) | bug-report.md |
| 9 | Content Voice | active | VOICE.md and final microcopy | Phase 3 | VOICE.md |
| 10 | Performance/A11y Auditor | active | WCAG 2.2 AA and measured perf | Phase 3 / 5 (Neon High) | perf-a11y-report.md |
| 11 | Reference Analyzer | active (done) | Top 3 reference teardown + feature reviews | Phase 1 | REFERENCES.md, research/FEATURE_REVIEWS.md |
| 12 | Token Snapshotter | active | 1440/390 screenshots and token drift | Phase 3 / 5 | token-snapshot.md, .buildme/qa/ |
| 13 | Post-Launch Monitor (Agent 19 child) | blocked | Awaits authorized live GitHub Pages URL | Post-deploy | monitor/MONITOR.md |
| 14 | ADK Agent Builder | not-applicable | User confirmed "no ai" (Round 2 #8) | N/A | N/A |
| 15 | Competitor Researcher | active (done) | Competitors and Sheets backend discovery | Phase 1 | research/FEATURE_APPROACHES.md |
| 16 | Security Gate | active | 20 checks, FAIL blocks ship | Phase 3 / 5 (Neon High) | security-audit.md |
| 17 | State + Data | active | State architecture, Apps Script + Demo adapters | Phase 3 | state-architecture.md |
| 18 | Caching + Offline | active | Cache strategy, sw.js, offline fallback | Phase 3 | caching-strategy.md, public/sw.js |
| 19 | Observability | active | Logging wrapper, error boundary, rollback | Phase 3 / 5 | observability-setup.md, rollback-plan.md |
| 20 | Architecture | active | Folder tree, boundaries, rules JSON | Phase 3 | architecture.md, architecture-rules.json |
| 21 | Markdown Planner / Author | active | Writes five governing Markdown files | Phase 2.5 (Neon High) | project_context.md, constitution.md, spec.md, plan.md, tasks.md |
| 22 | Independent Planning Reviewer | active | Independent PASS before implementation | Phase 2.5 (Neon High) | planning-review.md |

Design Arena selected/skipped and reason: skipped (user confirmed light theme with SPMC SKTI colors and official logo).
Open decisions, capability gaps and agreed defaults:
- Weak initial admin password (`sktidvo`) flagged; never embedded plaintext in client JS; stored as salted SHA-256 hash in Apps Script `PropertiesService` with change-password instruction.
- GitHub Pages requires hash routing (`#/c/:slug`) and Apps Script Web App URL env (`VITE_GAS_WEB_APP_URL`); demo fallback mode enables local testing without a live Sheet.
Additional host implementation owners for backend/native/offline tasks: Agent 17 owns Google Apps Script `google-apps-script/Code.gs` + data adapters; Agent 18 owns `public/sw.js` and offline cache.

## Free SEO scope
Public / private / native-only, with rationale: **private / noindex** (personal SKTI watcher card project, contains watcher/room operational metadata).
Approved indexable routes and excluded private routes: none indexable; all routes carry `<meta name="robots" content="noindex, nofollow">`.
Canonical origin / sitemap strategy / applicable schema / languages: no public sitemap; `robots.txt` disallows all crawling; English (`lang="en"`).
SEO_AUDIT.md and reports/seo-static.json output paths: `D:\al ai\projects\watcher-id\SEO_AUDIT.md`.

## Markdown planning gate (before implementation)
Canonical paths: `D:\al ai\projects\watcher-id\{project_context,constitution,spec,plan,tasks}.md`
Native Spec Kit command availability: bundled-template adapter mode.
Agent 0 readiness result: pending Agent 21 author + Agent 22 independent PASS.
