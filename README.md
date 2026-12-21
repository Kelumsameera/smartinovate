# SmartInnovate website

Corporate website and business platform for **SmartInnovate — Intelligent Innovation Solutions**, a Sri Lankan
technology company providing custom software, websites, mobile apps, e-commerce, ERP/POS, IoT and industrial automation.

The public website is joined by a business platform: customer accounts (Google or email/password), a customer
portal (projects, requests, quotations, invoices, support, reviews) and a role-based admin panel (CRM, projects,
finance, support, reviews, CMS, team, users and audit logs). See [docs/](docs/README.md) for the full guides.

## Stack

- Next.js 15 (App Router, mostly Server Components), React 19
- Tailwind CSS 4 with brand design tokens in `app/globals.css`
- `lucide-react` / `react-icons` for icons, `next/font` (Inter + Plus Jakarta Sans)
- PostgreSQL + Prisma 6 (`prisma/schema.prisma`), Auth.js v5 (Google + credentials), Zod, Recharts, pdf-lib
- Inquiries are delivered by email (Resend) and/or WhatsApp Cloud API, and saved as CRM leads when a database is configured.

## Getting started

```bash
npm ci
cp .env.example .env.local   # then fill in values (DATABASE_URL, AUTH_SECRET at minimum)
npx prisma migrate deploy    # create the tables
npm run db:seed              # roles and permissions
npm run admin:bootstrap -- you@example.com   # after registering and verifying that account
npm run dev                  # http://localhost:3000
```

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint (flat config, `next/core-web-vitals`) |
| `npm test` | Unit tests for validation, API handler and delivery (`node:test`) |
| `npm run test:e2e` | HTTP end-to-end checks against a running server (`BASE_URL`, default `http://localhost:3100`) |
| `npm run test:db` | Database integration tests (access control, constraints) against `TEST_DATABASE_URL` |
| `npm run db:migrate` | Create/apply migrations in development (`prisma migrate dev`) |
| `npm run db:seed` | Create roles and permissions (safe to re-run) |
| `npm run db:seed:demo` | Development only: demo staff, customers and a project (needs `SEED_DEMO_PASSWORD`) |
| `npm run admin:bootstrap -- <email>` | Promote the first verified account to Super Admin (refuses if one exists) |

## Project structure

```
app/
  lib/site.js          ← single source of truth: name, phone, WhatsApp, email, address, social links, SITE_URL
  lib/services.js      ← service catalogue (drives nav, cards, detail pages, sitemap, form options)
  lib/solutions.js     ← solution pages (ERP/POS, LMS, Industrial IoT, Enterprise)
  lib/projects.js      ← portfolio; only `published: true` projects appear anywhere
  lib/seo.js           ← metadata helper + schema.org JSON-LD
  lib/analytics.js     ← consent-aware dataLayer events (PII-free allow-list)
  lib/inquiry.js       ← shared client/server validation rules
  lib/server/          ← delivery (Resend, WhatsApp), rate limiting, API handler
  components/          ← Navbar, Footer, blocks (cards, process, CTA), InquiryForm, consent banner
  api/inquiry          ← inquiry endpoint (/api/contact and /api/whatsapp are compatible aliases)
  sitemap.js, robots.js, opengraph-image.jsx, icon.png
public/brand/          ← official logo files
public/projects/       ← verified project screenshots
tests/unit, tests/e2e  ← automated tests
```

## Editing content

- **Contact details:** edit `app/lib/site.js` only.
- **Add a project:** add an entry in `app/lib/projects.js`, add its screenshots as described in "Project screenshots", and set
  `published: true` only after confirming ownership, permission to show it, and that the screenshot contains
  no customer data, internal IPs or credentials. Never add metrics or outcomes the client has not confirmed.
- **Testimonials:** `app/components/blocks.jsx` → `testimonials`. Only owner-approved quotes from real clients.

## Project screenshots

Real screenshots live in two places:

- `assets/projects/<slug>/original/` holds the source images. They are not served.
- `public/projects/<slug>/` holds the optimized WebP and AVIF files at 800 px and up to 1600 px wide.

After adding or replacing an original, run:

```powershell
node scripts/build-project-assets.mjs
```

The script also writes `app/lib/project-assets.json`. Reference a screenshot in `app/lib/projects.js` with `shot("<slug>", "<name>")`, or `shot("<slug>", "<name>", "phone")` for a phone screen. Each published project needs a `status` (`completed`, `prototype` or `development`) and a colour `theme`.

Before publishing a screenshot, check that it shows no customer data, employee names, credentials, internal IP addresses or QR codes that work. The Network Vision screenshots use a fictional demo site. The Gate Pass screenshots show development test data, with the company branding hidden and the QR code blurred. `npm test` checks that every referenced screenshot and its WebP and AVIF files exist.

### Device frames

Phone screenshots are shown inside a real iPhone frame from the free Mobile FIRST mockups
(https://www.webmobilefirst.com/en/mockups/), whose licence allows commercial use without attribution but forbids
redistributing the frame file itself. The frame is therefore not in this repository: only the finished composites in
`public/projects/*/*-framed-*` are. To rebuild them after changing a phone screenshot, download the free
"Apple iPhone 15 Pro" mockup and run `node scripts/build-device-frames.mjs <path-to-frame.png>`.

## Motion and 3D

- Hero: CSS 3D device scene with pointer parallax (`components/home/HeroScene.jsx`). The WebGL backdrop (`HeroCanvas.jsx`, React Three Fiber) loads only on desktops with a fine pointer, at least 4 CPU cores, no Save-Data and no reduced-motion preference. It caps the pixel ratio at 1.5 and stops rendering while the hero is off-screen. Without it, a static gradient and grid stay in place.
- Portfolio explorer: Framer Motion (`LazyMotion`, `domAnimation`) for screen changes. It honours reduced motion.
- Service cards: pointer tilt for mouse input only (`components/TiltCard.jsx`).
- Scroll reveals and section curves use CSS only. `prefers-reduced-motion` turns off all transforms and animations.

## Inquiry delivery

`POST /api/inquiry` validates input on the server, applies a honeypot, minimum fill time, same-origin check,
16 KB body limit and per-IP rate limit (5 per 10 minutes, in-memory), then sends to every configured channel
with a 10-second timeout. It reports success **only** if at least one channel accepted the message:

| Status | Meaning | What the visitor sees |
| --- | --- | --- |
| 200 | Delivered by email and/or WhatsApp | Confirmation |
| 422 | Invalid fields | Inline, accessible field errors |
| 429 | Rate limited | Message + WhatsApp fallback |
| 502 | Channels configured but all failed | Error + pre-filled WhatsApp fallback |
| 503 | No channel configured | Error + pre-filled WhatsApp fallback |

Logs contain the reference ID, service and channel outcome — never names, emails, phones or messages.

**Email (recommended):** create a Resend account, verify the sending domain, then set `RESEND_API_KEY`,
`INQUIRY_EMAIL_TO`, `INQUIRY_EMAIL_FROM`. Replies go straight to the client (`reply_to`).

**WhatsApp alert:** set `WHATSAPP_TOKEN` (permanent System User token). The approved template
`new_lead_alert` must take four body parameters: name, email, service, details.

## Analytics

GTM loads once from the root layout with **Consent Mode v2** (all storage denied until the visitor accepts).
Events pushed to `dataLayer`: `generate_lead` (only after confirmed delivery), `quote_start`, `quote_submit`,
`whatsapp_click`, `phone_click`, `email_click`, `social_click`, `view_service`, `view_project`.
Parameters are filtered through an allow-list; form contents are never sent. Map these events to GA4/Ads
inside GTM using your own verified IDs, then check them in GTM Preview mode.

## SEO

- Canonical URLs, Open Graph/Twitter metadata and titles from `pageMetadata()`; the layout adds `| SmartInnovate`.
- `sitemap.xml` is generated from the service, solution and published-project data.
- JSON-LD: Organization, WebSite, Service, BreadcrumbList, CreativeWork (case studies), FAQPage (e-commerce).
- Old URLs are kept or permanently redirected (`next.config.mjs`).

## Production checklist

1. **Confirm the canonical domain** (`smartinovate.com` vs `smartinnovate.com`) and set `NEXT_PUBLIC_SITE_URL`.
   Redirect the other domain to it at DNS/hosting level.
2. Confirm the public email mailbox and set `NEXT_PUBLIC_CONTACT_EMAIL`.
3. Configure at least one inquiry channel (Resend and/or WhatsApp) and send a real test inquiry.
4. In GTM: enable Consent Mode, map the events above, verify in Preview, then publish.
5. Submit `https://<domain>/sitemap.xml` in Google Search Console.
6. Review `app/lib/projects.js` drafts and add screenshots for any newly approved projects.
7. Run `npm ci && npm run lint && npm test && npm run build`, then `npm run test:e2e` against the preview deployment.
8. For the business platform, follow [docs/deployment-checklist.md](docs/deployment-checklist.md).
