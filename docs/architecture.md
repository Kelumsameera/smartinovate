# Architecture

One Next.js 15 (App Router) application serves three areas:

| Area | Path | Who | Rendering |
| --- | --- | --- | --- |
| Public website | `/`, `/services`, `/projects`, `/reviews`, `/blog`, `/pages/*`… | Everyone | Static or ISR (5 min), indexable |
| Customer portal | `/portal/*` | Users with `portal.access` | Dynamic, `noindex` |
| Admin panel | `/admin/*` | Users with `admin.access` | Dynamic, `noindex` |
| Account pages | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Everyone | Dynamic, `noindex` |

The website keeps its own layout (navbar, footer, WhatsApp button). `app/components/ChromeGate.jsx` hides that chrome
on the portal, admin and account pages, which use `AppShell` (collapsible sidebar, mobile drawer, light/dark theme).

## Layers

```
app/(pages)            Server Components: read data, check access, render
app/lib/server/actions Server Actions: every write; validate (Zod) → authorize → write → audit → notify
app/lib/server/*       Server-only modules: db, session, access, notify, storage, pdf, mailer, audit
app/lib/platform/*     Pure logic shared and unit-tested: rbac.js (roles → permissions), money.js
app/api/*              Route handlers: auth, inquiry, file download, PDFs, cron, Google reviews
prisma/                Schema, migrations, seed
```

## Authentication

Auth.js v5 (`auth.js` at the project root) with JWT sessions (7 days).

- **Providers**: Google (only when `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET` are set, and only with a Google-verified
  email) and email/password (bcrypt cost 12, verified email required).
- **Every request re-reads the user** from the database in the `jwt` callback. Suspended or deleted users, or a token
  whose `sessionVersion` no longer matches, are signed out immediately. Changing roles, resetting a password,
  “sign out everywhere” and admin “revoke sessions” all bump `sessionVersion`.
- **Lockout**: 5 failed passwords lock the account for 15 minutes; sign-in and registration are also rate-limited per IP.
- **New users** (Google or email) get the `CUSTOMER` role and a customer profile. If staff already created a customer
  record with the same email, the account is linked to it. Google sign-in never grants staff roles.
- Tokens for email verification and password reset are random, stored only as SHA-256 hashes, single-use and expire
  (verification 24 hours, password reset 30 minutes).
- **MFA**: not implemented yet. The `mfaSecret` column is reserved. Staff should use Google sign-in with 2-Step
  Verification enforced on their Google accounts until TOTP is added.

## Authorization (RBAC)

Roles: `SUPER_ADMIN`, `ADMIN`, `PROJECT_MANAGER`, `DEVELOPER`, `FINANCE_MANAGER`, `SUPPORT_AGENT`,
`CONTENT_MANAGER`, `CUSTOMER`. Permissions (25) are stored in the database and editable in **Admin → Roles**
(Super Admin is fixed to all). Defaults are in `app/lib/platform/rbac.js` and applied by `npm run db:seed`.

Checks always run on the server:

- Pages call `requirePage(permission)`; actions and routes call `requireAction(permission)`.
- Records are scoped in the query itself: customers by their own `customerId`; project managers and developers by
  project membership (`staffProjectFilter`); support agents by ticket assignment. A record outside scope returns 404.
- Private files go through `/api/files/[id]` → `canReadDocument`; PDFs through `/api/pdf/...` → `canReadFinance`.
- Customers never see internal notes, internal files or internal project updates (`customerVisible`/`internal` flags).

## Notifications

`notify.*` writes an in-app `Notification` plus one `NotificationDelivery` row per channel (email, WhatsApp) according
to the user's preferences. Deliveries are sent right after the response (`after()`) and retried with backoff
(1, 5, 30, 120, 720 minutes) by `GET /api/cron/notifications`. A channel that is not configured is recorded as
`SKIPPED`, never as sent.

## Files

`app/lib/server/storage.js` stores uploads under `STORAGE_DIR` (`private/` and `public/`). Types are detected from
the file content (PDF, PNG, JPEG, WebP, ZIP), the limit is 10 MB, and images are re-encoded with sharp (removes
metadata). Private files are streamed only after an authorization check, as attachments with a sandbox CSP. On
serverless hosting, mount persistent storage or replace the four storage functions with an object-store driver.

## Reviews

- **Website reviews** (first-party): a signed-in customer can review a *completed* project of their own, once
  (database unique constraint). New and edited reviews are `PENDING` until moderated. Staff can publish, reject,
  remove (with a reason), feature and reply, but cannot change the rating or text. Every change is in
  `ReviewModeration` and the audit log. “Invite” emails go to **every** customer with a completed, unreviewed project.
- **Google reviews**: fetched live from the Places API (New) with attribution; never stored, never mixed into the
  website rating. Hidden when not configured. See [google-reviews.md](google-reviews.md).

## Payments

Payments are recorded manually by finance staff (with row locks, no overpayment, automatic receipts). A PayHere
adapter is **not** enabled: it must not be switched on until merchant credentials, notify URL, signature verification
and the full flow are configured and tested.
