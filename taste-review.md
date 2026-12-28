# Taste Review: `watcher-id` (SPMC SKTI Watcher ID)

Role: Agent 3 (Taste Specialist)
Phase: BuildMe v5 Phase 3
Date: 2026-12-28
Targets: Agent 2 (Frontend Architect), Agent 5 (Motion Specialist)
Status: Approved Direction

---

## 1. Core Creative Direction

`watcher-id` must feel like a real, issued hospital credential brought to glass, not a generic SaaS admin template.
Every pixel should communicate institutional trust from the Southern Philippines Medical Center, Kidney and Transplant Institute.
The design language is **Tactile Clinical Credential**: calm light surfaces, crisp physical ID-card geometry, exact alignment, restrained color, and purposeful, GPU-composited motion that feels like an NFC reader confirming a real tap.

---

## 2. Signature Visual Motif: Tactile Physical ID-Card Geometry

Build the public view (`#/c/:slug`), the editor live preview, and the printable badge from one shared card anatomy (`PublicCardSurface`).
Make the pass look physically crafted through five specific details:

1. **Crisp Teal Header Band**
   - Top edge band in Deep Teal (`#1A6B78`) with a subtle `1px` bottom rule in Clinical Green (`#3B6E4C`) or Sage (`#B5D1B8`).
   - Holds the official SPMC SKTI seal (`./brand/spmc-skti-logo.jpg`) on a clean white circular mat with no cropping distortion.
   - Keep the band compact (`56px` to `64px` high on mobile). Do not inflate it into a hero banner.
   - Never apply decorative neon gradients, blobs, or dark-mode glass.

2. **Subtle Sage Ring Accent**
   - Frame the outer pass surface with a `1px` `#D8E4E6` hairline and a quiet inner/accent border or ring in Soft Sage (`#B5D1B8`) so the card reads as laminated stock sitting on `#F4F7F7`.
   - Use restrained radius: `rounded-2xl` (`16px`) for the physical pass container, `rounded-xl` (`12px`) for nested link buttons and section cards, `rounded-lg` (`8px`) for inputs, and `rounded-full` only for status pills and the seal frame.
   - Keep elevation shallow and clinical: one crisp hairline plus a soft cool shadow (`0 1px 2px rgba(18, 26, 74, 0.05), 0 8px 24px rgba(18, 26, 74, 0.06)`).

3. **Embossed-Style Monospace Card Code**
   - Render `card_code` (for example `SKTI-W-001`) as a small, tactile engraved badge chip right beside or above the card title.
   - Use monospace font with `tabular-nums`, uppercase tracking (`0.08em`), subtle `#F4F7F7` recessed surface, `#D8E4E6` top/bottom border, and `#121A4A` ink.
   - Add a whisper-light top inner highlight (`inset 0 1px 0 rgba(255, 255, 255, 0.9)`) to suggest stamped plastic lettering without heavy skeuomorphism.

4. **NFC Wave Pulse Ring**
   - On public card mount, emit one calm concentric teal ring (`#1A6B78` at low opacity) expanding behind the SPMC SKTI seal (`scale 0.92` to `1.18`, `opacity 0.45` to `0`).
   - Run it once on load (`420ms` to `520ms`). Never loop it continuously, because constant pulsing reads as an emergency alarm in a hospital environment.
   - Add a tiny static concentric NFC arc icon beside `card_code` to reinforce that the card is reusable tap hardware.
   - Respect `prefers-reduced-motion: reduce` by removing the pulse animation entirely.

5. **Clean QR Badge Frame**
   - In `QrCodeModal` and `PrintableBadge`, frame the QR code inside a crisp `#FFFFFF` well with generous quiet-zone margin, a `1px` `#B5D1B8` border, and tiny corner registration ticks or a clean thin rule separating the matrix from the selectable NFC URL below.
   - Default matrix ink to Deep Navy (`#121A4A`) with optional Deep Teal (`#1A6B78`).
   - Pair the centered SPMC SKTI emblem only when `level="H"` error correction and `excavate: true` are active.

---

## 3. Typographic Hierarchy and Tabular Numeric Discipline

Use a tight, disciplined type scale built for instant arm's-length scanning on a `390px` phone and dense scannability on a `1440px` admin screen:

- **Primary Headings / Card Name**: `#121A4A` (Deep Navy), semibold or bold (`600` to `700`), tight tracking (`-0.015em`), clear line height (`1.2`).
- **Institutional Label**: `11px` to `12px`, uppercase, tracking (`0.06em`), `#3B6E4C` or `#64748B`, medium weight (`500`). Never shout with bold all-caps paragraphs.
- **Body / Profile Metadata**: `#334155` (Slate), `14px` to `15px`, normal weight (`400`), line height (`1.5`).
- **Muted / Helper / Footer Timestamps**: `#64748B`, `12px` to `13px`, normal weight (`400`).
- **Monospace Hardware Data** (`card_code`, NFC URL slug, audit IDs): crisp monospace stack (`ui-monospace`, `SFMono-Regular`, `Menlo`, `monospace`) with `font-variant-numeric: tabular-nums`.
- **Tabular Numeric Discipline (Mandatory)**: Apply `tabular-nums` to all of the following so columns and live updates never jitter:
  - Directory stat counts (Total, Assigned, Available, Lost)
  - Card codes (`SKTI-W-001`, `SKTI-W-012`)
  - Sub-link counts and sort order indices
  - Validity dates (`YYYY-MM-DD`)
  - Last-updated and `AuditLog` timestamps
  - Contact numbers

---

## 4. High-Trust Light Hospital Palette Restraint

Enforce strict surface-to-accent ratios so the app feels sterile, calm, and authoritative:

| Token | Hex | Allowed Role | Restraint Rule |
| :--- | :--- | :--- | :--- |
| App Canvas | `#F4F7F7` | Page background behind cards | Keep neutral and airy across all routes |
| Card Surface | `#FFFFFF` | Credential card, table panels, modals | Primary high-contrast reading plane |
| Hairline | `#D8E4E6` | Structural dividers, input borders | Prefer `1px` borders over heavy drop shadows |
| Sage Ring | `#B5D1B8` | Credential frame accent, subtle active tints | Use lightly as institutional trim |
| Deep Navy Ink | `#121A4A` | Headings, card title, default QR ink | Main authority color |
| Slate Body | `#334155` | Body text, form values, link labels | Readable WCAG AA contrast on `#FFFFFF` |
| Muted Ink | `#64748B` | Captions, metadata, timestamps | Never use for critical alerts or status labels |
| Deep Teal | `#1A6B78` (hover `#145560`, soft `#E8F3F5`) | Primary CTAs, active nav, NFC accent, `Available` status pill | One dominant interactive color |
| Clinical Green | `#3B6E4C` (soft `#EAF3ED`) | `Assigned` / active card pill, save confirmations | Quiet reassurance, never neon lime |
| Renal Crimson | `#9E1418` (soft `#FCEBEC`) | **`Lost` status, Delete, Clear/Reassign destructive warning, Alert states ONLY** | Forbidden on decorative icons, headers, charts, or primary CTAs |

Special rule for `Inactive` status pill: use neutral slate (`#475569` text on `#F1F5F9` fill with `#CBD5E1` border) so it never competes with Teal (`Available`), Green (`Assigned`), or Crimson (`Lost`).

Special rule for Crimson (`#9E1418`): if a screen has no lost card, no error, and no destructive modal open, Renal Crimson must appear **zero times** on that screen (except subtle ghost hover/text for an explicit Delete or Mark Lost action).

---

## 5. Craft Details for Motion (Agent 5)

The user requested animated and premium motion. Keep the physics **crisp, damped, and physical**, like sliding a rigid card across a reception desk:

- **Primary Curve**: smooth exponential settle `cubic-bezier(0.22, 1, 0.36, 1)`. Zero overshoot on card mounts, modals, or link stacks.
- **Tactile Press**: buttons and filter chips dip smoothly to `scale(0.98)` on active press (`120ms` to `160ms`). Avoid bouncy rubber springs (`scale` overshoot above `1.02` feels toy-like).
- **Signature Choreography**:
  - Public mount: single teal NFC wave pulse halo + `10px` upward card settle (`420ms`).
  - Header sheen: one subtle diagonal translucent highlight sweep across the Deep Teal band (`900ms`, single pass, `opacity <= 0.14`).
  - Sub-link stack: short stagger (`45ms` step, capped at `270ms` total) so the card feels immediately usable, never slow.
  - Directory search: instant swap on keystroke. Reserve stagger (`30ms` step, capped at `240ms`) strictly for initial load.
- **Performance & Safety**: animate `transform` and `opacity` only. Never animate `height`, `width`, `top`, `left`, or `box-shadow` in loops. Disable all transforms, pulses, sheens, and staggers under `prefers-reduced-motion: reduce`.

---

## 6. Avoid Checklist (Hard Gates for Agents 2 and 5)

### Avoid for Agent 2 (Frontend Architect)
- **No generic `rounded-3xl` cards or pills everywhere.** Keep card geometry crisp (`rounded-2xl` outer pass, `rounded-xl` inner surfaces).
- **No neon, purple, cyan, or rainbow gradients.** Stick strictly to the flat SPMC SKTI light clinical palette with solid fills and crisp `1px` rules.
- **No giant empty hero banners on admin views.** The Admin Directory (`#/admin`) starts straight with the compact institutional top bar, scannable stat strip, search/filter bar, and card list above the fold.
- **No blank photo circles or empty avatar placeholders.** The credential header is engineered explicitly for zero photos: left-aligned SPMC SKTI seal, engraved `card_code` chip, bold `#121A4A` title, and status pill.
- **No crimson misuse.** Never use `#9E1418` for brand accents, decorative badges, or neutral buttons.
- **No heavy SaaS drop shadows or nested glassmorphism.** Rely on `#FFFFFF` over `#F4F7F7`, `#D8E4E6` hairlines, and `#B5D1B8` sage trim.
- **No cramped touch targets.** Keep public sub-links at `>= 48px` height and admin controls at `>= 44px` hit height.
- **No misaligned numbers.** Never render card codes, counts, dates, or timestamps without `tabular-nums`.

### Avoid for Agent 5 (Motion Specialist)
- **No sluggish bounce animations or elastic overshoots.** Hospital tools must feel exact, confident, and fast.
- **No infinite looping glows, floating cards, or repeating NFC radar pulses.** Run the NFC pulse and header sheen once on mount.
- **No blocking entrance delays.** Users tapping an NFC card at a hospital desk must read the card name and status within `0.5s`.
- **No stagger on live search or filter updates.** Re-running entrance staggers while typing feels broken.
- **No layout-thrashing animations.** Do not animate `filter: blur(...)`, `width`, `height`, `margin`, or `padding`.
- **No missing reduced-motion fallback.** Every keyframe and transition must respect `prefers-reduced-motion: reduce`.

---

## 7. Quick Sign-Off Criteria

Before handing off to QA (Agents 7, 10, 12), confirm visually at both `1440px` and `390px`:
1. Squint test on `#/c/:slug`: reads immediately as an official SPMC SKTI physical pass with a crisp teal band, sage ring, monospace code chip, and clean vertical link stack.
2. Zero blank avatar circles and zero neon/gradient slop on any route.
3. Renal Crimson (`#9E1418`) appears only on Lost, Delete, Mark Lost, Clear/Reassign warning, or error/alert states.
4. Initial NFC tap feels alive for ~0.5s, then settles into calm clinical stillness.
