import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { listParams, pages, keep, contains } from "@/app/lib/server/list";
import { formatMoney } from "@/app/lib/platform/money";
import { PageHeader, Panel, Table, Pagination, Filters, Empty, fmtDate } from "@/app/components/app/ui";

export const metadata = { title: "Payments" };

export default async function Payments({ searchParams }) {
  await requirePage("finance.read", "/admin/payments");
  const sp = await searchParams;
  const { page, take, skip, q, sort, orderBy } = listParams(sp, { date: "receivedAt", amount: "amount" }, "receivedAt");
  const where = q ? { OR: [{ reference: contains(q) }, { invoice: { number: contains(q) } }, { invoice: { customer: { companyName: contains(q) } } }] } : {};
  const [rows, total] = await Promise.all([db.payment.findMany({ where, orderBy, take, skip, include: { receipt: true, invoice: { include: { customer: true } } } }), db.payment.count({ where })]);
  const kept = keep(sp, ["q", "sort", "dir"]);
  return (
    <>
      <PageHeader title="Payments" description="Payments recorded by the finance team. Online payment processing is not enabled." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Payments" }]} />
      <Panel pad={false}>
        <Filters q={q} />
        <Table caption="Payments" rows={rows} sort={sort} baseQuery={kept} empty={<Empty title="No payments recorded" />} columns={[
          { key: "date", label: "Received", sort: "date", render: (p) => fmtDate(p.receivedAt) },
          { key: "inv", label: "Invoice", render: (p) => <Link className="font-semibold text-brand-blue" href={`/admin/invoices/${p.invoiceId}`}>{p.invoice.number}</Link> },
          { key: "cust", label: "Customer", render: (p) => p.invoice.customer.companyName || p.invoice.customer.contactName },
          { key: "amount", label: "Amount", sort: "amount", className: "text-right tabular-nums", render: (p) => formatMoney(p.amount.toString(), p.invoice.currency) },
          { key: "method", label: "Method", render: (p) => p.method.replace(/_/g, " ").toLowerCase() },
          { key: "receipt", label: "Receipt", render: (p) => p.receipt ? <a className="text-brand-blue" href={`/api/pdf/receipt/${p.receipt.id}`}>{p.receipt.number}</a> : "—" },
        ]} />
        <Pagination page={page} pages={pages(total, take)} query={kept} />
      </Panel>
    </>
  );
}
