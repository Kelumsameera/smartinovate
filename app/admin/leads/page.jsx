import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { listParams, pages, keep, contains } from "@/app/lib/server/list";
import { can } from "@/app/lib/platform/rbac";
import { PageHeader, Panel, Pill, Table, Pagination, Filters, Empty, fmtDate } from "@/app/components/app/ui";

export const metadata = { title: "Leads and inquiries" };
const STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION", "WON", "LOST"];
const SOURCES = ["WEBSITE_FORM", "QUOTE_FORM", "MANUAL", "EMAIL", "WHATSAPP", "PORTAL"];

export default async function Leads({ searchParams }) {
  const user = await requirePage("leads.read", "/admin/leads");
  const sp = await searchParams;
  const { page, take, skip, q, sort, orderBy } = listParams(sp, { name: "name", status: "status", created: "createdAt", follow: "followUpAt" });
  const where = {
    ...(STATUSES.includes(sp.status) ? { status: sp.status } : {}),
    ...(SOURCES.includes(sp.source) ? { source: sp.source } : {}),
    ...(sp.due ? { followUpAt: { lte: new Date() }, status: { notIn: ["WON", "LOST"] } } : {}),
    ...(q ? { OR: [{ name: contains(q) }, { email: contains(q) }, { company: contains(q) }, { service: contains(q) }] } : {}),
  };
  const [rows, total, dueCount] = await Promise.all([
    db.inquiry.findMany({ where, orderBy, take, skip, include: { assignee: { include: { user: { select: { name: true } } } } } }),
    db.inquiry.count({ where }),
    db.inquiry.count({ where: { followUpAt: { lte: new Date() }, status: { notIn: ["WON", "LOST"] } } }),
  ]);
  const kept = keep(sp, ["q", "status", "source", "due", "sort", "dir"]);
  return (
    <>
      <PageHeader title="Leads and inquiries" description="Website forms, quote requests, portal requests and leads entered by the team." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Leads" }]}
        actions={<>{dueCount > 0 && <Link href="/admin/leads?due=1" className="btn btn-sm btn-secondary">{dueCount} follow-up{dueCount > 1 ? "s" : ""} due</Link>}{can(user, "leads.write") && <Link href="/admin/leads/new" className="btn btn-sm btn-primary">Add lead</Link>}</>} />
      <Panel pad={false}>
        <Filters q={q} selects={[{ name: "status", label: "Status", value: sp.status, options: STATUSES }, { name: "source", label: "Source", value: sp.source, options: SOURCES }]} />
        <Table caption="Leads" rows={rows} sort={sort} baseQuery={kept} empty={<Empty title="No leads found" />} columns={[
          { key: "name", label: "Name", sort: "name", render: (r) => <Link className="font-semibold text-brand-blue" href={`/admin/leads/${r.id}`}>{r.name}</Link> },
          { key: "company", label: "Company", render: (r) => r.company || "—" },
          { key: "service", label: "Service", render: (r) => r.service || "—" },
          { key: "source", label: "Source", render: (r) => <Pill tone="gray" status={r.source} /> },
          { key: "status", label: "Status", sort: "status", render: (r) => <Pill status={r.status} /> },
          { key: "assignee", label: "Owner", render: (r) => r.assignee?.user.name || "Unassigned" },
          { key: "follow", label: "Follow-up", sort: "follow", render: (r) => <span className={r.followUpAt && r.followUpAt < new Date() && !["WON", "LOST"].includes(r.status) ? "font-semibold text-red-600" : ""}>{fmtDate(r.followUpAt)}</span> },
          { key: "created", label: "Received", sort: "created", render: (r) => fmtDate(r.createdAt) },
        ]} />
        <Pagination page={page} pages={pages(total, take)} query={kept} />
      </Panel>
    </>
  );
}
