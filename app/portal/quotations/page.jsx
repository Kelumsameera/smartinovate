import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { portalContext } from "@/app/lib/server/portal";
import { PageHeader, Panel, Pill, Table, Empty, fmtDate } from "@/app/components/app/ui";
import { formatMoney } from "@/app/lib/platform/money";

export const metadata = { title: "Quotations" };

export default async function Quotations() {
  const { customer } = await portalContext("/portal/quotations");
  const rows = await db.quotation.findMany({ where: { customerId: customer.id, status: { not: "DRAFT" } }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <PageHeader title="Quotations" crumbs={[{ label: "Portal", href: "/portal" }, { label: "Quotations" }]} />
      <Panel pad={false}>
        <Table caption="Quotations" rows={rows} empty={<Empty title="No quotations yet" text="Quotations we send you appear here for review." />}
          columns={[
            { key: "number", label: "Number", render: (r) => <Link className="font-semibold text-brand-blue" href={`/portal/quotations/${r.id}`}>{r.number}</Link> },
            { key: "title", label: "Title" },
            { key: "total", label: "Total", className: "text-right tabular-nums", render: (r) => formatMoney(r.total.toString(), r.currency) },
            { key: "validUntil", label: "Valid until", render: (r) => fmtDate(r.validUntil) },
            { key: "status", label: "Status", render: (r) => <Pill status={r.status} /> },
          ]} />
      </Panel>
    </>
  );
}
