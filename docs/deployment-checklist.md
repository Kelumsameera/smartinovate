# Deployment checklist (business platform)

Each step needs the owner's approval where marked. Nothing here has been deployed.

## Decisions for the owner

- [ ] **Confirm the production domain** (`smartinovate.com` or `smartinnovate.com`) → `NEXT_PUBLIC_SITE_URL`, `AUTH_URL`.
- [ ] Choose a managed PostgreSQL provider and region, with automated backups.
- [ ] Choose persistent file storage for `STORAGE_DIR` (or approve adding an object-storage driver).
- [ ] Approve opening public registration.

## Configuration

- [ ] `DATABASE_URL`, `AUTH_SECRET` (new, random), `AUTH_URL`.
- [ ] Email: `RESEND_API_KEY`, verified sending domain, `MAIL_FROM`. Send yourself a verification and a reset email.
- [ ] Google sign-in ([google-oauth.md](google-oauth.md)) — optional.
- [ ] Google reviews ([google-reviews.md](google-reviews.md)) — optional.
- [ ] `CRON_SECRET` and a schedule calling `GET /api/cron/notifications` every 5 minutes with the bearer token
      (e.g. Vercel Schedules or any cron service).
- [ ] WhatsApp notification template approved by Meta before setting `WHATSAPP_NOTIFY_TEMPLATE` — optional.
- [ ] Existing inquiry variables unchanged (email/WhatsApp) — send a real test inquiry.

## Database

- [ ] Backup taken ([backup-restore.md](backup-restore.md)).
- [ ] `npx prisma migrate deploy` (applies committed migrations only; never `migrate reset`).
- [ ] `npm run db:seed` (roles and permissions). **Do not** run `db:seed:demo` in production.
- [ ] Create the first Super Admin ([super-admin.md](super-admin.md)) and a second one for recovery.

## Verification

- [ ] `npm ci && npm run lint && npm test && npm run build`
- [ ] `npm run test:db` against a disposable database
- [ ] Deploy to a **preview/staging** environment first, then `BASE_URL=<preview> npm run test:e2e`
- [ ] Manual: register → verify → portal; staff login → admin; create quotation → customer accepts → invoice →
      payment → receipt PDF; ticket with attachment; review → moderation → public page.
- [ ] Check security headers (CSP) in the browser console on the preview: no blocked resources.
- [ ] Owner approves promotion to production. Do not change DNS without approval.

## After go-live

- [ ] Submit the sitemap in Search Console.
- [ ] Watch the server logs for `[action]`, `[inquiry]` and notification errors during the first days.
- [ ] Test restore from backup once.
