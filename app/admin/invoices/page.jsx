import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { listParams, pages, keep, contains } from "@/app/lib/server/list";
import { formatMoney, fromCents, toCents } from "@/app/lib/platform/money";
import { PageHeader, Panel, Pill, Table, Pagination, Filters, Empty, fmtDate } from "@/app/components/app/ui";

export const metadata = { title: "Invoices" };
const STATUSES = ["ISSUED", "PARTIALLY_PAID", "PAID", "VOID"];

export default async function Invoices({ searchParams }) {
  await requirePage("finance.read", "/admin/invoices");
  const sp = await searchParams;
  const { page, take, skip, q, sort, orderBy } = listParams(sp, { number: "number", total: "total", due: "dueDate", issued: "issuedAt" }, "issuedAt");
  const where = { ...(STATUSES.includes(sp.status) ? { status: sp.status } : {}), ...(sp.overdue ? { status: { in: ["ISSUED", "PARTIALLY_PAID"] }, dueDate: { lt: new Date() } } : {}), ...(q ? { OR: [{ number: contains(q) }, { customer: { companyName: contains(q) } }, { customer: { contactName: contains(q) } }] } : {}) };
  const [rows, total] = await Promise.all([db.invoice.findMany({ where, orderBy, take, skip, include: { customer: true } }), db.invoice.count({ where })]);
  const kept = keep(sp, ["q", "status", "overdue", "sort", "dir"]);
  return (
    <>
      <PageHeader title="Invoices" description="Invoices are created from accepted quotations." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Invoices" }]} actions={<Link href="/admin/invoices?overdue=1" className="btn btn-sm btn-secondary">Overdue</Link>} />
      <Panel pad={false}>
        <Filters q={q} selects={[{ name: "status", label: "Status", value: sp.status, options: STATUSES }]} />
        <Table caption="Invoices" rows={rows} sort={sort} baseQuery={kept} empty={<Empty title="No invoices" />} columns={[
          { key: "number", label: "Number", sort: "number", render: (r) => <Link className="font-semibold text-brand-blue" href={`/admin/invoices/${r.id}`}>{r.number}{r.isCreditNote ? " (credit)" : ""}</Link> },
          { key: "customer", label: "Customer", render: (r) => r.customer.companyName || r.customer.contactName },
          { key: "issued", label: "Issued", sort: "issued", render: (r) => fmtDate(r.issuedAt) },
          { key: "due", label: "Due", sort: "due", render: (r) => <span className={r.dueDate && r.dueDate < new Date() && ["ISSUED", "PARTIALLY_PAID"].includes(r.status) ? "font-semibold text-red-600" : ""}>{fmtDate(r.dueDate)}</span> },
          { key: "total", label: "Total", sort: "total", className: "text-right tabular-nums", render: (r) => formatMoney(r.total.toString(), r.currency) },
          { key: "bal", label: "Balance", className: "text-right tabular-nums", render: (r) => formatMoney(fromCents(toCents(r.total.toString()) - toCents(r.amountPaid.toString())), r.currency) },
          { key: "status", label: "Status", render: (r) => <Pill status={r.status} /> },
        ]} />
        <Pagination page={page} pages={pages(total, take)} query={kept} />
      </Panel>
    </>
  );
}
