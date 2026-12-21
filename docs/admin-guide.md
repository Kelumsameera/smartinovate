# Admin guide

Sign in at `/login`. Staff land in `/admin`. The sidebar shows only the modules your role allows; use the search box
at the top of the sidebar to filter it, and the top search bar to find leads, customers, projects, quotations,
invoices and tickets. The moon/sun button switches light and dark mode.

## Dashboard

Figures come from the database for the chosen date range: customers, leads and conversion, projects by status,
open tickets, and (with finance access) invoiced, received and outstanding amounts. Staff without dashboard access see
“My work”: their tasks and assigned tickets.

## Leads (CRM)

Website inquiries become leads automatically (they are still emailed/WhatsApp-ed as before). Statuses:
New → Contacted → Qualified → Proposal sent → Negotiation → Won / Lost. Assign a lead, set a follow-up date and keep
notes. **Convert** creates (or links) a customer, and optionally a project or a draft quotation.

## Customers

Company and contact details, currency, and everything linked to the customer. A customer record can exist before the
person has an account; when they register with the same email, the account links to it.

## Projects

- List with status and priority filters; project managers and developers see only projects they are members of.
- Project page: status, progress, dates, team members, milestones, a **kanban** task board (To do, In progress,
  Review, Done), files, updates and history.
- **Updates** are internal unless “Visible to customer” is ticked. Customer-visible updates notify the customer.
- **Files**: tick “Visible to customer” only for deliverables meant for them. Internal files are never shown in the portal.
- Developers can move and comment on tasks assigned to them.

## Finance

- **Quotations**: line items, discount (applied before tax), tax rate, currency (LKR/USD), validity date and terms.
  Draft → Sent (customer is notified) → Accepted / Declined / Revision requested by the customer. A revision request
  reopens the quotation for editing.
- **Invoices**: created from an accepted quotation (once). Record payments as they arrive; a receipt is generated for
  each, and the invoice moves to Partially paid / Paid. Overpayments are refused. Voiding a paid invoice issues a
  credit note.
- PDFs for quotations, invoices and receipts are generated on demand with the company branding.
- Online card payment is **not** enabled.

## Support

Tickets from customers appear here. Reply publicly or add an **internal note** (amber, never shown to the customer).
Set the status in the same step. Admins assign tickets; support agents see their assigned tickets.

## Reviews

Moderate website reviews: Publish, Reject or Remove (a reason is required), Feature on the homepage, and post a public
reply. You cannot edit a customer's rating or words. Spam hints are shown for guidance only. **Invite** emails every
customer with a completed project that has no review yet — not only happy customers, and with no incentive.
The Google section shows Google reviews read-only.

## Website content

- **Pages**: Markdown editor with toolbar and preview, draft/published, SEO title/description and revision history
  (restore any revision as a draft). Slugs `privacy` and `terms` replace the built-in legal texts.
- **Blog**: posts with excerpt and cover image, published at `/blog`.
- **Media**: upload public images (converted to WebP, metadata removed) and copy their URL.
- **Website**: homepage hero text.
- **Portfolio**: extra portfolio entries. Publishing requires confirming that the project is owned or authorized for
  public display and that no confidential details are visible.
- **SEO**: checks for missing or long titles and descriptions.

## Team and users

- **Employees / Teams**: job titles, departments, active status and workload.
- **Users** (Super Admin): roles, suspend/reactivate, unlock, revoke all sessions, add staff members.
- **Roles**: permission matrix. Changes apply at each user's next request.
- **Integrations**: shows which services are configured (never secret values) and lets you switch Google reviews and
  WhatsApp notifications off.
- **Audit logs**: every sign-in, permission change and business action, with who and when.
