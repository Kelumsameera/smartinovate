import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { can } from "@/app/lib/platform/rbac";
import { PageHeader, Panel, Pill, Field, fmtDate, fmtDateTime } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import { updateLeadAction, convertLeadAction } from "@/app/lib/server/actions/admin";

export const metadata = { title: "Lead" };
const STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION", "WON", "LOST"];

export default async function Lead({ params }) {
  const user = await requirePage("leads.read", "/admin/leads");
  const { id } = await params;
  const lead = await db.inquiry.findUnique({ where: { id }, include: { customer: true } });
  if (!lead) notFound();
  const [staff, history, audit] = await Promise.all([
    db.employee.findMany({ where: { active: true }, include: { user: { select: { name: true } } } }),
    db.inquiry.findMany({ where: { email: lead.email, id: { not: id } }, orderBy: { createdAt: "desc" }, take: 10 }),
    db.auditLog.findMany({ where: { entity: "Inquiry", entityId: id }, orderBy: { createdAt: "desc" }, include: { actor: { select: { name: true } } } }),
  ]);
  const w = can(user, "leads.write");
  const iso = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");
  return (
    <>
      <PageHeader title={lead.name} description={`${lead.company ? `${lead.company} · ` : ""}${lead.service || "General inquiry"}`} crumbs={[{ label: "Admin", href: "/admin" }, { label: "Leads", href: "/admin/leads" }, { label: lead.name }]}
        actions={<><Pill status={lead.status} /><Pill tone="gray" status={lead.source} /></>} />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Panel title="Inquiry">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-slate-500">Email</dt><dd><a className="text-brand-blue" href={`mailto:${lead.email}`}>{lead.email}</a></dd></div>
              <div><dt className="text-slate-500">Phone</dt><dd>{lead.phone || "—"}</dd></div>
              <div><dt className="text-slate-500">Budget</dt><dd>{lead.budget || "—"}</dd></div>
              <div><dt className="text-slate-500">Timeline</dt><dd>{lead.timeline || "—"}</dd></div>
              <div><dt className="text-slate-500">Received</dt><dd>{fmtDateTime(lead.createdAt)}</dd></div>
              <div><dt className="text-slate-500">Delivered to the team via</dt><dd>{lead.deliveredVia.length ? lead.deliveredVia.join(", ") : "Stored in CRM only"}</dd></div>
            </dl>
            <p className="mt-4 rounded-2xl bg-black/[0.03] p-4 text-sm whitespace-pre-line dark:bg-white/[0.04]">{lead.message}</p>
          </Panel>
          {w && (
            <Panel title="Manage lead">
              <ActionForm action={updateLeadAction}>
                <input type="hidden" name="id" value={lead.id} />
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Status" name="status" defaultValue={lead.status} options={STATUSES} />
                  <Field label="Owner" name="assigneeId" defaultValue={lead.assigneeId || ""} options={[{ value: "", label: "Unassigned" }, ...staff.map((s) => ({ value: s.id, label: s.user.name }))]} />
                  <Field label="Follow-up date" name="followUpAt" type="date" defaultValue={iso(lead.followUpAt)} />
                </div>
                <Field label="Internal notes" name="notes" rows={5} defaultValue={lead.notes} hint="Visible to staff only." />
              </ActionForm>
            </Panel>
          )}
        </div>
        <div className="space-y-6">
          {w && (
            <Panel title="Convert">
              <p className="mb-3 text-sm text-slate-500">{lead.customer ? <>Linked customer: <Link className="font-semibold text-brand-blue" href={`/admin/customers/${lead.customer.id}`}>{lead.customer.companyName || lead.customer.contactName}</Link></> : "Creates a customer record from this lead (or links an existing one with the same email)."}</p>
              <div className="flex flex-wrap gap-2">
                {can(user, "customers.write") && <form action={convertLeadAction}><input type="hidden" name="id" value={lead.id} /><button name="to" value="customer" className="btn btn-sm btn-secondary">To customer</button></form>}
                {can(user, "projects.write") && <form action={convertLeadAction}><input type="hidden" name="id" value={lead.id} /><button name="to" value="project" className="btn btn-sm btn-secondary">To project</button></form>}
                {can(user, "finance.write") && <form action={convertLeadAction}><input type="hidden" name="id" value={lead.id} /><button name="to" value="quotation" className="btn btn-sm btn-primary">To quotation</button></form>}
              </div>
            </Panel>
          )}
          <Panel title="Inquiry history">
            {history.length ? <ul className="space-y-2 text-sm">{history.map((h) => <li key={h.id}><Link href={`/admin/leads/${h.id}`} className="flex justify-between gap-2 hover:text-brand-blue"><span>{h.service || "Inquiry"}</span><span className="text-slate-500">{fmtDate(h.createdAt)}</span></Link></li>)}</ul> : <p className="text-sm text-slate-500">No other inquiries from this email.</p>}
          </Panel>
          <Panel title="Activity">
            {audit.length ? <ul className="space-y-2 text-sm">{audit.map((a) => <li key={a.id} className="flex justify-between gap-2"><span>{a.actor?.name || "System"}: {a.action.replace(/[._]/g, " ")}</span><span className="shrink-0 text-xs text-slate-500">{fmtDateTime(a.createdAt)}</span></li>)}</ul> : <p className="text-sm text-slate-500">No changes yet.</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}
