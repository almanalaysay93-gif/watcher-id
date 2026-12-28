# Product Identity: SKTI Watcher ID

Product name: `watcher-id` (SKTI Watcher ID)
Organization: Southern Philippines Medical Center - Kidney and Transplant Institute (SPMC SKTI)
Version: `1.0`
Date: `2026-12-28`
Language: English

## 1. Product Summary

SKTI Watcher ID is a reusable NFC watcher pass web app for SPMC SKTI.
Each physical NFC card stores one permanent URL (`#/c/:slug`) and one matching printed QR code.
Staff update the card record and sub-links inside the web app instead of printing and throwing away disposable cards.

## 2. Core Value

- **Eliminate disposable card waste.** One physical NFC card and printed QR code stay in circulation across many watchers.
- **Keep hardware identity permanent.** Editing details, toggling links, or running `Clear / Reassign Card` preserves `id`, `slug`, and `card_code`.
- **Protect watcher and patient privacy.** Public NFC views hide internal `notes` unconditionally and keep `patient_label`, `patient_room`, and `contact_number` hidden by default.
- **Run at zero recurring cost.** Static GitHub Pages frontend (`base: './'`, hash routing) pairs with a user-owned Google Apps Script Web App and Google Sheet (`Cards`, `Links`, `AuditLog`). Includes a clearly labeled Local Demo mode when `VITE_GAS_WEB_APP_URL` is unset.

## 3. Target Audience

| Audience | Access | Core Needs |
| :--- | :--- | :--- |
| **SKTI Watchers** | Unauthenticated public tap or scan | Open `#/c/:slug` on a phone browser with no app install. Read card code, approved pass details, status pill, and tap enabled sub-links quickly with one hand. |
| **Single SKTI Admin** | Authenticated single account (`skti`) | Search and filter passes, create and edit cards, control public privacy toggles, manage sub-links, clear cards for reuse, export QR codes, print badges, and inspect the audit log. |

## 4. Core Screens and Modals

| Surface | Route or Trigger | Purpose |
| :--- | :--- | :--- |
| **Public NFC View** | `#/c/:slug` | Mobile-first read-only watcher card (390px target). Shows SPMC SKTI seal, monospace `card_code`, deep navy title, status pill, approved public fields, and vertical stack of enabled sub-links (`>= 48px` height). Withholds personal fields and links when status is `lost` or `inactive`. Supports offline cached reads with clear timestamp banner. |
| **Admin Login** | `#/admin/login` | Single admin sign-in. In production mode, verifies salted SHA-256 hash stored in Apps Script `PropertiesService` and issues expiring opaque token in `CacheService`. In Local Demo mode, shows an explicit `Local Demo Mode` banner and one-click `Enter Local Demo Admin` button with zero hardcoded passwords. |
| **Admin Directory** | `#/admin` | Searchable card directory with status filter chips (`All`, `Available`, `Assigned`, `Inactive`, `Lost`), desktop table/grid and 390px mobile card stack, `Copy NFC URL`, `QR` modal trigger, `Edit` action, and `New Card` CTA. |
| **Card Editor** | `#/admin/cards/new`, `#/admin/cards/:id` | Two-column desktop layout (stacked on mobile). Four grouped sections: Hardware Identity, Watcher Assignment, Privacy Visibility, and Sub-Links (add, edit, toggle, delete, Up/Down reorder). Includes live no-photo mobile preview, unsaved-change bar, and `Clear / Reassign Card` confirmation modal. |
| **QR Modal** | `QR` button on directory row or editor | Displays permanent `#/c/:slug` URL in selectable text, high-contrast `QRCodeSVG` (`level="H"`, `#121A4A` or `#1A6B78` on `#FFFFFF`), optional centered SPMC SKTI seal toggle, `Download SVG`, `Download PNG` (1024px), and `Print Badge` action. |
| **Printable Badge** | `Print Badge` trigger (`@media print`) | Clean CR80-friendly (`85.6mm x 54mm`) or half-page clinical badge layout containing the SPMC SKTI seal, `card_code`, card title, QR matrix, and permanent NFC URL. |
| **Audit Log** | `#/admin/audit` | Reverse-chronological admin log (most recent 200 entries) tracking `create_card`, `update_card`, `reassign_card`, `mark_lost`, `update_links`, `delete_card`, `login_success`, and `login_failed` without sensitive secrets. |

## 5. Non-Goals and Explicit Exclusions

- **No photos.** No photo upload, camera capture, selfie check-in, profile image URL, or empty circular avatar placeholder.
- **No AI features.** No chatbots, summaries, auto-fill prompts, or generative widgets.
- **No public SEO or indexing.** All pages carry `<meta name="robots" content="noindex, nofollow">`. `public/robots.txt` disallows all crawlers. No sitemap or analytics trackers.
- **No multi-role RBAC or enterprise SSO.** Single admin account only.
- **No native mobile app or kiosk software.** Runs in standard mobile and desktop browsers.
- **No paid APIs or SaaS lock-in.** Zero per-seat licensing and zero external paid services.

## 6. Success Metrics

- Watcher reads pass status and taps a sub-link within 3 seconds of NFC tap on a 390px phone screen.
- Admin clears, updates, and prepares a returned card for the next watcher in under 60 seconds while keeping `#/c/:slug` unchanged.
- Zero plaintext passwords, password hashes, or signing secrets appear in client source or `dist/`.
- Zero console errors, zero horizontal overflow at `1440px` and `390px`, and WCAG 2.2 AA contrast across all screens.
