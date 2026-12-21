# Database

PostgreSQL 14+ with Prisma 6. The schema is `prisma/schema.prisma`; migrations are in `prisma/migrations/`.

## Main models

| Area | Models |
| --- | --- |
| Identity | `User`, `Account` (OAuth), `Session`, `VerificationToken`, `AuthToken` (hashed reset/verify tokens) |
| Access | `Role`, `Permission`, `RolePermission`, `UserRole` |
| People | `Customer` (optionally linked to a `User`), `Employee` (staff profile) |
| CRM | `Inquiry` (leads: status, source, assignee, follow-up, notes, delivery channels), `ProjectRequest` |
| Projects | `Project`, `ProjectMember`, `Milestone`, `Task`, `TaskComment`, `ProjectUpdate` (`customerVisible`) |
| Finance | `Quotation` + `QuotationItem`, `Invoice` + `InvoiceItem` (`isCreditNote`), `Payment`, `Receipt` |
| Support | `SupportTicket`, `TicketMessage` (`internal`) |
| Reviews | `Review` (unique per customer + project), `ReviewModeration` |
| Notifications | `Notification`, `NotificationDelivery` (outbox), `NotificationPreference` |
| Files & CMS | `Document` (private), `MediaAsset` (public), `ContentPage` + `ContentRevision`, `BlogPost`, `PortfolioProject`, `Service` |
| System | `SiteSetting`, `IntegrationSetting`, `AuditLog`, `Counter` (document numbers) |

## Money

Amounts are `Decimal(14,2)` columns. Application code never uses floating point: `app/lib/platform/money.js` converts
strings to integer cents (`BigInt`), computes line totals, discount (before tax) and tax with half-up rounding.
Currencies: LKR and USD. Payments lock the invoice row (`SELECT … FOR UPDATE`) and are refused if they would exceed the
balance. Voiding a paid invoice creates a credit note instead of deleting history.

Document numbers (`QUO-2026-0001`, `INV-…`, `RCP-…`, `TKT-…`) come from the `Counter` table inside the same transaction,
so they are unique and gap-free under concurrency (covered by `npm run test:db`).

## Migrations

```bash
npm run db:migrate            # development: create + apply (prisma migrate dev)
npx prisma migrate deploy     # staging/production: apply committed migrations only
```

Rules: never run `prisma migrate reset` or `db push --accept-data-loss` against shared data; write additive
migrations (new nullable columns, new tables) and back-fill in a separate step; take a backup before deploying a
migration ([backup-restore.md](backup-restore.md)).

## Seeding

- `npm run db:seed` creates roles and permissions. On later runs it only fills roles that have no permissions, so
  changes made in Admin → Roles are kept.
- `npm run db:seed:demo` adds demo staff, customers and one project for local development. It refuses to run when
  `NODE_ENV=production` and needs `SEED_DEMO_PASSWORD`. Demo emails use the reserved `example.test` domain.
