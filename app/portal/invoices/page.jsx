import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { portalContext } from "@/app/lib/server/portal";
import { PageHeader, Panel, Pill, Table, Empty, fmtDate } from "@/app/components/app/ui";
import { formatMoney, fromCents, toCents } from "@/app/lib/platform/money";

export const metadata = { title: "Invoices" };

export default async function Invoices() {
  const { customer } = await portalContext("/portal/invoices");
  const rows = await db.invoice.findMany({ where: { customerId: customer.id, status: { not: "DRAFT" } }, orderBy: { issuedAt: "desc" } });
  return (
    <>
      <PageHeader title="Invoices" crumbs={[{ label: "Portal", href: "/portal" }, { label: "Invoices" }]} />
      <Panel pad={false}>
        <Table caption="Invoices" rows={rows} empty={<Empty title="No invoices yet" />}
          columns={[
            { key: "number", label: "Number", render: (r) => <Link className="font-semibold text-brand-blue" href={`/portal/invoices/${r.id}`}>{r.number}{r.isCreditNote ? " (credit note)" : ""}</Link> },
            { key: "issuedAt", label: "Issued", render: (r) => fmtDate(r.issuedAt) },
            { key: "dueDate", label: "Due", render: (r) => fmtDate(r.dueDate) },
            { key: "total", label: "Total", className: "text-right tabular-nums", render: (r) => formatMoney(r.total.toString(), r.currency) },
            { key: "bal", label: "Balance", className: "text-right tabular-nums", render: (r) => formatMoney(fromCents(toCents(r.total.toString()) - toCents(r.amountPaid.toString())), r.currency) },
            { key: "status", label: "Status", render: (r) => <Pill status={r.status} /> },
          ]} />
      </Panel>
    </>
  );
}
