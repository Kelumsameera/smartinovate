import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { listParams, pages, keep, contains } from "@/app/lib/server/list";
import { can } from "@/app/lib/platform/rbac";
import { formatMoney } from "@/app/lib/platform/money";
import { PageHeader, Panel, Pill, Table, Pagination, Filters, Empty, fmtDate } from "@/app/components/app/ui";

export const metadata = { title: "Quotations" };
const STATUSES = ["DRAFT", "SENT", "ACCEPTED", "DECLINED", "REVISION_REQUESTED", "EXPIRED"];

export default async function Quotations({ searchParams }) {
  const user = await requirePage("finance.read", "/admin/quotations");
  const sp = await searchParams;
  const { page, take, skip, q, sort, orderBy } = listParams(sp, { number: "number", total: "total", status: "status", created: "createdAt" });
  const where = { ...(STATUSES.includes(sp.status) ? { status: sp.status } : {}), ...(q ? { OR: [{ number: contains(q) }, { title: contains(q) }, { customer: { companyName: contains(q) } }, { customer: { contactName: contains(q) } }] } : {}) };
  const [rows, total] = await Promise.all([db.quotation.findMany({ where, orderBy, take, skip, include: { customer: true } }), db.quotation.count({ where })]);
  const kept = keep(sp, ["q", "status", "sort", "dir"]);
  return (
    <>
      <PageHeader title="Quotations" crumbs={[{ label: "Admin", href: "/admin" }, { label: "Quotations" }]} actions={can(user, "finance.write") && <Link href="/admin/quotations/new" className="btn btn-sm btn-primary">New quotation</Link>} />
      <Panel pad={false}>
        <Filters q={q} selects={[{ name: "status", label: "Status", value: sp.status, options: STATUSES }]} />
        <Table caption="Quotations" rows={rows} sort={sort} baseQuery={kept} empty={<Empty title="No quotations" />} columns={[
          { key: "number", label: "Number", sort: "number", render: (r) => <Link className="font-semibold text-brand-blue" href={`/admin/quotations/${r.id}`}>{r.number}</Link> },
          { key: "title", label: "Title" },
          { key: "customer", label: "Customer", render: (r) => r.customer.companyName || r.customer.contactName },
          { key: "total", label: "Total", sort: "total", className: "text-right tabular-nums", render: (r) => formatMoney(r.total.toString(), r.currency) },
          { key: "status", label: "Status", sort: "status", render: (r) => <Pill status={r.status} /> },
          { key: "valid", label: "Valid until", render: (r) => fmtDate(r.validUntil) },
        ]} />
        <Pagination page={page} pages={pages(total, take)} query={kept} />
      </Panel>
    </>
  );
}
