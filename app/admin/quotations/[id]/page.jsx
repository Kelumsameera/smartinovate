import { notFound } from "next/navigation";
import Link from "next/link";
import { FileDown } from "lucide-react";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { can } from "@/app/lib/platform/rbac";
import { computeTotals } from "@/app/lib/platform/money";
import { PageHeader, Panel, Pill, fmtDate, fmtDateTime } from "@/app/components/app/ui";
import LineItems from "@/app/components/app/LineItems";
import QuotationForm from "../QuotationForm";
import { sendQuotationAction, invoiceFromQuotationAction } from "@/app/lib/server/actions/admin";

export const metadata = { title: "Quotation" };

export default async function Quotation({ params }) {
  const user = await requirePage("finance.read", "/admin/quotations");
  const { id } = await params;
  const q = await db.quotation.findUnique({ where: { id }, include: { items: { orderBy: { sort: "asc" } }, customer: true, project: true, invoices: true } });
  if (!q) notFound();
  const w = can(user, "finance.write");
  const editable = w && ["DRAFT", "REVISION_REQUESTED"].includes(q.status);
  const [customers, projects] = editable ? await Promise.all([db.customer.findMany({ where: { deletedAt: null } }), db.project.findMany({ where: { deletedAt: null }, include: { customer: true } })]) : [[], []];
  const t = q.items.length ? computeTotals(q.items.map((i) => ({ quantity: i.quantity.toString(), unitPrice: i.unitPrice.toString() })), { discount: q.discount.toString(), taxRate: q.taxRate.toString() }) : null;
  const audit = await db.auditLog.findMany({ where: { entity: "Quotation", entityId: id }, orderBy: { createdAt: "desc" }, include: { actor: { select: { name: true } } } });

  return (
    <>
      <PageHeader title={`${q.number} · ${q.title}`} description={q.customer.companyName || q.customer.contactName} crumbs={[{ label: "Admin", href: "/admin" }, { label: "Quotations", href: "/admin/quotations" }, { label: q.number }]}
        actions={<><Pill status={q.status} /><a href={`/api/pdf/quotation/${q.id}`} className="btn btn-sm btn-secondary"><FileDown className="size-4" aria-hidden="true" />PDF</a>
          {w && q.status === "DRAFT" && q.items.length > 0 && <form action={sendQuotationAction}><input type="hidden" name="id" value={q.id} /><button className="btn btn-sm btn-primary">Send to customer</button></form>}
          {w && q.status === "ACCEPTED" && !q.invoices.some((i) => !i.isCreditNote) && <form action={invoiceFromQuotationAction} className="flex items-center gap-2"><input type="hidden" name="id" value={q.id} /><label htmlFor="dd" className="sr-only">Days until due</label><select id="dd" name="dueDays" defaultValue="14" className="app-input h-9 w-auto"><option value="0">Due on receipt</option><option value="7">Net 7</option><option value="14">Net 14</option><option value="30">Net 30</option></select><button className="btn btn-sm btn-primary">Create invoice</button></form>}
        </>} />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title={editable ? "Edit quotation" : "Items"}>
          {editable ? <QuotationForm q={q} customers={customers} projects={projects} /> : t ? <LineItems doc={q} tax={t.tax} /> : <p className="text-sm text-slate-500">No items.</p>}
        </Panel>
        <div className="space-y-6">
          <Panel title="Status">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Created</dt><dd>{fmtDate(q.createdAt)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Valid until</dt><dd>{fmtDate(q.validUntil)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Customer decision</dt><dd>{q.decidedAt ? fmtDateTime(q.decidedAt) : "—"}</dd></div>
              {q.project && <div className="flex justify-between"><dt className="text-slate-500">Project</dt><dd><Link className="text-brand-blue" href={`/admin/projects/${q.projectId}`}>{q.project.name}</Link></dd></div>}
            </dl>
            {q.decisionNote && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm dark:bg-amber-500/10"><span className="font-semibold">Customer note:</span> {q.decisionNote}</p>}
            {q.status === "SENT" && <p className="mt-3 text-xs text-slate-500">Waiting for the customer to accept, decline or ask for a revision in the portal.</p>}
            {q.invoices.length > 0 && <ul className="mt-3 space-y-1 text-sm">{q.invoices.map((i) => <li key={i.id}><Link className="font-semibold text-brand-blue" href={`/admin/invoices/${i.id}`}>{i.number}</Link> <Pill status={i.status} /></li>)}</ul>}
          </Panel>
          <Panel title="History">
            <ul className="space-y-2 text-sm">{audit.map((a) => <li key={a.id} className="flex justify-between gap-2"><span>{a.actor?.name || "System"}: {a.action.replace(/[._]/g, " ")}</span><span className="shrink-0 text-xs text-slate-500">{fmtDateTime(a.createdAt)}</span></li>)}</ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
