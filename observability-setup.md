# Observability Setup: `watcher-id`

Owner: Agent 19 (Observability)
Status: Designed for zero-cost static GitHub Pages and Google Apps Script deployment
Date: 2026-12-28
Authority: `constitution.md` (`C1`, `C2`, `C7`, `C8`) and `plan.md` Section 10

## 1. Zero-Cost Architecture

`watcher-id` uses zero paid telemetry SaaS services and sends zero third-party analytics beacons (`C8`).
All runtime observability operates across three free surfaces:

- `O1`: Client structured logger wrapper (`src/lib/logger.ts`) writing safe diagnostic records to the browser console.
- `O2`: Root React `ErrorBoundary` (`src/components/layout/ErrorBoundary.tsx`) catching render failures and presenting safe recovery UI.
- `O3`: Google Apps Script native `Executions` log and `AuditLog` sheet tab for backend operational visibility.

An opt-in Sentry-compatible error reporting hook is defined as a disabled interface so teams can attach a free-tier DSN later without changing application call sites.

## 2. Structured Client Logger (`src/lib/logger.ts`)

Every diagnostic event passes through a single logger wrapper instead of raw `console.log` calls.

### Log Levels and Environment Rules

- Development (`import.meta.env.DEV === true`): emit `debug`, `info`, `warn`, and `error` entries as structured JSON objects.
- Production (`import.meta.env.PROD === true`): suppress `debug` and `info` noise and emit only `warn` and `error` entries with redacted metadata.

### Required Record Fields

Each log entry includes these fields:

- `timestamp`: ISO 8601 UTC string.
- `level`: `debug`, `info`, `warn`, or `error`.
- `event`: stable dotted event name such as `api.request.failed`, `sw.register.failed`, `ui.boundary.caught`, or `cache.public.miss`.
- `mode`: `apps-script` or `demo`.
- `meta`: redacted key-value context object with no PII and no credentials.

### Event Taxonomy

| Event Name | Level | Trigger | Safe Metadata |
| :--- | :--- | :--- | :--- |
| `api.ping.ok` | `info` | Manual `Test Connection` succeeds | `latencyMs`, `mode` |
| `api.request.failed` | `warn` | Network error, timeout, or non-ok envelope | `action`, `errorCode`, `latencyMs` |
| `api.lock.busy` | `warn` | Apps Script returns `LOCK_BUSY` | `action`, `retryable` |
| `auth.session.expired` | `warn` | Backend returns `AUTH_EXPIRED` | `route` |
| `auth.login.failed` | `warn` | Failed admin login attempt | `errorCode` |
| `cache.public.hit` | `debug` | Offline cache serves a public card | `slugHash`, `ageMs` |
| `cache.public.miss` | `debug` | No cached public card found offline | `slugHash` |
| `sw.register.ok` | `info` | Service worker registered with `./` scope | `scope` |
| `sw.register.failed` | `warn` | Service worker registration threw | `errorName` |
| `ui.boundary.caught` | `error` | Root `ErrorBoundary` caught render exception | `errorName`, `componentHash` |

## 3. Client Event Redaction Rules

The logger applies deterministic recursive redaction before writing any console output or invoking an opt-in hook.

### Denied Key Patterns (Case-Insensitive Substring Match)

Any object key matching these patterns is replaced with `"[REDACTED]"`:

- `password`, `passphrase`, `pwd`, `hash`, `salt`
- `token`, `secret`, `authorization`, `cookie`, `session`
- `watcher_name`, `watchername`, `patient_label`, `patientlabel`
- `patient_room`, `patientroom`, `contact_number`, `contactnumber`
- `notes`, `phone`, `email`, `full_name`

### Additional Value Sanitization

- `slug` values in public logs are truncated or hashed before emission when diagnostic context does not require exact card lookup.
- Error stack traces are omitted in production console output to avoid exposing local bundle paths or state fragments.
- Raw `fetch` request bodies and raw `e.postData.contents` payloads are never passed to the logger.
- Query strings from `#/c/:slug` or Apps Script Web App URLs are stripped before recording `route` or `url`.
- `meta` depth is capped at 3 levels and string values are truncated to 200 characters to prevent log flooding.

## 4. React ErrorBoundary Strategy

The root application in `src/App.tsx` wraps the router in `<ErrorBoundary>`.

- Catch unhandled render, lifecycle, and constructor errors across all public and admin routes.
- Record only `ui.boundary.caught` with `error.name` and a safe redacted message via `logger.error()`.
- Render a calm SPMC SKTI clinical fallback panel with zero raw stack traces visible to end users.
- Provide a primary `Reload Application` button that clears transient UI state and reloads the current hash route.
- Provide a secondary `Return to Home` link targeting `#/admin` or the safe root view.
- Never auto-clear `localStorage` offline public cache on a render crash so field watchers keep offline read access.

## 5. Opt-In Free Sentry-Compatible Hook (Disabled by Default)

No paid API key or Sentry account is required to build, run, or deploy `watcher-id`.
To keep future upgrade friction low without breaking zero-cost or no-tracker guarantees (`C8`):

- `src/lib/logger.ts` defines an optional reporter callback slot (`setErrorReporter(fn)`).
- Default state is `null` (disabled).
- Environment flag `VITE_ERROR_REPORT_DSN` is unset by default and never required by `vite.config.ts`.
- When disabled, zero external SDK packages are imported and zero outbound telemetry requests fire.
- If an operator later enables a self-hosted GlitchTip or free Sentry-compatible endpoint, the hook must receive only the already-redacted logger record and must respect `beforeSend` PII stripping.

## 6. Google Apps Script Backend Monitoring

Google Apps Script provides built-in zero-cost logs inside the script editor:

- Open Apps Script project editor for `google-apps-script/Code.gs`.
- Navigate to `Executions` in the left rail to inspect every `doGet` and `doPost` invocation, status (`Completed`, `Failed`, `Timed Out`), and execution duration.
- Filter by function `doPost` and status `Failed` to catch schema drift, quota limits, or unhandled exceptions.
- Add structured `console.warn` / `console.error` calls inside `Code.gs` only for non-sensitive operational events:
  - `LOCK_BUSY` contention counts (include `action` name only)
  - `AUTH_LOCKED` lockout events (never log entered passwords or usernames beyond failure code)
  - `INTERNAL_ERROR` stack summary (never log sheet cell values or patient fields)
- Inspect the `AuditLog` tab in the bound Google Sheet for admin lifecycle events (`create_card`, `update_card`, `reassign_card`, `mark_lost`, `update_links`, `delete_card`, `login_success`, `login_failed`).

## 7. Admin Connection Status Indicator

The admin shell footer displays a low-noise backend status pill:

- `Live Google Sheet` when `VITE_GAS_WEB_APP_URL` is configured.
- `Local Demo Mode` when `VITE_GAS_WEB_APP_URL` is unset.
- Manual `Test Connection` button calls `GET ?action=ping` and updates the pill with round-trip latency in milliseconds or a concise error code.
- This check runs only on user click to preserve Apps Script quota and avoid background polling.
