import { notFound } from "next/navigation";
import { FileDown } from "lucide-react";
import { db } from "@/app/lib/server/db";
import { portalContext } from "@/app/lib/server/portal";
import { PageHeader, Panel, Pill, Table, fmtDate } from "@/app/components/app/ui";
import LineItems from "@/app/components/app/LineItems";
import { computeTotals, formatMoney, fromCents, toCents } from "@/app/lib/platform/money";

export const metadata = { title: "Invoice" };

export default async function Invoice({ params }) {
  const { id } = await params;
  const { customer } = await portalContext(`/portal/invoices/${id}`);
  const inv = await db.invoice.findFirst({ where: { id, customerId: customer.id, status: { not: "DRAFT" } }, include: { items: { orderBy: { sort: "asc" } }, payments: { include: { receipt: true }, orderBy: { receivedAt: "desc" } } } });
  if (!inv) notFound();
  const t = computeTotals(inv.items.map((i) => ({ quantity: i.quantity.toString(), unitPrice: i.unitPrice.toString() })), { discount: inv.discount.toString(), taxRate: inv.taxRate.toString() });
  const balance = fromCents(toCents(inv.total.toString()) - toCents(inv.amountPaid.toString()));
  return (
    <>
      <PageHeader title={`Invoice ${inv.number}`} crumbs={[{ label: "Portal", href: "/portal" }, { label: "Invoices", href: "/portal/invoices" }, { label: inv.number }]}
        actions={<><Pill status={inv.status} /><a href={`/api/pdf/invoice/${inv.id}`} className="btn btn-sm btn-secondary"><FileDown className="size-4" aria-hidden="true" />Download PDF</a></>} />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Items"><LineItems doc={inv} tax={t.tax} /></Panel>
        <div className="space-y-6">
          <Panel title="Payment status">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Issued</dt><dd>{fmtDate(inv.issuedAt)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Due date</dt><dd>{fmtDate(inv.dueDate)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Paid</dt><dd className="tabular-nums">{formatMoney(inv.amountPaid.toString(), inv.currency)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Balance due</dt><dd className="tabular-nums">{formatMoney(balance, inv.currency)}</dd></div>
            </dl>
            <p className="mt-4 text-xs text-slate-500">Payments are confirmed by our finance team once received. Online card payment is not enabled yet.</p>
          </Panel>
          <Panel title="Payments and receipts" pad={false}>
            <Table caption="Payments" rows={inv.payments} empty={<p className="p-5 text-sm text-slate-500">No payments recorded yet.</p>}
              columns={[{ key: "receivedAt", label: "Date", render: (p) => fmtDate(p.receivedAt) }, { key: "amount", label: "Amount", render: (p) => formatMoney(p.amount.toString(), inv.currency) }, { key: "r", label: "Receipt", render: (p) => p.receipt ? <a className="font-semibold text-brand-blue" href={`/api/pdf/receipt/${p.receipt.id}`}>{p.receipt.number}</a> : "—" }]} />
          </Panel>
        </div>
      </div>
    </>
  );
}
