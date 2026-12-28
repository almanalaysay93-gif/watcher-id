# Reference Analysis: `watcher-id`

Agent 11 (Reference Analyzer) report for **SKTI Watcher ID** (Southern Philippines Medical Center - Kidney and Transplant Institute).
This document analyzes public product documentation and observable workflows for the three references shortlisted by Agent 15.
All observations come from public product pages and search documentation.
No private dashboard screenshots or authenticated accounts were accessed.
Unverified behavior is labeled as an assumption.

## 1. Product Context

`watcher-id` is a reusable NFC-linked Watcher ID card database web app for SKTI.
A single SKTI admin lends physical NFC cards to hospital watchers and updates each card profile inside the app when the card changes hands.
The system enforces a light clinical theme using SPMC SKTI colors extracted from `SPMC_SKTI_LOGO.jpg`.

| Role | Color | Hex | Usage Rule |
| :--- | :--- | :--- | :--- |
| Primary teal | Deep teal | `#1A6B78` | Primary actions, active nav, NFC link accents, QR foreground option |
| Secondary green | Clinical green | `#3B6E4C` | Active card status badges, save confirmations |
| Border sage | Soft sage | `#B5D1B8` | Card borders, dividers, subtle tints |
| Alert crimson | Renal crimson | `#9E1418` | Destructive actions, revoked or lost card status only |
| Primary ink | Deep navy | `#121A4A` | Headings, card title text, high-contrast labels |
| Canvas | White / clinical mist | `#FFFFFF` / `#F5F8F8` | Page background (`#F5F8F8`), card surfaces (`#FFFFFF`) |

Hard constraints for every reference decision:
- No photo upload or avatar slot on any card or public profile.
- Standard permanent URL written once to each physical NFC tag (`/c/:slug` or `/c/:id`).
- Custom downloadable QR code generated per card profile link.
- Single admin authentication with no multi-role RBAC.
- Google Sheets backend owned by SKTI.
- Three core screens only: card directory, card editor, and public NFC view.

---

## 2. Reference Teardowns

### R1. Blinq (`https://blinq.me`)

Category: Reusable NFC digital business card platform.
Verified public facts:
- Physical NFC tags open a mobile browser page with no app required for the recipient.
- Each card has a dynamic QR code that points to the cloud-hosted profile URL.
- Users update contact fields and links without changing the physical NFC card or reprinting the QR code.
- Team dashboard (`dash.blinq.me`) supports multi-card provisioning, centralized branding templates, and locked corporate styling.
- Pricing is per user or per seat SaaS, focused on sales networking, lead capture, and CRM export.

Relevance to `watcher-id`:
- High relevance for the permanent-tag-to-mutable-record contract.
- High relevance for the locked institutional branding model (SPMC SKTI header and palette across all cards).
- Low relevance for lead capture, CRM sync, email signatures, widgets, and virtual meeting backgrounds.

Assumption:
- Public NFC profile pages on Blinq render primary identity fields above the link list with minimal chrome.

### R2. Linktree (`https://linktr.ee`)

Category: Link-in-bio hub and QR code manager.
Verified public facts:
- Public page renders a single mobile-first vertical stack of clickable sub-links under a compact profile header.
- Admin dashboard places the QR code action inside the Share workflow next to the public URL display.
- QR preview updates live when color or center logo settings change.
- Export supports print-ready PNG and SVG files from the same admin panel.
- Paid tiers gate custom HEX colors, logo removal, and custom logo placement in the center of the QR matrix.

Relevance to `watcher-id`:
- High relevance for the public NFC tap page layout (single vertical column, big touch targets, instant scan readability on a phone screen).
- High relevance for putting Copy NFC URL and QR Preview/Download directly next to the card URL in the admin flow.
- Low relevance for monetization blocks, social embeds, creator analytics, and ad-supported free branding.

Assumption:
- Linktree keeps a live preview frame near link editing controls so admins immediately see public-page changes.

### R3. Vizito / Visitly (`https://vizito.eu`, `https://visitly.io`)

Category: Hospital and workplace visitor management systems (VMS).
Verified public facts:
- Both platforms support contactless QR check-in using a visitor phone.
- Hospital workflows focus on ward visibility, live active headcounts, compliance audits, and fast visual badge verification.
- Visual badges use clear color-coded labels so hospital staff can identify visitor status and destination ward at a glance.
- Vizito highlights ISO 27001 and GDPR compliance for healthcare logs.
- Visitly highlights simple tablet/kiosk deployment, SMS/email host alerts, and centralized backoffice reporting.

Relevance to `watcher-id`:
- High relevance for clinical visual hierarchy: clear status badge (`Available`, `Assigned`, `Lost`, `Inactive`), ward or assignment clarity, and instant legibility without decorative noise.
- High relevance for auditability when cards are reassigned or revoked.
- Low relevance for lobby kiosks, thermal badge printers, visitor selfie capture, and SMS host paging.

---

## 3. Steal / Beat / Avoid Matrix

| Reference | Steal (Adopt in `watcher-id`) | Beat (Do Better for SKTI) | Avoid (Reject Explicitly) |
| :--- | :--- | :--- | :--- |
| **R1. Blinq** | **S1.** Permanent NFC URL (`/c/:slug`) written once and reused across watchers. **S2.** Locked institutional SPMC SKTI header and palette so every card looks official. **S3.** App-free mobile browser open for anyone tapping or scanning. | **B1.** Zero per-seat SaaS cost via Google Sheets ownership. **B2.** Built for physical card lending and rapid reassignment instead of permanent employee ownership. **B3.** Clear `Assigned` vs `Available` vs `Lost` pass state right in the card directory. | **A1.** Profile photos and cover banners. **A2.** Lead capture forms, AI notetaker, CRM export, and sales tags. **A3.** Apple Watch widgets, email signatures, and virtual meeting backgrounds. |
| **R2. Linktree** | **S4.** Mobile-first vertical stack of sub-links with 44px minimum tap height. **S5.** QR preview and PNG/SVG download sitting directly beside the card URL copy button. **S6.** Branded QR colors (`#1A6B78` or `#121A4A` on `#FFFFFF`) with optional center logo toggle. | **B4.** Multi-card directory with search and status filter in one free admin app. **B5.** No third-party Linktree branding, ads, or paid gates on SVG/PNG QR export. **B6.** Crisp clinical no-photo typography header instead of a blank circular avatar placeholder. | **A4.** Social creator themes, dark neon gradients, and animated stickers. **A5.** Tip jars, affiliate blocks, and marketing embeds. **A6.** Leaving an empty avatar circle where a photo would normally go. |
| **R3. Vizito / Visitly** | **S7.** High-contrast color-coded status pills (`#3B6E4C` active, `#1A6B78` available, `#9E1418` lost/revoked). **S8.** Optional lightweight reassignment trail (`AuditLog` tab) for accountability. **S9.** Scannable metadata line (card code, ward or note, last updated date). | **B7.** No lobby kiosk, thermal badge printer, or hardware maintenance required. **B8.** Reusable NFC card flow works on any low-cost NTAG213/215 card and any smartphone browser. **B9.** Simple Google Sheets schema that SKTI staff can inspect or back up directly. | **A7.** Visitor selfie capture or photo badges. **A8.** Mandatory kiosk check-in forms and digital signature waivers inside v1. **A9.** Multi-tenant enterprise RBAC, SMS/Slack host paging, and HIPAA BAA SaaS complexity. |

---

## 4. Screen-by-Screen Blueprint

### Screen 1: Card Directory (Admin Home)
- Light `#F5F8F8` canvas with crisp `#FFFFFF` cards or dense table rows framed by `#B5D1B8` borders.
- Top bar shows the SPMC SKTI logo, `Watcher ID` title in `#121A4A`, search box, status filter chips, and `New Card` primary button in `#1A6B78`.
- Each card entry displays card code, current watcher/card name, status pill, sub-link count, last updated date, `Copy NFC URL` button, `QR` modal trigger, and `Edit` action.
- Show an explicit empty-search state and a clear `Reset Filters` button.

### Screen 2: Card Editor (Admin Edit Flow)
- Two-column desktop layout (stacked on mobile): left column for editable fields, right column for live no-photo mobile card preview and QR download panel.
- Editable fields: card name, stable NFC slug (read-only after creation or guarded with a confirmation warning), status (`Available`, `Assigned`, `Inactive`, `Lost`), and short profile note.
- No photo upload control and no empty avatar placeholder.
- Sub-links section supports add, inline edit, delete, and explicit up/down reorder buttons (plus optional drag handle) so touch users and keyboard users can reorder reliably.
- Single `Save Changes` bar with unsaved-changes state and clear `#9E1418` confirmation modal for destructive actions (delete sub-link, mark lost, reset card for next watcher).
- `Clear / Reassign Card` quick action wipes watcher name and note (or keeps reusable links) in one safe step while preserving the permanent NFC URL.

### Screen 3: Public NFC Tap / View Page (`/c/:slug`)
- Fast, read-only, zero-login page designed first for 390px phone screens.
- Compact clinical header band: SPMC SKTI logo mark, `Southern Philippines Medical Center - Kidney and Transplant Institute`, and soft `#B5D1B8` bottom hairline.
- No-photo identity card: card code badge in monospace, bold `#121A4A` card name, status pill, and concise profile note.
- Vertical stack of high-contrast sub-link buttons (`min-height: 48px`) opening external targets safely (`rel="noopener noreferrer"`).
- Inactive or lost cards show a clear read-only notice in `#9E1418` accent without leaking private notes or admin links.
- Footer shows last updated timestamp and no edit controls when unauthenticated.

### QR Code Modal / Printable Card View
- Displays the exact permanent NFC URL under the QR code in selectable text.
- Renders a high-contrast QR matrix (`#121A4A` or `#1A6B78` on `#FFFFFF`, quiet zone margin included, error correction `H` when center logo is enabled).
- Provides one-click `Download SVG`, `Download PNG`, and `Print` actions.
- Warning note reminds staff to scan-test the printed QR code after choosing a logo overlay or colored foreground.

---

## 5. Summary Recommendations

1. **R1 Layout Rule:** Design the card header explicitly for **no photo** (left-aligned SPMC SKTI seal or card code badge, bold `#121A4A` title, status pill). Never leave a placeholder circle.
2. **R2 QR Rule:** Keep QR preview and SVG/PNG download directly inside the card directory row and editor preview so admin staff can print or verify cards in two clicks.
3. **R3 Reuse Rule:** Treat the NFC slug (`/c/:slug`) as permanent hardware identity and add a `Reassign / Clear Card` workflow so lending a card to a new watcher is fast and safe.
