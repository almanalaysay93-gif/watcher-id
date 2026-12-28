# Design System: SKTI Watcher ID

Project: `watcher-id` (SPMC SKTI)
Visual direction: Light clinical institutional UI derived from `public/brand/spmc-skti-logo.jpg`
Motion direction: Animated and premium clinical choreography (GPU-composited only)
Version: `1.0`
Date: `2026-12-28`

## 1. Brand Visual Reference

The official seal (`public/brand/spmc-skti-logo.jpg`) depicts the Southern Philippines Medical Center - Kidney and Transplant Institute mark:
- Outer ring in soft sage green.
- Circular lettering in deep navy ink.
- Central renal vessels and upper wave in deep teal.
- Lower wave in clinical green.
- Bilateral kidney silhouettes in renal crimson.

Every UI surface stays bright, calm, legible, and institutional so hospital staff and watchers immediately trust the pass.

## 2. Color Tokens

| Token | Hex | CSS Variable | Usage Rule |
| :--- | :--- | :--- | :--- |
| Primary Deep Teal | `#1A6B78` | `--color-primary` | Primary buttons (`New Card`, `Save Changes`), active navigation, NFC link accents, focus rings, optional QR foreground. |
| Primary Hover | `#145560` | `--color-primary-hover` | Hover and pressed state for primary controls. |
| Primary Soft | `#E8F3F5` | `--color-primary-soft` | Active nav background, selected filter chip tint, subtle NFC halo wash, `Available` pill background. |
| Clinical Green | `#3B6E4C` | `--color-green` | `Assigned` active status indicator, save confirmations, healthy connection state. |
| Clinical Green Soft | `#EAF3ED` | `--color-green-soft` | `Assigned` status pill background and success toast tint. |
| Sage Ring | `#B5D1B8` | `--color-sage` | Subtle institutional borders, active card outer hairline, seal ring frame, section accents. |
| Renal Crimson | `#9E1418` | `--color-crimson` | Destructive actions, `Lost` card status, `Clear / Reassign` warning modal, inline validation errors, and urgent alerts **only**. |
| Renal Crimson Soft | `#FCEBEC` | `--color-crimson-soft` | `Lost` status pill background and alert banner tint. |
| Deep Navy Ink | `#121A4A` | `--color-ink` | Primary headings, card titles, `card_code` emphasis, default QR code foreground (`#121A4A` on `#FFFFFF`). |
| Slate Body | `#334155` | `--color-slate` | Standard body text, form labels, secondary buttons, metadata values. |
| Muted Ink | `#64748B` | `--color-muted` | Helper text, timestamps, inactive labels, placeholder copy (verify `>= 4.5:1` on `#FFFFFF`). |
| Surface | `#FFFFFF` | `--color-surface` | Cards, modals, tables, header bars, input fields, printable badges. |
| App Canvas | `#F4F7F7` | `--color-canvas` | Page background behind white card surfaces. |
| Hairline | `#D8E4E6` | `--color-hairline` | Default card borders, table dividers, input borders, subtle structural rules. |

### Status Pill Mapping

| Status | Label | Foreground | Background | Border |
| :--- | :--- | :--- | :--- | :--- |
| `available` | Available | `#145560` | `#E8F3F5` | `#B7D7DC` |
| `assigned` | Assigned | `#2C543A` | `#EAF3ED` | `#B5D1B8` |
| `inactive` | Inactive | `#475569` | `#F1F5F9` | `#CBD5E1` |
| `lost` | Lost | `#9E1418` | `#FCEBEC` | `#EBB4B6` |

## 3. Typography Pairing

Use a crisp clinical geometric sans paired with a tabular monospace for operational identifiers.

- **UI Sans (`--font-sans`):** `"Plus Jakarta Sans", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
  - Clear open counters for small mobile screens, confident institutional tone.
- **Data Monospace (`--font-mono`):** `"JetBrains Mono", "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
  - Mandatory for `card_code` (e.g. `SKTI-W-001`), NFC `slug` (`#/c/ward-b-001`), timestamps, and audit IDs. Always apply `font-variant-numeric: tabular-nums`.

### Type Scale

| Role | Size | Weight | Line Height | Tracking | Font |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Public Card Title | `24px` (`1.5rem`) | `700` | `1.2` | `-0.02em` | Sans (`#121A4A`) |
| Admin Page Title | `22px` (`1.375rem`) | `700` | `1.25` | `-0.02em` | Sans (`#121A4A`) |
| Section Heading | `16px` (`1rem`) | `600` | `1.35` | `-0.01em` | Sans (`#121A4A`) |
| Body / Sub-link Label | `15px` (`0.9375rem`) | `500` to `600` | `1.45` | `0` | Sans (`#334155` / `#121A4A`) |
| Table / Form Label | `13px` (`0.8125rem`) | `600` | `1.4` | `0.01em` | Sans (`#334155`) |
| Card Code Badge | `12px` (`0.75rem`) | `600` | `1.2` | `0.06em` | Mono (`#121A4A`) |
| Timestamp / Helper | `12px` (`0.75rem`) | `400` | `1.4` | `0` | Sans or Mono (`#64748B`) |

## 4. Spacing, Layout, Radii, and Shadows

Base spacing unit: `4px`.

- **Spacing steps:** `4`, `8`, `12`, `16`, `20`, `24`, `32`, `40`, `48`.
- **Public NFC page (`#/c/:slug`):** Centered single column, `max-width: 440px`, horizontal padding `16px` on 390px mobile, `24px` on larger screens.
- **Admin shell (`#/admin`):** `max-width: 1200px`, horizontal padding `16px` mobile and `24px` to `32px` desktop.
- **Card Editor:** Two-column desktop grid (`1.25fr` editor sections / `0.75fr` sticky live preview and QR panel, `24px` gap). Stacks cleanly to one column below `1024px`.

### Radii

| Element | Radius |
| :--- | :--- |
| Main cards and modals | `16px` (`rounded-2xl`) |
| Editor sections and preview frame | `12px` (`rounded-xl`) |
| Inputs, buttons, sub-link tiles | `10px` (`rounded-[10px]`) |
| Card code badge | `6px` (`rounded-md`) |
| Status pills and filter chips | `9999px` (`rounded-full`) |

### Elevation and Borders

Keep depth quiet and clinical. Prefer crisp borders over heavy drop shadows.
- **Card resting:** `1px solid #D8E4E6` plus `0 1px 2px rgba(18, 26, 74, 0.04)`.
- **Card active / hover:** `1px solid #B5D1B8` plus `0 6px 18px rgba(26, 107, 120, 0.08)`.
- **Modal / popover:** `1px solid #D8E4E6` plus `0 18px 42px rgba(18, 26, 74, 0.14)`.
- **Focus ring (all interactive controls):** `2px solid #1A6B78` with `2px` offset (`outline-offset: 2px`).

## 5. No-Photo Card Composition Rules

`watcher-id` strictly excludes photos (`C5`).
- **Never render an empty avatar circle, silhouette icon, or initials bubble** as a stand-in for a photo.
- Anchor the card header with left-aligned clinical structure:
  1. Compact SPMC SKTI seal (`44px` to `52px`, pure white backing, `1px solid #B5D1B8` ring).
  2. Top metadata row with monospace `card_code` pill on the left and status pill on the right.
  3. Bold `#121A4A` card title directly below with clean vertical alignment.
  4. Approved public fields rendered as a compact label-value grid with `1px solid #D8E4E6` hairlines (hide empty or private rows completely, never show blank slots).
- For `lost` or `inactive` cards, display only the seal, `card_code`, status pill, and a calm high-contrast status notice box.

## 6. Touch Targets and Mobile Ergonomics

- **Public mobile sub-links:** Full width, minimum height `48px`, `12px` vertical gap between links, leading category icon (`18px`), crisp label, trailing external chevron (`16px`).
- **Admin buttons and icon controls:** Minimum `44x44px` hit area on touch viewports. Provide `aria-label` on every icon-only button.
- **One-handed safety:** Place primary public links in the lower thumb zone below the compact card identity block.
- **Overflow rule:** Zero horizontal scroll at `390x844` and `1440x900`. Long URLs and slugs wrap safely or truncate with selectable copy controls.

## 7. Motion Intent (Animated and Premium Clinical Craft)

Motion must feel precise, calm, and reassuring like a calibrated medical instrument.
Animate **only** GPU-composited properties (`transform` and `opacity`). Never animate `width`, `height`, `top`, `left`, `margin`, or `padding`.

| Moment | Behavior | Timing and Easing | Reduced Motion Fallback |
| :--- | :--- | :--- | :--- |
| **NFC Tap Halo** | One soft `#1A6B78` radial ring expands once behind the SPMC SKTI seal (`scale(0.92 -> 1.18)`, `opacity(0.45 -> 0)`) as the card settles upward (`translateY(10px -> 0)`). | `420ms cubic-bezier(0.22, 1, 0.36, 1)` | Halo hidden. Card renders immediately at `opacity: 1`. |
| **Staggered Card Entrance** | Public sub-links enter at `45ms` steps (cap `270ms`). Admin directory cards enter at `30ms` steps (cap `240ms`) on initial load only. Search typing updates immediately with zero stagger. | `240ms` to `280ms cubic-bezier(0.22, 1, 0.36, 1)` | Immediate render with zero delay or transform. |
| **Header Ambient Sheen** | One subtle diagonal highlight glides across the active card header band (`translateX(-100% -> 100%)`, `opacity: 0.14`). Single pass only. | `900ms ease-out` | Disabled. |
| **Spring Micro-Feedback** | Primary buttons, filter chips, and sub-links compress slightly on press (`scale(0.98)`) and lift softly on desktop pointer hover (`translateY(-1px)`). | `160ms cubic-bezier(0.34, 1.56, 0.64, 1)` | No scale or lift. Keep color feedback only. |
| **Modals and Drawers** | Backdrop fades cleanly while panel settles (`scale(0.96 -> 1)`, `translateY(8px -> 0)`). | `220ms cubic-bezier(0.22, 1, 0.36, 1)` | Instant open and close. |
| **Toasts and Status Banners** | Slide smoothly into view (`translateY(12px -> 0)`, `opacity: 0 -> 1`). | `200ms ease-out` | Instant appear and disappear. |

Global CSS rule: wrap all keyframe and transition utilities with `@media (prefers-reduced-motion: reduce)` fallbacks so animation stops cleanly for sensitive users.

## 8. QR and Print Styling

- Live QR uses `#121A4A` (default) or `#1A6B78` modules on pure `#FFFFFF` with `includeMargin={true}` and `level="H"`.
- Optional center emblem overlays `./brand/spmc-skti-logo.jpg` cleanly with `excavate: true`.
- Print layout (`@media print`) hides navigation, buttons, demo banners, and modals, keeps crisp `#121A4A` ink and `#B5D1B8` borders on `#FFFFFF`, and formats a clean CR80 or half-page badge with no clipping.

## 9. Anti-Pattern Rules (SKTI Watcher ID)

1. **No generic purple, violet, or neon gradients.** Stick strictly to the SPMC SKTI light palette (`#1A6B78`, `#3B6E4C`, `#B5D1B8`, `#9E1418`, `#121A4A`).
2. **No glassmorphism blur bloat.** Avoid frosted transparent cards over busy backgrounds. Use crisp opaque `#FFFFFF` surfaces on `#F4F7F7` canvas with `#D8E4E6` hairlines.
3. **No dark-mode drift.** This is a bright clinical daylight system. Do not introduce dark navy hero blocks, black backgrounds, or dark mode toggles.
4. **No fake avatars or empty photo circles.** Do not place circular placeholder silhouettes, random user initials, or stock portraits anywhere.
5. **No crimson overuse.** Reserve `#9E1418` strictly for destructive actions, `Lost` status, validation errors, and urgent alerts. Never use crimson for routine buttons or decoration.
6. **No cramped sub-links or tiny hit areas.** Never shrink public mobile links below `48px` height.
7. **No layout-jank animations or infinite bouncing.** Never loop pulse halos continuously or animate layout geometry.
8. **No decorative SaaS bloat.** Do not add fake KPI sparklines, social share icons, star ratings, or marketing banners inside clinical pass screens.
