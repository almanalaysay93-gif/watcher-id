# Bug Hunt Report: watcher-id

Audit date: 2026-12-28
Auditor: Agent 8 (Bug Hunter)
Scope: `src/App.tsx`, `src/main.tsx`, `src/hooks/*`, `src/services/*`, `src/components/*`, `src/pages/*`, `src/lib/*`, `google-apps-script/Code.gs`, `tests/watcher.test.ts`
Final verification checks: `npm run typecheck` (passed), `npm test` (9 of 9 tests passed), `npm run build` (passed, bundle 132.52 kB gzip)

## Final Verdict (Round 3 Verification)

**PASS**

Final open finding counts after Repair Round 2:
- BLOCK: 0 (down from 3)
- MAJOR: 0 (down from 11)
- MINOR: 11 (`F4`, `F11`, `F14`, `F15` to `F22`)
- Resolved: 11 (`F1`, `F2`, `F3`, `F5`, `F6`, `F7`, `F8`, `F9`, `F10`, `F12`, `F13`)

Zero `BLOCK` findings and zero `MAJOR` findings remain open.
The codebase passes the Bug Hunter gate.

---

## Verification Status Matrix (`F1` to `F14`)

| ID | Round 1 | Final Status | Final Severity | Verification Evidence |
| :--- | :--- | :--- | :--- | :--- |
| F1 | BLOCK | RESOLVED | NONE | `onAuthExpiredRef` in `src/hooks/useCards.ts:138-156` and `useCallback` in `src/App.tsx:22-34` stabilize all fetch callbacks |
| F2 | BLOCK | RESOLVED | NONE | `formatDateOnly_` and `formatIsoTimestamp_` applied in `Code.gs:437, 456-457, 639-640, 784, 1098-1122`, `ensureSheet_` sets `@` text format (`Code.gs:960-976`), and `CardForm.tsx:255-260` renders `fieldErrors.valid_from` |
| F3 | BLOCK | RESOLVED | NONE | `lent` removed from `ALLOWED_STATUSES`, mapped to `assigned` in `Code.gs:673, 1127`, and `StatusBadge.tsx:38-45` has fallback + unit test |
| F4 | MAJOR | PARTIALLY FIXED | MINOR | Auto-slug and hyphen typing work on initial mount, only edit-to-new transition keeps `slugTouched` true (`CardForm.tsx:27`) |
| F5 | MAJOR | RESOLVED | NONE | `AbortSignal` forwarded across `WatcherApiWithSignal`, `gasAdapter.ts`, `localDemoAdapter.ts`, and `useCards.ts` checks `signal.aborted` before `checkAuthFailure` |
| F6 | MAJOR | RESOLVED | NONE | `App.tsx:22-34, 58-100` preserves `?next=` on unauthenticated and expired redirects and navigates to `getLoginDestination()` on sign-in |
| F7 | MAJOR | RESOLVED | NONE | `useHashRoute.ts:17` strips trailing slashes, `#/admin/cards/new/` routes to new card, and `App.tsx:111-135` renders dedicated Page Not Found for `unknown` routes |
| F8 | MAJOR | RESOLVED | NONE | `Code.gs:467-481` computes and returns `enabled_link_count` alongside `link_count` |
| F9 | MAJOR | RESOLVED | NONE | `getRequiredSheet_` null checks added across `handleCreateCard_`, `handleUpdateCard_`, `handleReassignCard_`, `handleDeleteCard_`, `handleSaveLinks_`, `replaceLinksForCard_`, and `appendAuditLog_`, and `findRowById_` (`Code.gs:1018-1046`) resolves Row 1 headers dynamically |
| F10 | MAJOR | RESOLVED | NONE | `handleReassignCard_` (`Code.gs:679-687`) and `replaceLinksForCard_` (`Code.gs:1058-1071`) re-apply `sanitizeCell` to rewritten cells |
| F11 | MAJOR | PARTIALLY FIXED | MINOR | `AdminCardEditorPage.tsx:212-222` notifies admin with error toast when `saveLinks` fails, while navigation still clears unsaved `links` state |
| F12 | MAJOR | RESOLVED | NONE | `PublicCardPage.tsx:12-13, 81-106` shows `WifiOff` and `Connection Unavailable` for offline and `NETWORK_ERROR` states |
| F13 | MAJOR | RESOLVED | NONE | `useCards.ts:262-277`, `localDemoAdapter.ts:442-456`, and `Code.gs:708-710` update `link_count` and `enabled_link_count` on `reassignCard` |
| F14 | MAJOR | PARTIALLY FIXED | MINOR | `src/lib/qr.ts:24-48, 108` sets 1024px SVG dimensions and mirrors `xlink:href`, while `loadEmblemDataUri` still lacks image MIME check and in-flight export guard |

---

## Round 2 Fixes Verified in Final Pass

### F2 [RESOLVED]
Verified `google-apps-script/Code.gs`:
1. `handleGetPublicCard_` uses `formatIsoTimestamp_(card.updated_at)` at line 437 and `formatDateOnly_` for `valid_from` and `valid_until` at lines 456-457.
2. `handleUpdateCard_` uses `formatDateOnly_(existing.valid_from)` and `formatDateOnly_(existing.valid_until)` at lines 639-640 when fields are omitted from partial updates.
3. `handleListAuditLog_` uses `formatIsoTimestamp_(r.timestamp)` at line 784.
4. `ensureSheet_` sets `.setNumberFormat('@')` on `valid_from`, `valid_until`, `updated_at`, and `timestamp` columns at lines 960-976.

### F9 [RESOLVED]
Verified `google-apps-script/Code.gs`:
1. `handleCreateCard_` (lines 555-558), `handleUpdateCard_` (lines 575-578), `handleReassignCard_` (lines 674-677), `handleDeleteCard_` (lines 722-729), and `handleSaveLinks_` (lines 748-755) guard missing tabs with `getRequiredSheet_` and return structured `SHEET_MISSING` error envelopes.
2. `appendAuditLog_` (lines 1084-1087) guards `getRequiredSheet_(SHEET_AUDIT)` and returns cleanly without crashing login or card mutations.
3. `findRowById_` (lines 1018-1046) guards `if (!sheet) return null` and resolves `id` and row keys dynamically from Row 1 headers.
Note for future hardening: writes assume canonical `CARD_HEADERS` and `LINK_HEADERS` column order from `setupSheets()`, and `'SHEET_MISSING'` can be added to `ApiErrorCode` in `src/types/watcher.ts`.

### F13 [RESOLVED]
Verified `src/hooks/useCards.ts` and `src/services/localDemoAdapter.ts`:
1. `src/hooks/useCards.ts:262-277` calculates `nextLinkCount` and `nextEnabledCount` from `res.data.links` and merges both into `cards` state after `reassignCard`.
2. `src/services/localDemoAdapter.ts:442-456` returns `reassignedWithCounts` containing `link_count` and `enabled_link_count` matching `remainingLinks`.

---

## Remaining Non-Blocking MINOR Findings (11)

### F4 [MINOR]: `CardForm` `slugTouched` state persists on edit-to-new navigation
Location: `src/components/CardForm.tsx:27`, `src/App.tsx:148-184`
Fix: Add `useEffect(() => { setSlugTouched(!isNew) }, [isNew])` in `CardForm.tsx` or pass `key={cardId ?? 'new'}` to `AdminCardEditorPage`.

### F11 [MINOR]: Card creation clears draft `links` state on `saveLinks` error redirect
Location: `src/pages/AdminCardEditorPage.tsx:212-222`
Fix: Preserve unsaved draft links across navigation to the newly created card ID so the admin can retry without re-typing links.

### F14 [MINOR]: `loadEmblemDataUri` lacks image MIME check and in-flight export guard
Location: `src/lib/qr.ts:78-100`, `src/components/QrCodeModal.tsx:33-41`
Fix: Check `blob.type.startsWith('image/')`, key the cache by `relativePath`, and wait for emblem load before export when `includeSeal` is enabled.

### F15 [MINOR]: `parseHashRoute` throws uncaught `URIError` on malformed percent-encoding
Location: `src/hooks/useHashRoute.ts:29, 49, 57`
Fix: Wrap `decodeURIComponent` in a `safeDecode` helper with `try/catch`.

### F16 [MINOR]: `Code.gs` `doPost` mishandles non-object JSON bodies and JSON `null` update fields
Location: `google-apps-script/Code.gs:200-210, 630-638`
Fix: Reject non-object or array `body` with `INVALID_REQUEST` and guard optional update fields against `null`.

### F17 [MINOR]: `LinksEditor` hides inline errors for cleared links and client `isAllowedUrl` accepts bare `tel:` or `mailto:`
Location: `src/components/LinksEditor.tsx:100, 114-141`, `src/lib/validation.ts:40-50`
Fix: Highlight empty `label` and `url` on existing link rows and require non-empty targets for `tel:` and `mailto:` in `validation.ts`.

### F18 [MINOR]: Duplicate `slug` or `card_code` errors skip inline highlights and partial edit save leaves stale `savedCard`
Location: `src/pages/AdminCardEditorPage.tsx:206-240`
Fix: Map `DUPLICATE_SLUG` and `DUPLICATE_CARD_CODE` to `fieldErrors` and call `setSavedCard(updated.data)` before `onSaveLinks`.

### F19 [MINOR]: Stale `localStorage` public card cache is not cleared on `NOT_FOUND`, delete, or reassign
Location: `src/hooks/useCards.ts:90-100, 248-286`
Fix: Remove `publicCacheKey(slug)` on `NOT_FOUND`, `deleteCard`, and `reassignCard`.

### F20 [MINOR]: `AdminBadgePage` stays stuck on prior error after navigating to a valid card ID
Location: `src/pages/AdminBadgePage.tsx:24-40`
Fix: Call `setError(null)` and `setCard(null)` at the start of the `useEffect` on `[cardId, onFetchCard]`.

### F21 [MINOR]: `AdminDirectoryPage` lacks Retry button on error state and offline disable guards on row mutations
Location: `src/pages/AdminDirectoryPage.tsx:155-160, 250-275`
Fix: Add a `Retry` button inside the error alert and pass `isOnline` to disable `Clear / Reassign` and `Delete` when offline.

### F22 [MINOR]: `QrCodeModal` clips on short viewports and card titles lack `break-words`
Location: `src/components/QrCodeModal.tsx:120`, `src/components/PublicCardSurface.tsx:138`
Fix: Add `max-h-[90vh] overflow-y-auto` to modal panels and add `break-words` to card titles.
