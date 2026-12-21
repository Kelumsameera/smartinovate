import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage, employeeFor } from "@/app/lib/server/session";
import { listParams, pages, keep, contains } from "@/app/lib/server/list";
import { can } from "@/app/lib/platform/rbac";
import { PageHeader, Panel, Pill, Table, Pagination, Filters, Empty, fmtDateTime } from "@/app/components/app/ui";

export const metadata = { title: "Support tickets" };
const STATUSES = ["OPEN", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED"];

export default async function Tickets({ searchParams }) {
  const user = await requirePage(["tickets.read.all", "tickets.read.assigned"], "/admin/tickets");
  const sp = await searchParams;
  const { page, take, skip, q, sort, orderBy } = listParams(sp, { number: "number", priority: "priority", updated: "updatedAt" }, "updatedAt");
  const emp = await employeeFor(user);
  const scope = can(user, "tickets.read.all") ? {} : { assigneeId: emp?.id || "__none__" };
  const where = { ...scope, ...(STATUSES.includes(sp.status) ? { status: sp.status } : { status: { notIn: sp.all ? [] : ["CLOSED"] } }), ...(q ? { OR: [{ number: contains(q) }, { subject: contains(q) }, { customer: { companyName: contains(q) } }] } : {}) };
  const [rows, total] = await Promise.all([db.supportTicket.findMany({ where, orderBy, take, skip, include: { customer: true, assignee: { include: { user: { select: { name: true } } } } } }), db.supportTicket.count({ where })]);
  const kept = keep(sp, ["q", "status", "all", "sort", "dir"]);
  return (
    <>
      <PageHeader title="Support tickets" description={can(user, "tickets.read.all") ? undefined : "Tickets assigned to you."} crumbs={[{ label: "Admin", href: "/admin" }, { label: "Tickets" }]} />
      <Panel pad={false}>
        <Filters q={q} selects={[{ name: "status", label: "Status", value: sp.status, options: STATUSES }]} />
        <Table caption="Tickets" rows={rows} sort={sort} baseQuery={kept} empty={<Empty title="No tickets" />} columns={[
          { key: "number", label: "Ticket", sort: "number", render: (t) => <Link className="font-semibold text-brand-blue" href={`/admin/tickets/${t.id}`}>{t.number}</Link> },
          { key: "subject", label: "Subject" },
          { key: "customer", label: "Customer", render: (t) => t.customer.companyName || t.customer.contactName },
          { key: "priority", label: "Priority", sort: "priority", render: (t) => <Pill status={t.priority} /> },
          { key: "status", label: "Status", render: (t) => <Pill status={t.status} /> },
          { key: "assignee", label: "Assignee", render: (t) => t.assignee?.user.name || "Unassigned" },
          { key: "updated", label: "Updated", sort: "updated", render: (t) => fmtDateTime(t.updatedAt) },
        ]} />
        <Pagination page={page} pages={pages(total, take)} query={kept} />
      </Panel>
    </>
  );
}
