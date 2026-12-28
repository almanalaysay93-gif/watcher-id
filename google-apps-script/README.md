# Google Apps Script Setup Guide (`watcher-id`)

This backend stores SPMC SKTI Watcher ID records in your own Google Sheet at zero recurring cost.

## Step 1: Create the Google Sheet
1. Open Google Sheets and create a new blank spreadsheet (for example, `SPMC SKTI Watcher ID`).
2. Click **Extensions > Apps Script**.

## Step 2: Paste `Code.gs`
1. Delete the default `myFunction()` code inside the Apps Script editor.
2. Paste the full contents of [`Code.gs`](./Code.gs).
3. Click **Save** (`Ctrl+S` / `Cmd+S`).

## Step 3: Initialize Sheet Tabs
1. Select `setupSheets` in the function dropdown at the top toolbar.
2. Click **Run** and approve Google Sheets permissions when prompted.
3. Confirm three tabs now exist: `Cards`, `Links`, and `AuditLog` (plus 1 sample card `SKTI-W-001`).

## Step 4: Set the Admin Password
1. In the Apps Script editor, create a temporary function:
   ```javascript
   function initPass() {
     setAdminPassword('REPLACE-WITH-STRONG-12+-CHAR-PASSPHRASE');
   }
   ```
2. Run `initPass` once.
3. Delete `initPass` afterward so no plaintext password remains in the editor.

> **Security Warning:** Do not keep a short or weak initial password. Choose a unique passphrase of at least 12 characters. You can rotate the password anytime by running `setAdminPassword(...)` again.

## Step 5: Deploy as Web App
1. Click **Deploy > New deployment**.
2. Select type: **Web app**.
3. Configure:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Click **Deploy** and copy the generated Web App URL (`https://script.google.com/macros/s/.../exec`).

## Step 6: Connect the Frontend
1. Create or update `.env` in `watcher-id/`:
   ```env
   VITE_GAS_WEB_APP_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
   ```
2. Rebuild and deploy (`npm run build`).
3. Leave `VITE_GAS_WEB_APP_URL` empty to run in **Local Demo Mode** backed by browser storage.

## Rotating or Re-Deploying
- When updating `Code.gs`, use **Deploy > Manage deployments > Edit > New version** so the Web App URL stays unchanged.
- To roll back, select a previous version in **Manage deployments**.
