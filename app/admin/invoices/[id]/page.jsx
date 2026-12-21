import { notFound } from "next/navigation";
import Link from "next/link";
import { FileDown } from "lucide-react";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { can } from "@/app/lib/platform/rbac";
import { computeTotals, formatMoney, fromCents, toCents } from "@/app/lib/platform/money";
import { PageHeader, Panel, Pill, Field, Table, fmtDate } from "@/app/components/app/ui";
import LineItems from "@/app/components/app/LineItems";
import ActionForm, { ConfirmButton } from "@/app/components/app/ActionForm";
import { recordPaymentAction, voidInvoiceAction } from "@/app/lib/server/actions/admin";

export const metadata = { title: "Invoice" };

export default async function Invoice({ params }) {
  const user = await requirePage("finance.read", "/admin/invoices");
  const { id } = await params;
  const inv = await db.invoice.findUnique({ where: { id }, include: { items: { orderBy: { sort: "asc" } }, customer: true, quotation: true, payments: { include: { receipt: true }, orderBy: { receivedAt: "desc" } } } });
  if (!inv) notFound();
  const t = computeTotals(inv.items.map((i) => ({ quantity: i.quantity.toString(), unitPrice: i.unitPrice.toString() })), { discount: inv.discount.toString(), taxRate: inv.taxRate.toString() });
  const balance = fromCents(toCents(inv.total.toString()) - toCents(inv.amountPaid.toString()));
  const w = can(user, "finance.write");
  const payable = w && !inv.isCreditNote && ["ISSUED", "PARTIALLY_PAID"].includes(inv.status);
  return (
    <>
      <PageHeader title={`${inv.isCreditNote ? "Credit note" : "Invoice"} ${inv.number}`} description={inv.customer.companyName || inv.customer.contactName} crumbs={[{ label: "Admin", href: "/admin" }, { label: "Invoices", href: "/admin/invoices" }, { label: inv.number }]}
        actions={<><Pill status={inv.status} /><a href={`/api/pdf/invoice/${inv.id}`} className="btn btn-sm btn-secondary"><FileDown className="size-4" aria-hidden="true" />PDF</a>
          {w && !inv.isCreditNote && inv.status !== "VOID" && <form action={voidInvoiceAction}><input type="hidden" name="id" value={inv.id} /><ConfirmButton message={toCents(inv.amountPaid.toString()) > 0n ? "This invoice has payments. A credit note will be created. Continue?" : "Void this invoice?"} className="btn btn-sm btn-secondary text-red-600">{toCents(inv.amountPaid.toString()) > 0n ? "Issue credit note" : "Void"}</ConfirmButton></form>}
        </>} />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Panel title="Items"><LineItems doc={inv} tax={t.tax} /></Panel>
          <Panel title="Payment history" pad={false}>
            <Table caption="Payments" rows={inv.payments} empty={<p className="p-5 text-sm text-slate-500">No payments recorded.</p>} columns={[
              { key: "date", label: "Received", render: (p) => fmtDate(p.receivedAt) },
              { key: "amount", label: "Amount", className: "tabular-nums", render: (p) => formatMoney(p.amount.toString(), inv.currency) },
              { key: "method", label: "Method", render: (p) => p.method.replace(/_/g, " ").toLowerCase() },
              { key: "ref", label: "Reference", render: (p) => p.reference || "—" },
              { key: "receipt", label: "Receipt", render: (p) => p.receipt ? <a className="font-semibold text-brand-blue" href={`/api/pdf/receipt/${p.receipt.id}`}>{p.receipt.number}</a> : "—" },
            ]} />
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Balance">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Issued</dt><dd>{fmtDate(inv.issuedAt)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Due</dt><dd>{fmtDate(inv.dueDate)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Total</dt><dd className="tabular-nums">{formatMoney(inv.total.toString(), inv.currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Paid</dt><dd className="tabular-nums">{formatMoney(inv.amountPaid.toString(), inv.currency)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Outstanding</dt><dd className="tabular-nums">{formatMoney(balance, inv.currency)}</dd></div>
              {inv.quotation && <div className="flex justify-between"><dt className="text-slate-500">From quotation</dt><dd><Link className="text-brand-blue" href={`/admin/quotations/${inv.quotationId}`}>{inv.quotation.number}</Link></dd></div>}
            </dl>
          </Panel>
          {payable && (
            <Panel title="Record a payment">
              <ActionForm action={recordPaymentAction} submit="Record payment" reset>
                <input type="hidden" name="invoiceId" value={inv.id} />
                <Field label={`Amount (${inv.currency})`} name="amount" required inputMode="decimal" defaultValue={balance} />
                <Field label="Method" name="method" options={["BANK_TRANSFER", "CASH", "CARD", "CHEQUE", "OTHER"]} />
                <Field label="Reference" name="reference" maxLength={120} hint="Bank reference or cheque number" />
                <Field label="Date received" name="receivedAt" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
                <p className="text-xs text-slate-500">Record only money that has actually been received. A receipt is issued automatically.</p>
              </ActionForm>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
