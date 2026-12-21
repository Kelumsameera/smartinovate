import { notFound } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Circle, CircleDot, FileDown, ExternalLink } from "lucide-react";
import { db } from "@/app/lib/server/db";
import { portalContext } from "@/app/lib/server/portal";
import { PageHeader, Panel, Pill, Progress, Empty, fmtDate, fmtDateTime } from "@/app/components/app/ui";

export const metadata = { title: "Project" };

export default async function PortalProject({ params }) {
  const { id } = await params;
  const { customer } = await portalContext(`/portal/projects/${id}`);
  // Ownership is part of the query: another customer's project id returns 404.
  const p = await db.project.findFirst({
    where: { id, customerId: customer.id, deletedAt: null, status: { not: "DRAFT" } },
    include: {
      milestones: { orderBy: { sort: "asc" } },
      updates: { where: { customerVisible: true }, orderBy: { createdAt: "desc" } },
      documents: { where: { customerVisible: true, kind: { not: "INTERNAL" } }, orderBy: { createdAt: "desc" } },
      members: { include: { employee: { include: { user: { select: { name: true, email: true } } } } } },
    },
  });
  if (!p) notFound();
  const icon = { DONE: CheckCircle2, IN_PROGRESS: CircleDot, PENDING: Circle };

  return (
    <>
      <PageHeader title={p.name} description={`${p.code} · ${p.category || "Project"}`} crumbs={[{ label: "Portal", href: "/portal" }, { label: "Projects", href: "/portal/projects" }, { label: p.name }]}
        actions={<><Pill status={p.status} />{p.demoUrl && <a href={p.demoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-secondary"><ExternalLink className="size-4" aria-hidden="true" />Open demo</a>}<Link href={`/portal/tickets/new?project=${p.id}`} className="btn btn-sm btn-primary">Get support</Link></>} />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Panel title="Overview">
            <Progress value={p.progress} />
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
              <div><dt className="text-slate-500">Start date</dt><dd className="font-semibold">{fmtDate(p.startDate)}</dd></div>
              <div><dt className="text-slate-500">Due date</dt><dd className="font-semibold">{fmtDate(p.dueDate)}</dd></div>
              <div><dt className="text-slate-500">Completed</dt><dd className="font-semibold">{fmtDate(p.completedAt)}</dd></div>
            </dl>
            {p.description && <p className="mt-5 text-sm whitespace-pre-line text-slate-600 dark:text-slate-300">{p.description}</p>}
          </Panel>
          <Panel title="Project updates">
            {p.updates.length ? (
              <ol className="relative space-y-5 border-l border-black/10 pl-5 dark:border-white/10">
                {p.updates.map((u) => (
                  <li key={u.id}><span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full bg-brand-blue" aria-hidden="true" /><p className="text-xs text-slate-500">{fmtDateTime(u.createdAt)}</p><p className="mt-1 text-sm whitespace-pre-line">{u.body}</p></li>
                ))}
              </ol>
            ) : <Empty title="No updates yet" />}
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Milestones">
            {p.milestones.length ? (
              <ul className="space-y-3">{p.milestones.map((m) => { const I = icon[m.status]; return <li key={m.id} className="flex items-start gap-3 text-sm"><I className={`mt-0.5 size-5 shrink-0 ${m.status === "DONE" ? "text-emerald-500" : m.status === "IN_PROGRESS" ? "text-brand-blue" : "text-slate-300"}`} aria-hidden="true" /><div><p className="font-medium">{m.title}</p><p className="text-xs text-slate-500">{m.status === "DONE" ? "Done" : `Due ${fmtDate(m.dueDate)}`}</p></div></li>; })}</ul>
            ) : <p className="text-sm text-slate-500">Milestones will appear once planning is complete.</p>}
          </Panel>
          <Panel title="Deliverables and documents">
            {p.documents.length ? (
              <ul className="space-y-2">{p.documents.map((d) => <li key={d.id}><a href={`/api/files/${d.id}`} className="flex items-center gap-3 rounded-xl p-2 text-sm hover:bg-black/[0.03]"><FileDown className="size-4 text-brand-blue" aria-hidden="true" /><span className="min-w-0 flex-1 truncate">{d.filename}</span><span className="text-xs text-slate-500">{fmtDate(d.createdAt)}</span></a></li>)}</ul>
            ) : <p className="text-sm text-slate-500">No documents shared yet.</p>}
          </Panel>
          <Panel title="Your project contacts">
            {p.members.filter((m) => m.role !== "DEVELOPER").length ? (
              <ul className="space-y-3 text-sm">{p.members.filter((m) => m.role !== "DEVELOPER").map((m) => <li key={m.employeeId}><p className="font-semibold">{m.employee.user.name}</p><p className="text-xs text-slate-500">{m.employee.jobTitle}</p></li>)}</ul>
            ) : <p className="text-sm text-slate-500">Your contact will be assigned shortly.</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}
