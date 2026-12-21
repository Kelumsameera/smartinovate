# Environment variables

`.env.example` lists every variable with comments. Copy it to `.env.local` for development and set the same keys in
the hosting provider. Only `NEXT_PUBLIC_*` values reach the browser; everything else stays on the server.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical origin; set to the current verified Vercel production URL. Falls back to `NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL`. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Yes | Public contact email |
| `NEXT_PUBLIC_GTM_ID` | No | GTM container; unset keeps the existing one, empty disables analytics |
| `DATABASE_URL` | Platform | PostgreSQL connection string. Without it the public site still works, but accounts, portal and admin do not. |
| `TEST_DATABASE_URL` | Tests | Disposable database for `npm run test:db` |
| `AUTH_SECRET` | Platform | Signs session tokens. Generate with `npx auth secret`. Rotating it signs everyone out. |
| `AUTH_URL` | Platform | Public origin of the deployment; match `NEXT_PUBLIC_SITE_URL` and update Google OAuth redirect URIs |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | No | Google sign-in ([google-oauth.md](google-oauth.md)) |
| `RESEND_API_KEY` | Recommended | Email sending (inquiries, verification, password reset, notifications) |
| `MAIL_FROM` | Recommended | Sender for account emails (falls back to `INQUIRY_EMAIL_FROM`) |
| `INQUIRY_EMAIL_TO`, `INQUIRY_EMAIL_FROM` | One channel | Inquiry email delivery |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_RECIPIENT`, `WHATSAPP_TEMPLATE`… | One channel | Inquiry WhatsApp alerts |
| `WHATSAPP_NOTIFY_TEMPLATE` | No | Approved one-parameter template for customer/staff notifications |
| `CRON_SECRET` | Recommended | Bearer token for `GET /api/cron/notifications` (retries) |
| `STORAGE_DIR` | Production | Persistent folder for uploads (default `./storage`) |
| `GOOGLE_PLACES_API_KEY`, `GOOGLE_PLACE_ID` | No | Google reviews ([google-reviews.md](google-reviews.md)) |
| `SEED_DEMO_PASSWORD` | Dev only | Password for demo accounts |

The website URL and email sender are separate: never use the shared `vercel.app` address as the Resend sender. Verify a domain you control, or use `onboarding@resend.dev` only for the Resend account email during testing. Use the actual owner-confirmed recipient, not a guessed spelling. Enable Vercel system environment variables for automatic origin fallback.

Without email configured, the registration page reports that verification mail cannot be sent. Verification and reset tokens are never printed to logs. Configure email before opening registration to users.

Never commit `.env.local`, and never put secrets in `NEXT_PUBLIC_*` variables. **Admin → Integrations** shows only
whether each variable is set, never its value.
