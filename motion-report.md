# Motion Audit and Choreography Specification: `watcher-id`

Role: Agent 5 (Motion Specialist)
Phase: BuildMe v5 Phase 3
Date: 2026-12-28
Project: `watcher-id` (SPMC SKTI Watcher ID)
Overall Status: **PASS** (with 2 minor spec-sync warnings)

## 1. Audited Files

- `DESIGN.md` (Section 7 Motion Intent)
- `taste-review.md` (Section 5 Craft Details for Motion and Section 6 Avoid Checklist)
- `src/styles/motion.css` (189 lines)
- `src/styles/tokens.css` (102 lines)

## 2. Executive Summary

`src/styles/motion.css` implements a calm, physical, GPU-composited motion system tailored to the SPMC SKTI clinical credential aesthetic. All 7 keyframes animate only `transform` and `opacity`. Zero keyframes animate layout geometry, blur filters, or infinite loops. Every animation utility includes a complete `@media (prefers-reduced-motion: reduce)` fallback.

Two minor warnings exist:
1. **Timing spec mismatch (warn):** `DESIGN.md` lists `160ms cubic-bezier(0.34, 1.56, 0.64, 1)` for press micro-feedback and `420ms` for NFC halo. `motion.css` uses `140ms cubic-bezier(0.22, 1, 0.36, 1)` and `460ms` to match the stricter damped physics in `taste-review.md`. Update `DESIGN.md` to match `motion.css`.
2. **Exit transitions and runtime gating (warn):** Modals and toasts define enter animations only, with no exit keyframe. Directory stagger (`.skti-dir-stagger`) must be gated in React to initial load only so live search never re-triggers entrance delays.

## 3. GPU-Composited Property Audit

| Keyframe or Class | Animated Properties | Layout Thrash | Infinite Loop | Status |
| :--- | :--- | :--- | :--- | :--- |
| `skti-nfc-halo` | `opacity`, `transform: scale()` | No | No (`1 forwards`) | PASS |
| `skti-card-settle` | `opacity`, `transform: translate3d()` | No | No (`both`, 1 run) | PASS |
| `skti-item-enter` | `opacity`, `transform: translate3d()` | No | No (`both`, 1 run) | PASS |
| `skti-header-sheen` | `opacity`, `transform: translate3d() skewX()` | No | No (`1 forwards`) | PASS |
| `skti-backdrop-in` | `opacity` | No | No (`both`, 1 run) | PASS |
| `skti-modal-in` | `opacity`, `transform: translate3d() scale()` | No | No (`both`, 1 run) | PASS |
| `skti-toast-in` | `opacity`, `transform: translate3d()` | No | No (`both`, 1 run) | PASS |
| `.skti-press` | `transform`, `background-color`, `border-color`, `color` | No (paint only on colors) | No | PASS |
| `.skti-press-lift` | `transform: translate3d()` | No | No | PASS |

Verification summary:
- Zero animations on `width`, `height`, `top`, `right`, `bottom`, `left`, `margin`, `padding`, `border-width`, or `font-size`.
- Zero animations on `filter: blur(...)` or `box-shadow`.
- Uses `translate3d(...)` for compositor promotion without permanent `will-change` declarations.
- Uses `pointer-events: none` on `.skti-nfc-halo::after` and `.skti-header-sheen::after` so decorative layers never block taps.

## 4. Choreography Specification and Timing Curves

### Curve Inventory

| Role | Timing Function | Reason |
| :--- | :--- | :--- |
| Primary physical settle | `cubic-bezier(0.22, 1, 0.36, 1)` | Fast launch with smooth exponential deceleration. Zero bounce or overshoot. |
| Subtle fades and light sweep | `ease-out` | Natural decay for backdrop opacity, header sheen, and toast slide. |
| Hover/active color shifts | `ease` | Crisp tonal response without distracting motion. |

### Motion Moments

| Moment | Utility Class | Keyframe Values | Duration and Delay | Max Run Time | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| NFC tap pulse halo | `.skti-nfc-halo` | `scale(0.92 -> 1.18)`, `opacity(0.45 -> 0)`, `2px solid var(--color-teal-primary)` | `460ms`, `0ms` delay, `1` pass | `460ms` | PASS |
| Card mount settle | `.skti-card-enter` | `translate3d(0, 10px, 0) -> 0`, `opacity(0 -> 1)` | `420ms`, `0ms` delay | `420ms` | PASS |
| Public sub-link stagger | `.skti-link-stagger` | `translate3d(0, 8px, 0) -> 0`, `opacity(0 -> 1)` | `280ms`, `min(--stagger-index * 45ms, 270ms)` | `550ms` | PASS |
| Admin directory stagger | `.skti-dir-stagger` | `translate3d(0, 8px, 0) -> 0`, `opacity(0 -> 1)` | `240ms`, `min(--stagger-index * 30ms, 240ms)` | `480ms` | WARN (gate on mount) |
| Header ambient sheen | `.skti-header-sheen` | `translate3d(-120% -> 220%, 0, 0) skewX(-18deg)`, peak `opacity: 0.14` at 25% | `900ms`, `180ms` delay, `1` pass | `1080ms` | PASS |
| Tactile press feedback | `.skti-press` | `:active:not(:disabled)` `scale(0.98)` | `140ms` | `140ms` | WARN (sync DESIGN.md) |
| Desktop pointer lift | `.skti-press-lift` | `:hover:not(:disabled)` `translate3d(0, -1px, 0)` | `140ms`, gated to `(hover: hover) and (pointer: fine)` | `140ms` | PASS |
| Modal backdrop | `.skti-modal-backdrop` | `opacity(0 -> 1)` | `180ms`, `0ms` delay | `180ms` | PASS |
| Modal panel | `.skti-modal-panel` | `translate3d(0, 8px, 0) scale(0.96) -> 0 scale(1)`, `opacity(0 -> 1)` | `220ms`, `0ms` delay | `220ms` | PASS |
| Toast / status banner | `.skti-toast-enter` | `translate3d(0, 12px, 0) -> 0`, `opacity(0 -> 1)` | `200ms`, `0ms` delay | `200ms` | PASS |

### Design Token Notes

- `.skti-nfc-halo::after` references `var(--color-teal-primary)` (`#1A6B78`), verified present in `src/styles/tokens.css`.
- `.skti-header-sheen` sets `position: relative` and `overflow: hidden` so the skewed sweep stays clipped inside the teal header band.
- `.skti-press-lift` is wrapped in `@media (hover: hover) and (pointer: fine)` so touch viewports never trigger sticky hover states.

## 5. Reduced Motion Verification (`prefers-reduced-motion: reduce`)

| Rule Block | Fallback Behavior | Coverage Check | Status |
| :--- | :--- | :--- | :--- |
| `tokens.css` `html` | `scroll-behavior: auto` | Stops smooth-scroll drift | PASS |
| `.skti-nfc-halo::after` | `display: none` and `animation: none` | Halo removed completely | PASS |
| `.skti-header-sheen::after` | `display: none` and `animation: none` | Sheen sweep removed completely | PASS |
| `.skti-card-enter` | `animation: none !important`, `opacity: 1 !important`, `transform: none !important` | Immediate visible render | PASS |
| `.skti-link-stagger` | `animation: none !important`, `opacity: 1 !important`, `transform: none !important` | Zero stagger delay, visible immediately | PASS |
| `.skti-dir-stagger` | `animation: none !important`, `opacity: 1 !important`, `transform: none !important` | Zero stagger delay, visible immediately | PASS |
| `.skti-modal-backdrop` | `animation: none !important`, `opacity: 1 !important`, `transform: none !important` | Instant open | PASS |
| `.skti-modal-panel` | `animation: none !important`, `opacity: 1 !important`, `transform: none !important` | Instant open | PASS |
| `.skti-toast-enter` | `animation: none !important`, `opacity: 1 !important`, `transform: none !important` | Instant appear | PASS |
| `.skti-press`, `.skti-press-lift` | Color-only `120ms ease`, `transform: none !important` on `:active` and `:hover` | No scale or lift, color feedback kept | PASS |

Every keyframe and transition class in `src/styles/motion.css` is covered by the reduced-motion media query. No orphaned class can bypass the override.

## 6. Gate Checks Against `taste-review.md`

- No sluggish bounce animations or elastic overshoots: PASS (`motion.css` uses `cubic-bezier(0.22, 1, 0.36, 1)` everywhere).
- No infinite looping glows, floating cards, or repeating NFC radar pulses: PASS (single pass only).
- No blocking entrance delays on NFC tap: PASS (card title and status settle in `420ms`).
- No stagger on live search or filter updates: WARN (CSS is compliant, verify React applies `.skti-dir-stagger` only on initial load).
- No layout-thrashing animations: PASS (`transform` and `opacity` only).
- Complete reduced-motion fallback: PASS (100 percent class coverage).

## 7. Recommendations for Next Phase

1. Align `DESIGN.md` Section 7 with `motion.css` (`140ms cubic-bezier(0.22, 1, 0.36, 1)` for press feedback and `460ms` for NFC halo) so documentation has one source of truth.
2. During QA (Agents 7, 10, 12), confirm in the DOM that typing in the Admin Directory search box does not remount rows with `.skti-dir-stagger`.
3. Optional polish: add matching `160ms` exit animations for modals and toasts if unmount transition state is introduced later. Keep them optional because instant close on clinical actions feels fast and reliable.
