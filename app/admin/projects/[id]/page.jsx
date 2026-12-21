import { notFound } from "next/navigation";
import Link from "next/link";
import { FileDown, Lock, Eye, Trash2 } from "lucide-react";
import { db } from "@/app/lib/server/db";
import { requirePage, staffProjectFilter, employeeFor } from "@/app/lib/server/session";
import { can } from "@/app/lib/platform/rbac";
import { formatMoney } from "@/app/lib/platform/money";
import { PageHeader, Panel, Pill, Field, Progress, Empty, fmtDate, fmtDateTime, label } from "@/app/components/app/ui";
import ActionForm, { ConfirmButton } from "@/app/components/app/ActionForm";
import { updateProjectAction, memberAction, milestoneAction, taskAction, projectUpdateAction, projectFileAction } from "@/app/lib/server/actions/admin";

export const metadata = { title: "Project" };
const STATUSES = ["DRAFT", "PLANNING", "DESIGN", "DEVELOPMENT", "TESTING", "CLIENT_REVIEW", "DEPLOYMENT", "COMPLETED", "ON_HOLD", "CANCELLED"];
const COLS = ["TODO", "IN_PROGRESS", "REVIEW", "DONE"];
const iso = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");

export default async function Project({ params }) {
  const user = await requirePage(["projects.read.all", "projects.read.assigned"], "/admin/projects");
  const { id } = await params;
  const scope = await staffProjectFilter(user);
  const p = await db.project.findFirst({
    where: { id, deletedAt: null, ...scope },
    include: {
      customer: true,
      members: { include: { employee: { include: { user: { select: { name: true } } } } } },
      milestones: { orderBy: { sort: "asc" } },
      tasks: { orderBy: [{ priority: "desc" }, { createdAt: "asc" }], include: { assignee: { include: { user: { select: { name: true } } } }, _count: { select: { comments: true } } } },
      updates: { orderBy: { createdAt: "desc" }, take: 30 },
      documents: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!p) notFound();
  const me = await employeeFor(user);
  const isMember = me && p.members.some((m) => m.employeeId === me.id);
  const manage = can(user, "projects.write") || (can(user, "projects.manage.assigned") && isMember);
  const staff = manage ? await db.employee.findMany({ where: { active: true }, include: { user: { select: { name: true } } } }) : [];
  const authorIds = [...new Set(p.updates.map((u) => u.authorId))];
  const authors = await db.user.findMany({ where: { id: { in: authorIds } }, select: { id: true, name: true } });
  const who = (uid) => authors.find((a) => a.id === uid)?.name || "Staff";
  const history = await db.auditLog.findMany({ where: { entity: "Project", entityId: id }, orderBy: { createdAt: "desc" }, take: 15, include: { actor: { select: { name: true } } } });

  return (
    <>
      <PageHeader title={p.name} description={`${p.code} · ${p.customer.companyName || p.customer.contactName}`} crumbs={[{ label: "Admin", href: "/admin" }, { label: "Projects", href: "/admin/projects" }, { label: p.name }]}
        actions={<><Pill status={p.status} /><Pill status={p.priority} />{can(user, "customers.read") && <Link href={`/admin/customers/${p.customerId}`} className="btn btn-sm btn-secondary">Customer</Link>}</>} />

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-6">
          <Panel title="Overview">
            <Progress value={p.progress} />
            {manage ? (
              <div className="mt-5">
                <ActionForm action={updateProjectAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Field label="Name" name="name" defaultValue={p.name} required maxLength={140} />
                    <Field label="Status" name="status" defaultValue={p.status} options={STATUSES} />
                    <Field label="Priority" name="priority" defaultValue={p.priority} options={["LOW", "MEDIUM", "HIGH", "URGENT"]} />
                    <Field label="Progress (%)" name="progress" type="number" min={0} max={100} defaultValue={p.progress} />
                    <Field label="Start date" name="startDate" type="date" defaultValue={iso(p.startDate)} />
                    <Field label="Due date" name="dueDate" type="date" defaultValue={iso(p.dueDate)} />
                    <Field label="Category" name="category" defaultValue={p.category} maxLength={80} />
                    <Field label="Demo link (https)" name="demoUrl" type="url" defaultValue={p.demoUrl} />
                  </div>
                  <Field label="Description (shown to the customer)" name="description" rows={3} defaultValue={p.description} />
                </ActionForm>
              </div>
            ) : (
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3"><div><dt className="text-slate-500">Start</dt><dd>{fmtDate(p.startDate)}</dd></div><div><dt className="text-slate-500">Due</dt><dd>{fmtDate(p.dueDate)}</dd></div><div><dt className="text-slate-500">Category</dt><dd>{p.category || "—"}</dd></div></dl>
            )}
            {can(user, "finance.read") && p.budget && <p className="mt-4 text-sm text-slate-500">Budget: <span className="font-semibold text-ink dark:text-white">{formatMoney(p.budget.toString(), p.currency)}</span></p>}
          </Panel>

          <Panel title="Task board">
            <div id="tasks" className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
              {COLS.map((col) => {
                const list = p.tasks.filter((t) => t.status === col);
                return (
                  <section key={col} aria-label={label(col)} className="rounded-2xl bg-black/[0.03] p-3 dark:bg-white/[0.03]">
                    <h3 className="mb-3 flex items-center justify-between text-xs font-semibold tracking-wide text-slate-500 uppercase">{label(col)}<span className="rounded-full bg-black/5 px-2 py-0.5 dark:bg-white/10">{list.length}</span></h3>
                    <ul className="space-y-2">
                      {list.map((t) => {
                        const canMove = manage || (me && t.assigneeId === me.id && can(user, "tasks.update.assigned"));
                        return (
                          <li key={t.id} className="rounded-xl border border-black/5 bg-white p-3 text-sm shadow-sm dark:border-white/10 dark:bg-white/[0.06]">
                            <p className="font-medium">{t.title}</p>
                            <p className="mt-1 text-xs text-slate-500">{t.assignee?.user.name || "Unassigned"}{t.dueDate ? ` · due ${fmtDate(t.dueDate)}` : ""}</p>
                            <div className="mt-2 flex items-center justify-between gap-2"><Pill status={t.priority} />
                              {canMove && (
                                <form action={taskAction} className="flex items-center gap-1">
                                  <input type="hidden" name="op" value="status" /><input type="hidden" name="id" value={t.id} />
                                  <label htmlFor={`ts-${t.id}`} className="sr-only">Move task</label>
                                  <select id={`ts-${t.id}`} name="status" defaultValue={t.status} className="h-8 rounded-lg border border-black/10 bg-transparent px-1 text-xs dark:border-white/10">{COLS.map((c) => <option key={c} value={c}>{label(c)}</option>)}</select>
                                  <button className="rounded-lg px-2 py-1 text-xs font-semibold text-brand-blue hover:bg-brand-blue/10">Move</button>
                                </form>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
            {manage && (
              <details className="mt-5">
                <summary className="cursor-pointer text-sm font-semibold text-brand-blue">Add a task</summary>
                <form action={taskAction} className="mt-3 grid gap-3 sm:grid-cols-2">
                  <input type="hidden" name="op" value="create" /><input type="hidden" name="projectId" value={p.id} />
                  <Field label="Title" name="title" required maxLength={160} />
                  <Field label="Assignee" name="assigneeId" options={[{ value: "", label: "Unassigned" }, ...p.members.map((m) => ({ value: m.employeeId, label: m.employee.user.name }))]} />
                  <Field label="Priority" name="priority" defaultValue="MEDIUM" options={["LOW", "MEDIUM", "HIGH", "URGENT"]} />
                  <Field label="Due date" name="dueDate" type="date" />
                  <div className="sm:col-span-2"><Field label="Description" name="description" rows={2} /></div>
                  <div><button className="btn btn-sm btn-primary">Add task</button></div>
                </form>
              </details>
            )}
          </Panel>

          <Panel title="Updates and internal notes">
            {manage && (
              <ActionForm action={projectUpdateAction} submit="Post" reset>
                <input type="hidden" name="projectId" value={p.id} />
                <Field label="Message" name="body" rows={3} required />
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="customerVisible" className="size-4 accent-brand-blue" /> Share with the customer (otherwise an internal note)</label>
              </ActionForm>
            )}
            <ol className="mt-5 space-y-4">
              {p.updates.map((u) => (
                <li key={u.id} className={`rounded-2xl p-4 text-sm ${u.customerVisible ? "bg-sky-50 dark:bg-sky-500/10" : "bg-amber-50 dark:bg-amber-500/10"}`}>
                  <p className="mb-1 flex items-center gap-2 text-xs text-slate-500">{u.customerVisible ? <Eye className="size-3.5" aria-hidden="true" /> : <Lock className="size-3.5" aria-hidden="true" />}{u.customerVisible ? "Customer-visible" : "Internal"} · {who(u.authorId)} · {fmtDateTime(u.createdAt)}</p>
                  <p className="whitespace-pre-line">{u.body}</p>
                </li>
              ))}
              {!p.updates.length && <Empty title="No updates yet" />}
            </ol>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Team">
            <ul className="space-y-2 text-sm">
              {p.members.map((m) => (
                <li key={m.employeeId} className="flex items-center justify-between gap-2">
                  <span><span className="font-medium">{m.employee.user.name}</span> <span className="text-xs text-slate-500">{label(m.role)}</span></span>
                  {manage && <form action={memberAction}><input type="hidden" name="op" value="remove" /><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="employeeId" value={m.employeeId} /><button className="rounded-full p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${m.employee.user.name}`}><Trash2 className="size-4" aria-hidden="true" /></button></form>}
                </li>
              ))}
              {!p.members.length && <li className="text-slate-500">No team members yet.</li>}
            </ul>
            {manage && (
              <form action={memberAction} className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
                <input type="hidden" name="op" value="add" /><input type="hidden" name="projectId" value={p.id} />
                <label htmlFor="m-emp" className="sr-only">Employee</label>
                <select id="m-emp" name="employeeId" className="app-input" required>{staff.map((s) => <option key={s.id} value={s.id}>{s.user.name} ({s.jobTitle})</option>)}</select>
                <label htmlFor="m-role" className="sr-only">Role</label>
                <select id="m-role" name="role" className="app-input"><option value="DEVELOPER">Developer</option><option value="PROJECT_MANAGER">Project manager</option><option value="CONTACT">Customer contact</option></select>
                <button className="btn btn-sm btn-secondary">Add</button>
              </form>
            )}
          </Panel>

          <Panel title="Milestones">
            <ul className="space-y-2">
              {p.milestones.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-2 text-sm">
                  <span><span className="font-medium">{m.title}</span><span className="block text-xs text-slate-500">Due {fmtDate(m.dueDate)}</span></span>
                  {manage ? (
                    <form action={milestoneAction} className="flex items-center gap-1">
                      <input type="hidden" name="op" value="status" /><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="id" value={m.id} />
                      <label htmlFor={`ms-${m.id}`} className="sr-only">Milestone status</label>
                      <select id={`ms-${m.id}`} name="status" defaultValue={m.status} className="h-8 rounded-lg border border-black/10 bg-transparent px-1 text-xs dark:border-white/10"><option value="PENDING">Pending</option><option value="IN_PROGRESS">In progress</option><option value="DONE">Done</option></select>
                      <button className="rounded-lg px-2 py-1 text-xs font-semibold text-brand-blue hover:bg-brand-blue/10">Save</button>
                    </form>
                  ) : <Pill status={m.status} />}
                </li>
              ))}
              {!p.milestones.length && <li className="text-sm text-slate-500">No milestones yet.</li>}
            </ul>
            {manage && (
              <form action={milestoneAction} className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
                <input type="hidden" name="op" value="create" /><input type="hidden" name="projectId" value={p.id} />
                <label htmlFor="ms-title" className="sr-only">Milestone</label><input id="ms-title" name="title" required maxLength={140} placeholder="New milestone" className="app-input" />
                <label htmlFor="ms-due" className="sr-only">Due date</label><input id="ms-due" name="dueDate" type="date" className="app-input" />
                <button className="btn btn-sm btn-secondary">Add</button>
              </form>
            )}
          </Panel>

          <Panel title="Files">
            <ul className="space-y-2">
              {p.documents.map((d) => (
                <li key={d.id}><a href={`/api/files/${d.id}`} className="flex items-center gap-2 text-sm hover:text-brand-blue"><FileDown className="size-4 shrink-0 text-brand-blue" aria-hidden="true" /><span className="min-w-0 flex-1 truncate">{d.filename}</span><Pill tone={d.customerVisible ? "blue" : "amber"}>{d.customerVisible ? "Shared" : "Internal"}</Pill></a></li>
              ))}
              {!p.documents.length && <li className="text-sm text-slate-500">No files yet.</li>}
            </ul>
            {manage && (
              <div className="mt-4">
                <ActionForm action={projectFileAction} submit="Upload" reset multipart>
                  <input type="hidden" name="projectId" value={p.id} />
                  <Field label="Files" name="files" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.zip" required />
                  <Field label="Visibility" name="kind" defaultValue="INTERNAL" options={[{ value: "INTERNAL", label: "Internal (staff only)" }, { value: "DELIVERABLE", label: "Deliverable (customer can download)" }]} />
                </ActionForm>
              </div>
            )}
          </Panel>

          <Panel title="Activity history">
            <ul className="space-y-2 text-sm">{history.map((a) => <li key={a.id} className="flex justify-between gap-2"><span>{a.actor?.name || "System"}: {a.action.replace(/[._]/g, " ")}</span><span className="shrink-0 text-xs text-slate-500">{fmtDateTime(a.createdAt)}</span></li>)}</ul>
            {!history.length && <p className="text-sm text-slate-500">No recorded changes yet.</p>}
          </Panel>
          {manage && can(user, "projects.write") && p.tasks.length > 0 && (
            <details className="text-sm"><summary className="cursor-pointer text-slate-500">Delete a task</summary>
              <ul className="mt-2 space-y-1">{p.tasks.map((t) => <li key={t.id}><form action={taskAction} className="flex items-center justify-between gap-2"><input type="hidden" name="op" value="delete" /><input type="hidden" name="id" value={t.id} /><span className="truncate">{t.title}</span><ConfirmButton message={`Delete task "${t.title}"?`} className="text-xs font-semibold text-red-600">Delete</ConfirmButton></form></li>)}</ul>
            </details>
          )}
        </div>
      </div>
    </>
  );
}
