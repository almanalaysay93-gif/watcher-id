# Rollback Plan: `watcher-id`

Owner: Agent 19 (Observability)
Status: Ready for deployment use
Date: 2026-12-28
Authority: `constitution.md` (`C4`, `C7`) and `plan.md` Section 10

## 1. Rollback Principles

- Frontend rollback and backend rollback are independent operations.
- Rolling back GitHub Pages or Apps Script code never deletes or overwrites rows inside the Google Sheet (`Cards`, `Links`, `AuditLog`).
- Physical NFC tags and printed QR codes remain valid because `id`, `slug`, and `card_code` stay immutable (`C4`).

## 2. Trigger Conditions

Initiate rollback immediately when any of these conditions occur after a release:

- `T1`: Public NFC view (`#/c/:slug`) fails to render or returns wrong privacy visibility (for example leaks `notes` or hidden fields).
- `T2`: Admin sign-in fails for valid credentials or throws repeated `INTERNAL_ERROR` responses.
- `T3`: Service worker serves broken or mismatched assets causing a blank screen.
- `T4`: Write mutations fail repeatedly with `LOCK_BUSY` or corrupt link ordering.

## 3. GitHub Pages Frontend Rollback

Use this procedure when a frontend release introduces a regression.

### Option A: `git revert` on `main` (Preferred, preserves history)

1. Identify the last good commit SHA or release tag using `git log --oneline -n 10`.
2. Create a revert commit for the bad commit or range:
   ```powershell
   git revert --no-edit <bad-commit-sha>
   ```
3. Confirm `CACHE_NAME` in `public/sw.js` is higher than the broken release so clients drop the bad shell (see Section 5).
4. Run verification before push:
   ```powershell
   npx tsc --noEmit
   npx vitest run
   npm run build
   ```
5. Push the revert commit to the GitHub Pages source branch (`main` or configured publish branch).
6. Wait for GitHub Pages deployment action to report success.

### Option B: Redeploy Previous Known-Good Commit

1. Check out the previous good tag in a temporary clean branch or worktree.
2. Rebuild `dist/` cleanly with `npm run build` (`base: './'`).
3. Publish the previous good build artifact to the GitHub Pages branch according to repository workflow settings.
4. Keep the broken commit isolated on a branch for root-cause debugging.

## 4. Google Apps Script Backend Rollback

Google Apps Script keeps immutable numbered versions for every deployment.
Switching back takes under 60 seconds and does not change the Web App URL (`VITE_GAS_WEB_APP_URL`).

1. Open the Apps Script project editor bound to the SKTI Google Sheet.
2. Click `Deploy` > `Manage deployments`.
3. Select the active Web App deployment.
4. Click the pencil (`Edit`) icon.
5. Open the `Version` dropdown.
6. Select the previous known-good immutable version number (never select `New version` during rollback).
7. Click `Deploy`.
8. Copy and confirm the deployment URL did not change.
9. Do not modify `PropertiesService` password keys (`ADMIN_USERNAME`, `ADMIN_PASSWORD_SALT`, `ADMIN_PASSWORD_HASH`) unless the incident involved a credential compromise.

## 5. Service Worker Cache Version Bump (`CACHE_NAME`)

When a broken frontend asset was cached by client browsers, force clean invalidation on the next load:

1. Open `public/sw.js`.
2. Locate `const CACHE_NAME = 'watcher-id-shell-vN';`.
3. Increment the version suffix (for example `'watcher-id-shell-v1'` to `'watcher-id-shell-v2'`).
4. Never reuse a previously deployed `CACHE_NAME`.
5. Rebuild and deploy GitHub Pages.
6. Verify the `activate` handler deletes every cache key where `key !== CACHE_NAME` and calls `self.clients.claim()`.
7. Note that `localStorage` public card cache entries (`watcher-id:public:${slug}`) are separate from `CACHE_NAME` and remain readable offline unless explicitly cleared.

## 6. Post-Rollback Verification Checklist

Run every check before declaring recovery complete:

- `V1`: Load `#/c/<known-active-slug>` on desktop and mobile (`390px`) and confirm status pill and enabled sub-links render cleanly.
- `V2`: Confirm `notes` and any field with `show_* = FALSE` are absent from the public response and DOM.
- `V3`: Load `#/c/<known-lost-slug>` and confirm personal fields and sub-links are withheld.
- `V4`: Sign in at `#/admin/login`, click `Test Connection` in the admin footer, and confirm `Live Google Sheet` ping returns `ok`.
- `V5`: Verify `Cards`, `Links`, and `AuditLog` tabs in Google Sheets remain intact with unchanged row counts.
- `V6`: Confirm DevTools Cache Storage shows only the new `CACHE_NAME`.
- `V7`: Record incident cause, rollback commit SHA, and Apps Script version number in `monitor/MONITOR.md`.

## 7. Data Recovery Note

If a bad release wrote invalid cell values into Google Sheets:

1. Open the bound Google Sheet.
2. Select `File` > `Version history` > `See version history`.
3. Export a backup copy before restoring any earlier sheet snapshot.
4. Restore only the affected tab data while preserving immutable `id`, `slug`, and `card_code` mappings.
