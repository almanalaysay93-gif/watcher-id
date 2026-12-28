# Security Audit Report: `watcher-id`

Audit Date: `2026-12-28`
Audit Round: `Round 2 (Post-Repair Independent Re-Verification)`
Auditor: Agent 16 (Security Gate)
Target Repository: `D:\al ai\projects\watcher-id`
Scope: `plan.md` Section 9 (20 Security Controls), `constitution.md` (`C1`, `C2`, `C3`, `C4`, `C8`), and runtime transport/caching controls
Final Verdict: **PASS** (20 of 20 checks PASS, 0 FAIL, 0 BLOCKED)

---

## Executive Summary

Round 1 identified 2 blocking High findings (`F1` on Check 13 and `F2` on Check 20) and 3 Low defense-in-depth recommendations (`H1` to `H3`).

Independent Round 2 re-verification confirms that both blocking findings (`F1`, `F2`) and all 3 hardening items (`H1` to `H3`) are resolved in actual source files, tests, dependencies, and the rebuilt `dist/` bundle:

1. **F1 Resolved (Check 13 PASS):** `google-apps-script/Code.gs` now applies `sanitizeCell(...)` across `handleReassignCard_` (`Code.gs:679-702`), validates and sanitizes `item.id` via `SAFE_ID_REGEX` in `handleSaveLinks_` (`Code.gs:39`, `Code.gs:779-784`), and re-applies `sanitizeCell(stripQuotePrefix_(...))` to every rewritten string cell in `replaceLinksForCard_` (`Code.gs:1003-1027`). `tests/watcher.test.ts:40-48` now asserts all 6 formula triggers (`=`, `+`, `-`, `@`, `\t`, `\r`).
2. **F2 Resolved (Check 20 PASS):** `package.json:19` pins `"zod": "^4.6.7"` (`node_modules/zod` version `4.6.7`). `npm audit --omit=dev --json` exited `0` with `0` vulnerabilities across all 7 production runtime packages. `npx tsc --noEmit` exited `0`, `npx vitest run` passed (`9/9`), and `dist/assets/index-D1RXkw_0.js` was rebuilt cleanly with `0` `sktidvo` matches, `0` source maps, and `0` XSS sinks.
3. **H1 to H3 Resolved:** `Code.gs:837-858` rejects control characters, enforces 512-char limit, and validates `tel:` and `mailto:` formats. `PublicCardSurface.tsx:221` uses case-insensitive `/^https?:\/\//i`. `logger.ts:13-14` adds `'patient_room'` and `'watcher_name'` to `REDACTED_KEYS`.

---

## 20-Check Security Audit Table (`plan.md` Section 9)

| # | Security Control | Status | Severity | Evidence (`file:line`) |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Zero plaintext admin password (`sktidvo`) in `src/`, `dist/`, or `Code.gs` (`C1`) | PASS | Critical | Pattern scan returned `0` matches across `src/`, `dist/`, `google-apps-script/`, `public/`, and `index.html`. `src/pages/AdminLoginPage.tsx:22` initializes empty password state. `src/services/localDemoAdapter.ts:171-197` checks only username `skti` and non-empty demo text with zero embedded credentials. |
| 2 | Zero password hashes, salts, or signing secrets in `src/` or `dist/` | PASS | Critical | Pattern scan returned `0` 64-hex digests and `0` credential hash/salt literals in `src/` and `dist/`. `vite.config.ts:10` sets `sourcemap: false` and `dist/` contains `0` `.map` files. |
| 3 | Salted iterated SHA-256 hash verification in `Code.gs` using `PropertiesService` | PASS | Critical | `google-apps-script/Code.gs:24-28`, `Code.gs:130-159`, `Code.gs:289-301`, `Code.gs:872-880`. `setAdminPassword(password)` creates a random 64-hex salt and computes 1,000-iteration SHA-256 via `Utilities.computeDigest` into `PropertiesService.getScriptProperties()`. |
| 4 | Constant-time digest comparison in `Code.gs` | PASS | High | `google-apps-script/Code.gs:302-303`, `Code.gs:897-908`. `constantTimeEquals_(a, b)` XORs lengths and iterates across `Math.max(strA.length, strB.length)` accumulating bitwise differences before returning `diff === 0`. |
| 5 | Weak initial password warning present in `Code.gs` and setup guide | PASS | Medium | `google-apps-script/Code.gs:10-12`, `Code.gs:135-140` log an explicit `SECURITY WARNING` whenever password length is `< 12` (which catches 7-char `sktidvo` without embedding plaintext `sktidvo`). `google-apps-script/README.md:28` warns against short or weak passwords and documents rotation via `setAdminPassword(...)`. |
| 6 | Opaque expiring session tokens in `CacheService` (6h rolling / 8h max) validated on every admin action | PASS | Critical | `google-apps-script/Code.gs:30-31`, `Code.gs:227-263`, `Code.gs:320-374`. `generateHexToken_()` creates a 64-hex SHA-256 token stored in `CacheService` for `21600s` (6h) rolling with an absolute `28800000ms` (8h) ceiling. Every admin action in `doPost` executes only after `validateSession_(token)` passes. `doGet` (`Code.gs:165-184`) exposes only `ping` and `getPublicCard`. |
| 7 | Failed-login rate limiting / 5-attempt lockout in `Code.gs` | PASS | High | `google-apps-script/Code.gs:32-33`, `Code.gs:273-316`. `LOGIN_MAX_FAILURES = 5` and `LOGIN_LOCKOUT_SEC = 900` (15 minutes, exceeding the 5-minute plan floor). Five failures set `auth_lock_until` and return `AUTH_LOCKED`. |
| 8 | Public `getPublicCard` strips internal `notes` unconditionally on server and demo adapter | PASS | Critical | `google-apps-script/Code.gs:418-444` constructs `publicCard` from an explicit allowlist omitting `notes`. `src/services/localDemoAdapter.ts:74-97` omits `notes`. Verified by `tests/watcher.test.ts:127-149` (`9/9` tests pass). |
| 9 | Public `getPublicCard` enforces all six `show_*` visibility flags on server and demo adapter | PASS | High | `google-apps-script/Code.gs:427-444` checks all 6 `show_*` flags individually via `toBool_`. `src/services/localDemoAdapter.ts:83-94` enforces all 6 flags. Privacy-sensitive defaults (`show_patient_label`, `show_patient_room`, `show_contact`) default to `false` in `Code.gs:558-563` and `src/pages/AdminCardEditorPage.tsx:52-57`. |
| 10 | Public `getPublicCard` withholds personal fields and sub-links when status is `lost` or `inactive` | PASS | High | `google-apps-script/Code.gs:394-444` sets `isWithheld = status === 'lost' || status === 'inactive'`, returns `links: []`, replaces `title` with `'SPMC SKTI Watcher Pass'`, and skips all personal fields. `src/services/localDemoAdapter.ts:57-97` and `src/components/PublicCardSurface.tsx:54-89` enforce identical withholding. |
| 11 | Strict URL scheme allowlist (`https:`, `http:`, `tel:`, `mailto:`) enforced on client and `Code.gs` | PASS | High | `src/lib/validation.ts:3`, `src/lib/validation.ts:38-49`, `src/lib/validation.ts:127-136`, `src/components/PublicCardSurface.tsx:86`, `src/services/localDemoAdapter.ts:62`, `src/services/localDemoAdapter.ts:458`, `google-apps-script/Code.gs:37`, `Code.gs:407`, `Code.gs:772`, `Code.gs:837-858`. Server now also rejects control chars, enforces 512-char cap, and validates `tel:` and `mailto:` syntax. |
| 12 | `javascript:`, `data:`, `vbscript:`, and `file:` URLs rejected with automated test proof | PASS | High | `tests/watcher.test.ts:17-28` and `tests/watcher.test.ts:99-107` assert rejection of `javascript:`, `data:`, `vbscript:`, `file:`, and empty URLs via `isAllowedUrl` and `linkFormSchema`. `npx vitest run` exited `0` (`9/9` passing). |
| 13 | Google Sheets formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r` prefixed with `'`) enforced in `Code.gs` and tested | PASS | High | Round 2 verified `sanitizeCell` on all write paths: `handleCreateCard_` (`Code.gs:547-557`), `handleUpdateCard_` (`Code.gs:614-624`), `handleReassignCard_` (`Code.gs:682-689`), `handleSaveLinks_` (`Code.gs:39`, `Code.gs:779-786`), `replaceLinksForCard_` rewritten `kept` rows (`Code.gs:1003-1027`), and `appendAuditLog_` (`Code.gs:1035-1044`). `tests/watcher.test.ts:40-48` asserts all 6 triggers (`=`, `+`, `-`, `@`, `\t`, `\r`). |
| 14 | `LockService.getScriptLock().tryLock(10000)` returning `LOCK_BUSY` on `false`, with `finally` calling `releaseLock()` only after acquisition on every write action | PASS | High | `google-apps-script/Code.gs:29`, `Code.gs:245-263`, `Code.gs:860-870`. `withScriptLock_` returns `LOCK_BUSY` immediately when `tryLock(10000)` returns `false`, and enters `try / finally { lock.releaseLock() }` only after lock acquisition. Wraps all 5 write actions (`createCard`, `updateCard`, `reassignCard`, `deleteCard`, `saveLinks`). |
| 15 | Rows addressed strictly by immutable `id` or `slug`, never client-supplied row indices | PASS | High | `google-apps-script/Code.gs:386-388`, `Code.gs:467`, `Code.gs:578`, `Code.gs:669`, `Code.gs:732`, `Code.gs:756`, `Code.gs:989-1001`. Every read and mutation resolves rows via `slug` or `findRowById_`, and `id` plus `slug` remain immutable on update and reassign. |
| 16 | External links include `rel="noopener noreferrer"` | PASS | Medium | `src/components/PublicCardSurface.tsx:221-229` (case-insensitive `/^https?:\/\//i`) and `src/pages/AdminDirectoryPage.tsx:241-244` attach `rel="noopener noreferrer"` to every `target="_blank"` link. `src/lib/qr.ts:43` attaches `rel = 'noopener'` on download anchors. |
| 17 | Zero `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function` sinks in `src/` | PASS | Critical | Static scan across all files in `src/` found `0` matches for `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `eval(`, `new Function`, or `insertAdjacentHTML`. |
| 18 | Client logger redacts tokens, passwords, and sensitive patient fields | PASS | Medium | `src/lib/logger.ts:3-37` recursively redacts keys containing `token`, `password`, `passphrase`, `secret`, `hash`, `salt`, `authorization`, `contact_number`, `patient_label`, `patient_room`, `watcher_name`, and `notes`, and suppresses `debug`/`info` logs in production (`logger.ts:43-46`). |
| 19 | `index.html` emits `noindex, nofollow` and `robots.txt` sets `Disallow: /` (`C8`) | PASS | Medium | `index.html:6` and `dist/index.html:6` emit `<meta name="robots" content="noindex, nofollow" />`. `public/robots.txt:1-2` and `dist/robots.txt:1-2` set `User-agent: *` and `Disallow: /`. |
| 20 | Dependency audit confirms zero high/critical vulnerabilities in production runtime dependencies | PASS | High | Round 2 verified `package.json:19` pins `"zod": "^4.6.7"` and installed `node_modules/zod` is `4.6.7`. `npm audit --omit=dev --json` exited `0` with `0` info, `0` low, `0` moderate, `0` high, and `0` critical vulnerabilities across `7` production packages. |

---

## Additional Platform & Transport Security Checks

| Check | Status | Evidence (`file:line`) |
| :--- | :--- | :--- |
| No `Authorization` header CORS preflight breakage | PASS | `src/services/gasAdapter.ts:151-192` sends GET with zero custom headers and POST with `Content-Type` set to `text/plain` UTF-8 and `{ action, token, payload }` in JSON text body. Zero `Authorization` or `Bearer` request headers exist in `src/` or `dist/`. |
| Production source maps disabled | PASS | `vite.config.ts:10` sets `sourcemap: false`. Rebuilt `dist/` contains `0` `.map` files. |
| Service Worker never caches cross-origin API responses or session tokens | PASS | `public/sw.js:112` (identical to `dist/sw.js`) bypasses all non-GET requests (all admin POST calls carrying session tokens). `public/sw.js:123-130` bypasses all Apps Script hosts and all cross-origin URLs. `public/sw.js:36-41` caches only `status === 200` `basic`/`default` responses inside `scope.scopePath`. |

---

## Round 2 Repair Verification Ledger

| Item | Round 1 Status | Round 2 Verification Evidence | Round 2 Status |
| :--- | :--- | :--- | :--- |
| `F1` (Check 13) | FAIL (High) | `google-apps-script/Code.gs:39`, `Code.gs:682-689`, `Code.gs:779-786`, `Code.gs:1003-1027` sanitize all rewritten card/link cells and validate `item.id` with `SAFE_ID_REGEX`. `tests/watcher.test.ts:40-48` tests `=`, `+`, `-`, `@`, `\t`, `\r` (`9/9` passing). | **CLOSED (PASS)** |
| `F2` (Check 20) | FAIL (High) | `package.json:19` updated to `"zod": "^4.6.7"` (installed `4.6.7`). `npm audit --omit=dev` exited `0` (`0` vulnerabilities). `npx tsc --noEmit` exited `0`, `npx vitest run` passed (`9/9`), `dist/assets/index-D1RXkw_0.js` rebuilt cleanly. | **CLOSED (PASS)** |
| `H1` (Low) | Open | `google-apps-script/Code.gs:837-858` rejects control chars, enforces 512-char max length, and adds `tel:` and `mailto:` validation. | **CLOSED** |
| `H2` (Low) | Open | `src/components/PublicCardSurface.tsx:221` uses `/^https?:\/\//i.test(link.url.trim())`. | **CLOSED** |
| `H3` (Low) | Open | `src/lib/logger.ts:13-14` includes `'patient_room'` and `'watcher_name'` in `REDACTED_KEYS`. | **CLOSED** |

---

## Final Verdict

**PASS**

All 20 security controls from `plan.md` Section 9 and all constitutional security invariants (`C1`, `C2`, `C3`, `C4`, `C8`) are independently verified with zero blocking findings.
