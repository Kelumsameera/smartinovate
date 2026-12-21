import { notFound } from "next/navigation";
import Link from "next/link";
import { Paperclip, Lock } from "lucide-react";
import { db } from "@/app/lib/server/db";
import { requirePage, employeeFor } from "@/app/lib/server/session";
import { can } from "@/app/lib/platform/rbac";
import { PageHeader, Panel, Pill, Field, fmtDateTime } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import PrivateDraft from "@/app/components/app/PrivateDraft";
import { staffReplyAction, assignTicketAction } from "@/app/lib/server/actions/admin";

export const metadata = { title: "Ticket" };

export default async function Ticket({ params }) {
  const user = await requirePage(["tickets.read.all", "tickets.read.assigned"], "/admin/tickets");
  const { id } = await params;
  const emp = await employeeFor(user);
  const t = await db.supportTicket.findFirst({
    where: { id, ...(can(user, "tickets.read.all") ? {} : { assigneeId: emp?.id || "__none__" }) },
    include: { customer: true, project: true, messages: { orderBy: { createdAt: "asc" } }, documents: true },
  });
  if (!t) notFound();
  const authors = await db.user.findMany({ where: { id: { in: [...new Set(t.messages.map((m) => m.authorId))] } }, select: { id: true, name: true } });
  const name = (uid) => authors.find((a) => a.id === uid)?.name || "Unknown";
  const staff = can(user, "tickets.read.all") ? await db.employee.findMany({ where: { active: true, user: { roles: { some: { role: { permissions: { some: { permission: { key: "tickets.reply" } } } } } } } }, include: { user: { select: { name: true } } } }) : [];
  return (
    <>
      <PageHeader title={t.subject} description={`${t.number} · ${t.customer.companyName || t.customer.contactName}${t.project ? ` · ${t.project.name}` : ""}`} crumbs={[{ label: "Admin", href: "/admin" }, { label: "Tickets", href: "/admin/tickets" }, { label: t.number }]} actions={<><Pill status={t.priority} /><Pill status={t.status} /></>} />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Conversation">
          <ol className="space-y-4">
            {t.messages.map((m) => (
              <li key={m.id} className={`max-w-[88%] rounded-2xl p-4 text-sm ${m.internal ? "ml-auto bg-amber-50 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:ring-amber-500/20" : m.fromStaff ? "ml-auto bg-sky-50 dark:bg-sky-500/10" : "bg-black/[0.04] dark:bg-white/[0.06]"}`}>
                <p className="mb-1 flex items-center gap-1 text-xs text-slate-500">{m.internal && <Lock className="size-3" aria-hidden="true" />}{name(m.authorId)}{m.internal ? " · internal note" : m.fromStaff ? " · staff" : " · customer"} · {fmtDateTime(m.createdAt)}</p>
                <p className="whitespace-pre-line">{m.body}</p>
              </li>
            ))}
          </ol>
          {can(user, "tickets.reply") && (
            <div className="mt-6 border-t border-black/5 pt-5 dark:border-white/10">
              {process.env.OLLAMA_BASE_URL && <div className="mb-4"><PrivateDraft ticketId={t.id} /></div>}
              <ActionForm action={staffReplyAction} submit="Send" reset multipart>
                <input type="hidden" name="id" value={t.id} />
                <Field label="Reply" name="body" rows={4} required />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Set status" name="status" defaultValue={t.status === "OPEN" ? "IN_PROGRESS" : t.status} options={["OPEN", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED"]} />
                  <Field label="Attachments" name="files" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.zip" />
                </div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="internal" className="size-4 accent-amber-500" />Internal note (not visible to the customer)</label>
              </ActionForm>
            </div>
          )}
        </Panel>
        <div className="space-y-6">
          {can(user, "tickets.read.all") && (
            <Panel title="Assignment">
              <form action={assignTicketAction} className="flex gap-2">
                <input type="hidden" name="id" value={t.id} />
                <label htmlFor="asg" className="sr-only">Assignee</label>
                <select id="asg" name="assigneeId" defaultValue={t.assigneeId || ""} className="app-input"><option value="">Unassigned</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.user.name}</option>)}</select>
                <button className="btn btn-sm btn-secondary">Assign</button>
              </form>
            </Panel>
          )}
          <Panel title="Customer">
            <p className="text-sm font-semibold">{t.customer.contactName}</p>
            <p className="text-sm text-slate-500">{t.customer.email}{t.customer.phone ? ` · ${t.customer.phone}` : ""}</p>
            {can(user, "customers.read") && <Link className="mt-2 inline-block text-sm font-semibold text-brand-blue" href={`/admin/customers/${t.customerId}`}>Open customer</Link>}
          </Panel>
          <Panel title="Files">
            {t.documents.length ? <ul className="space-y-2">{t.documents.map((d) => <li key={d.id}><a href={`/api/files/${d.id}`} className="flex items-center gap-2 text-sm text-brand-blue hover:underline"><Paperclip className="size-4" aria-hidden="true" />{d.filename}{!d.customerVisible && <Pill tone="amber">Internal</Pill>}</a></li>)}</ul> : <p className="text-sm text-slate-500">No files.</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}
