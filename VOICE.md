# Voice and Microcopy Guide: SKTI Watcher ID

Project: `watcher-id` (SKTI Watcher ID)
Organization: Southern Philippines Medical Center - Kidney and Transplant Institute (SPMC SKTI)
Version: `1.0`
Date: `2026-12-28`
Language: English

## 1. Voice Principles

Write for tired watchers, families, and busy hospital staff. Every line must feel clear, calm, and dignified.

- **Plain and direct.** Use short sentences and everyday words. One idea per line.
- **Calm under stress.** State facts and next steps without alarmist wording.
- **Dignified and clinical.** Respect patient and watcher privacy. Sound like a trusted hospital station, not a consumer app.
- **Consistent labels.** Use one exact term for each object and action across every screen.
- **Punctuation discipline.** Do not use em dashes, en dashes, semicolons, or emoji in UI copy.

## 2. Standard Terminology

| Use This | Do Not Use | Reason |
| :--- | :--- | :--- |
| `SKTI Watcher ID` | `Watcher App`, `Pass Hub`, `Smart ID` | Official product name |
| `pass` or `card` | `token`, `badge profile`, `smart tag` | Plain physical equivalent |
| `watcher` | `visitor`, `guest`, `caretaker`, `user` | Standard hospital term at SPMC SKTI |
| `card code` (`SKTI-W-001`) | `serial`, `PIN`, `SKU` | Matches hardware label |
| `NFC URL` (`#/c/:slug`) | `magic link`, `smart link`, `handle` | Technical accuracy for staff |
| `sub-link` | `quick action`, `shortcut`, `tile` | Consistent with spec and editor |
| `Available`, `Assigned`, `Inactive`, `Lost` | `Free`, `In Use`, `Paused`, `Stolen` | Matches exact status enum |
| `Clear / Reassign Card` | `Wipe`, `Reset`, `Nuke`, `Recycle` | Clear, safe workflow naming |
| `Local Demo Mode` | `Sandbox`, `Test Bench`, `Offline Mode` | Avoids confusion with real offline cache |

## 3. Exact Button and Action Labels

### Public View (`#/c/:slug`)
- Retry connection: `Retry`
- Offline retry: `Retry Connection`
- External link aria-label pattern: `Open <label>`

### Admin Login (`#/admin/login`)
- Production submit: `Sign In`
- Signing in state: `Signing In...`
- Local Demo Mode button: `Enter Local Demo Admin`
- Return notice banner: `Local Demo Mode: Data is stored only in this browser.`

### Admin Directory (`#/admin`)
- Primary CTA: `New Card`
- Status filter chips: `All`, `Available`, `Assigned`, `Inactive`, `Lost`
- Search placeholder: `Search code, title, watcher, room, or slug`
- Row actions: `Copy NFC URL`, `Copied`, `QR Code`, `Preview`, `Edit`
- Empty filter action: `Reset Filters`
- Empty directory action: `Create First Card`
- Demo bar action: `Reset Demo Data`
- Sign out action: `Sign Out`

### Card Editor (`#/admin/cards/new`, `#/admin/cards/:id`)
- Primary save: `Save Changes`
- New card save: `Create Card`
- Saving state: `Saving...`
- Back navigation: `Back to Directory`
- Discard unsaved edits: `Discard Changes`
- Reassign trigger: `Clear / Reassign Card`
- Delete card trigger: `Delete Card`
- Section headings: `Hardware Identity`, `Watcher Assignment`, `Privacy Visibility`, `Sub-Links`, `Internal Notes`, `Public Preview`

### Sub-Link Controls
- Add link: `Add Sub-Link`
- Edit link: `Edit Link`
- Save link: `Save Link`
- Remove link: `Delete Link`
- Reorder controls (aria-label): `Move Up`, `Move Down`
- Visibility toggle label: `Enabled`

### QR Modal and Print Controls
- Modal title: `QR Code and Badge`
- Color selector labels: `Deep Navy`, `Deep Teal`
- Emblem toggle label: `Show SPMC SKTI seal`
- Export actions: `Download SVG`, `Download PNG`, `Print Badge`
- Close modal: `Close`
- Scan reminder helper: `Scan this code with a phone camera after printing to confirm readability.`

### Audit Log (`#/admin/audit`)
- Page title: `Audit Log`
- Filter chips: `All Actions`, `Create`, `Update`, `Reassign`, `Lost`, `Links`, `Delete`, `Sign In`
- Refresh control: `Refresh`

## 4. Empty States

| Screen or Context | Headline | Body Copy | Action |
| :--- | :--- | :--- | :--- |
| Directory with zero cards | `No cards yet` | `Create your first reusable NFC watcher card to assign passes and generate QR codes.` | `Create First Card` |
| Directory with zero filter matches | `No cards match your current filter` | `Try a different search term or clear the selected status filter.` | `Reset Filters` |
| Public card with zero enabled sub-links | `No public links available` | `No public links are attached to this pass.` | None |
| Editor with zero sub-links | `No sub-links added` | `Add hospital guides, contact numbers, or forms that watchers need after scanning.` | `Add Sub-Link` |
| Audit log empty | `No audit entries yet` | `Card changes and admin sign-in events will appear here.` | None |

## 5. Error, Offline, and Retry Messages

| Condition | Message Copy | Action |
| :--- | :--- | :--- |
| Network or backend error | `Unable to reach SKTI card database. Check your connection and try again.` | `Retry` |
| Offline with cached public card | `Offline cached view. Showing saved details from <timestamp>.` | `Retry` |
| Offline without cached public card | `No internet connection. This pass has not been saved on this device yet.` | `Retry Connection` |
| Session expired (`AUTH_EXPIRED`) | `Your admin session expired. Please sign in again.` | Redirect to login |
| Invalid login credentials | `Incorrect username or password. Please check your details and try again.` | None |
| Failed login cooldown | `Too many failed attempts. Please wait 5 minutes before trying again.` | None |
| Lock contention (`LOCK_BUSY`) | `Another update is in progress. Your changes are safe in this form. Please try again.` | `Retry` |
| Duplicate slug (`DUPLICATE_SLUG`) | `This NFC slug is already assigned to another card. Choose a unique slug.` | None |
| Duplicate card code (`DUPLICATE_CARD_CODE`) | `This card code already exists. Enter a unique code.` | None |
| Invalid slug format | `Use 3 to 48 lowercase letters, numbers, or hyphens. Start with a letter or number.` | None |
| Disallowed URL scheme (`INVALID_URL_SCHEME`) | `Enter a valid URL starting with https:, http:, tel:, or mailto:.` | None |
| Unknown public slug | `Card Not Found. This tag is not registered with SPMC SKTI. Return it to the nearest SKTI station.` | None |
| Unsaved changes bar | `You have unsaved changes.` | `Discard Changes`, `Save Changes` |
| Copy NFC URL failure | `Unable to copy automatically. Select the URL text and copy it manually.` | None |

## 6. Privacy Toggle Helper Text

Display this guidance directly beneath each toggle in the `Privacy Visibility` section.

- **Section intro:** `Off by default for patient safety. Only enabled fields appear on the public NFC and QR page.`
- **`show_watcher_name` (`Show watcher name`):** `Displays the assigned watcher's name on the public pass.`
- **`show_ward_unit` (`Show ward or unit`):** `Displays the assigned ward or unit on the public pass.`
- **`show_patient_label` (`Show patient label`):** `Keep off unless staff approve showing a patient reference on public scans.`
- **`show_patient_room` (`Show room or bed`):** `Keep off unless staff approve showing the patient room or bed number.`
- **`show_contact` (`Show contact number`):** `Keep off unless the watcher agrees to display a phone number on public scans.`
- **`show_validity` (`Show validity dates`):** `Displays the pass start and end dates on the public page.`
- **Internal `notes` field helper:** `Private staff note. Never shown on the public NFC or QR page.`

## 7. `Clear / Reassign Card` Warning Copy

Use Renal Crimson (`#9E1418`) accent only for the warning header and confirm button.

- **Modal title:** `Clear / Reassign Card`
- **Warning body:** `This clears watcher name, patient label, room or bed, contact number, validity dates, and internal notes. Status changes to Available.`
- **Hardware reassurance:** `Card ID, NFC slug (<slug>), and card code (<card_code>) stay unchanged. The physical NFC card and printed QR code continue to work.`
- **Checkbox label (checked by default):** `Keep reusable hospital sub-links on this card`
- **Checkbox helper:** `Uncheck only if you want to remove all sub-links from this pass.`
- **Cancel button:** `Cancel`
- **Confirm button:** `Clear and Set Available`
- **Success toast:** `Card <card_code> cleared and ready for reassignment.`

## 8. `Lost` and `Inactive` Public Notices

When status is `lost` or `inactive`, hide all personal fields and all sub-links. Show only the SPMC SKTI seal, `card_code`, status pill, and the notice below.

### Lost Card Notice (`#9E1418` accent)
- **Headline:** `Pass Reported Lost`
- **Body:** `This watcher pass has been reported lost. Please return it to the SKTI station.`
- **Secondary line:** `No personal details or links are shown for this card.`

### Inactive Card Notice (muted slate accent)
- **Headline:** `Pass Currently Inactive`
- **Body:** `This watcher pass is currently inactive. Contact the SKTI station if you need assistance.`
- **Secondary line:** `No personal details or links are shown for this card.`

## 9. Printable Badge Wording

Keep printed text short and legible on CR80 (`85.6mm x 54mm`) and half-page layouts.

- **Top organization line:** `SPMC SKTI`
- **Sub-line:** `Southern Philippines Medical Center - Kidney and Transplant Institute`
- **Badge title:** `WATCHER ID PASS`
- **Card identifier label:** `Card Code`
- **Card code value:** `<card_code>` (monospace)
- **Scan instruction:** `Tap NFC or scan QR code to verify pass`
- **Permanent URL line:** `<origin><pathname>#/c/<slug>` (monospace)
- **Return line:** `If found, please return to the SKTI station.`

## 10. Banned Buzzwords and Restricted Copy

Do not use these words or patterns anywhere in the interface, notices, or print assets.

- **Marketing hype:** `seamless`, `streamline`, `empower`, `unlock`, `supercharge`, `revolutionize`, `effortless`, `next-gen`, `game-changer`, `synergy`, `elevate`
- **Startup or SaaS jargon:** `onboard`, `dashboard magic`, `delight`, `awesome`, `woohoo`, `oops`, `magic link`, `smart ecosystem`, `hub`, `workspace`
- **AI references:** `AI-powered`, `copilot`, `assistant`, `smart suggestion`, `auto-generated`
- **False urgency or blame:** `Hurry`, `Act now`, `Fatal error`, `You broke`, `Bad input`
- **Restricted punctuation and icons:** em dashes, en dashes, semicolons, exclamation marks in clinical notices, and emoji anywhere in UI copy
