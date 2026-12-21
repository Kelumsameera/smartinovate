import { notFound } from "next/navigation";
import { FileDown } from "lucide-react";
import { db } from "@/app/lib/server/db";
import { portalContext } from "@/app/lib/server/portal";
import { PageHeader, Panel, Pill, Field, fmtDate, fmtDateTime } from "@/app/components/app/ui";
import LineItems from "@/app/components/app/LineItems";
import ActionForm from "@/app/components/app/ActionForm";
import { decideQuotationAction } from "@/app/lib/server/actions/portal";
import { computeTotals } from "@/app/lib/platform/money";

export const metadata = { title: "Quotation" };

export default async function Quote({ params }) {
  const { id } = await params;
  const { customer } = await portalContext(`/portal/quotations/${id}`);
  const q = await db.quotation.findFirst({ where: { id, customerId: customer.id, status: { not: "DRAFT" } }, include: { items: { orderBy: { sort: "asc" } } } });
  if (!q) notFound();
  const t = computeTotals(q.items.map((i) => ({ quantity: i.quantity.toString(), unitPrice: i.unitPrice.toString() })), { discount: q.discount.toString(), taxRate: q.taxRate.toString() });
  const open = q.status === "SENT" && (!q.validUntil || q.validUntil > new Date());

  return (
    <>
      <PageHeader title={`${q.number} · ${q.title}`} crumbs={[{ label: "Portal", href: "/portal" }, { label: "Quotations", href: "/portal/quotations" }, { label: q.number }]}
        actions={<><Pill status={q.status} /><a href={`/api/pdf/quotation/${q.id}`} className="btn btn-sm btn-secondary"><FileDown className="size-4" aria-hidden="true" />Download PDF</a></>} />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Items">
          <LineItems doc={q} tax={t.tax} />
          {q.terms && <div className="mt-6 border-t border-black/5 pt-4 text-sm dark:border-white/10"><p className="font-semibold">Terms and conditions</p><p className="mt-1 whitespace-pre-line text-slate-600 dark:text-slate-300">{q.terms}</p></div>}
        </Panel>
        <div className="space-y-6">
          <Panel title="Details">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Issued</dt><dd>{fmtDate(q.createdAt)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Valid until</dt><dd>{fmtDate(q.validUntil)}</dd></div>
              {q.decidedAt && <div className="flex justify-between"><dt className="text-slate-500">Your decision</dt><dd>{fmtDateTime(q.decidedAt)}</dd></div>}
            </dl>
            {q.decisionNote && <p className="mt-3 rounded-xl bg-black/[0.03] p-3 text-sm">{q.decisionNote}</p>}
          </Panel>
          {open && (
            <Panel title="Your decision">
              <ActionForm action={decideQuotationAction} submit={null} hideOnSuccess>
                <input type="hidden" name="id" value={q.id} />
                <Field label="Note (required for a revision request)" name="note" rows={3} maxLength={2000} />
                <div className="flex flex-wrap gap-2">
                  <button name="decision" value="ACCEPTED" className="btn btn-primary btn-sm">Accept quotation</button>
                  <button name="decision" value="REVISION_REQUESTED" className="btn btn-secondary btn-sm">Request revision</button>
                  <button name="decision" value="DECLINED" className="btn btn-secondary btn-sm text-red-600">Decline</button>
                </div>
                <p className="text-xs text-slate-500">Your decision is recorded with the date and time.</p>
              </ActionForm>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
