# HTTP API

Most writes in the portal and admin use **Server Actions** (`app/lib/server/actions/*`), which are only callable from
the site's own forms, validate input with Zod and check permissions on the server. The route handlers below are the
public HTTP surface.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/inquiry` | Public, same-origin, rate-limited | Website inquiry. JSON body. `200 {ok, id, delivered}`, `422` validation, `429` rate limit, `502` delivery failed, `503` no channel. Also saves a CRM lead when a database is configured. |
| POST | `/api/contact`, `/api/whatsapp` | Public | Legacy aliases of `/api/inquiry` |
| GET/POST | `/api/auth/*` | — | Auth.js (sessions, Google callback, CSRF) |
| POST | `/auth/logout` | Session, same-origin | Signs out and redirects home |
| GET | `/api/files/{documentId}` | Session + document access | Streams a private file as an attachment; `404` if not allowed |
| GET | `/api/pdf/{quotation\|invoice\|receipt}/{id}` | Session + finance access (owner customer or finance staff) | Branded PDF |
| GET | `/media/{key}` | Public | Public media images (immutable cache) |
| GET | `/api/reviews/google` | Public, rate-limited | `{status: "ok", rating, count, reviews[]}` or `{status: "unconfigured" \| "error"}`. Never includes the API key. |
| GET | `/api/cron/notifications` | `Authorization: Bearer $CRON_SECRET` | Sends pending and retries failed notification deliveries; returns counts |
| GET | `/sitemap.xml`, `/robots.txt` | Public | Includes published CMS pages and blog posts; private areas are disallowed |

Errors never include stack traces or personal data. Logged events include IDs and outcomes only.
