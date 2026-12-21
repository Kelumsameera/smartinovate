import { notFound } from "next/navigation";
import { Paperclip } from "lucide-react";
import { db } from "@/app/lib/server/db";
import { portalContext } from "@/app/lib/server/portal";
import { PageHeader, Panel, Pill, Field, fmtDateTime } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import { replyTicketAction } from "@/app/lib/server/actions/portal";

export const metadata = { title: "Support ticket" };

export default async function Ticket({ params }) {
  const { id } = await params;
  const { user, customer } = await portalContext(`/portal/tickets/${id}`);
  const t = await db.supportTicket.findFirst({
    where: { id, customerId: customer.id },
    include: { messages: { where: { internal: false }, orderBy: { createdAt: "asc" } }, documents: { where: { customerVisible: true } }, project: { select: { name: true } } },
  });
  if (!t) notFound();
  const authors = await db.user.findMany({ where: { id: { in: [...new Set(t.messages.map((m) => m.authorId))] } }, select: { id: true, name: true } });
  const name = (id) => authors.find((a) => a.id === id)?.name || "SmartInnovate";
  return (
    <>
      <PageHeader title={t.subject} description={`${t.number}${t.project ? ` · ${t.project.name}` : ""}`} crumbs={[{ label: "Portal", href: "/portal" }, { label: "Support", href: "/portal/tickets" }, { label: t.number }]} actions={<><Pill status={t.priority} /><Pill status={t.status} /></>} />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Conversation">
          <ol className="space-y-4">
            {t.messages.map((m) => (
              <li key={m.id} className={`max-w-[85%] rounded-2xl p-4 text-sm ${m.authorId === user.id ? "ml-auto bg-brand-blue text-white" : "bg-black/[0.04] dark:bg-white/[0.06]"}`}>
                <p className={`mb-1 text-xs ${m.authorId === user.id ? "text-white/75" : "text-slate-500"}`}>{m.authorId === user.id ? "You" : `${name(m.authorId)} · SmartInnovate`} · {fmtDateTime(m.createdAt)}</p>
                <p className="whitespace-pre-line">{m.body}</p>
              </li>
            ))}
          </ol>
          {t.status !== "CLOSED" && (
            <div className="mt-6 border-t border-black/5 pt-5 dark:border-white/10">
              <ActionForm action={replyTicketAction} submit="Send reply" reset multipart>
                <input type="hidden" name="id" value={t.id} />
                <Field label="Your reply" name="body" required rows={4} maxLength={5000} />
                <Field label="Attachments" name="files" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.zip" />
              </ActionForm>
            </div>
          )}
        </Panel>
        <Panel title="Files">
          {t.documents.length ? <ul className="space-y-2">{t.documents.map((d) => <li key={d.id}><a href={`/api/files/${d.id}`} className="flex items-center gap-2 text-sm text-brand-blue hover:underline"><Paperclip className="size-4" aria-hidden="true" />{d.filename}</a></li>)}</ul> : <p className="text-sm text-slate-500">No files attached.</p>}
        </Panel>
      </div>
    </>
  );
}
