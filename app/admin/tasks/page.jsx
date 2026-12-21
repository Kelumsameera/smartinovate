import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage, staffProjectFilter, employeeFor } from "@/app/lib/server/session";
import { listParams, pages, keep, contains } from "@/app/lib/server/list";
import { PageHeader, Panel, Pill, Table, Pagination, Filters, Empty, fmtDate } from "@/app/components/app/ui";

export const metadata = { title: "Tasks" };
const STATUSES = ["TODO", "IN_PROGRESS", "REVIEW", "DONE"];

export default async function Tasks({ searchParams }) {
  const user = await requirePage(["projects.read.all", "projects.read.assigned", "tasks.update.assigned"], "/admin/tasks");
  const sp = await searchParams;
  const { page, take, skip, q, sort, orderBy } = listParams(sp, { title: "title", due: "dueDate", status: "status" }, "updatedAt");
  const emp = await employeeFor(user);
  const scope = await staffProjectFilter(user);
  const mine = sp.mine === "1";
  const where = {
    project: { deletedAt: null, ...scope },
    ...(mine && emp ? { assigneeId: emp.id } : {}),
    ...(STATUSES.includes(sp.status) ? { status: sp.status } : {}),
    ...(q ? { title: contains(q) } : {}),
  };
  const [rows, total] = await Promise.all([db.task.findMany({ where, orderBy, take, skip, include: { project: { select: { id: true, name: true } }, assignee: { include: { user: { select: { name: true } } } } } }), db.task.count({ where })]);
  const kept = keep(sp, ["q", "status", "mine", "sort", "dir"]);
  return (
    <>
      <PageHeader title="Tasks" crumbs={[{ label: "Admin", href: "/admin" }, { label: "Tasks" }]} actions={emp && <Link href={sp.mine === "1" ? "/admin/tasks" : "/admin/tasks?mine=1"} className="btn btn-sm btn-secondary">{sp.mine === "1" ? "All visible tasks" : "Only my tasks"}</Link>} />
      <Panel pad={false}>
        <Filters q={q} selects={[{ name: "status", label: "Status", value: sp.status, options: STATUSES }]}>{sp.mine && <input type="hidden" name="mine" value="1" />}</Filters>
        <Table caption="Tasks" rows={rows} sort={sort} baseQuery={kept} empty={<Empty title="No tasks" />} columns={[
          { key: "title", label: "Task", sort: "title", render: (t) => <Link className="font-semibold text-brand-blue" href={`/admin/projects/${t.project.id}#tasks`}>{t.title}</Link> },
          { key: "project", label: "Project", render: (t) => t.project.name },
          { key: "assignee", label: "Assignee", render: (t) => t.assignee?.user.name || "Unassigned" },
          { key: "priority", label: "Priority", render: (t) => <Pill status={t.priority} /> },
          { key: "status", label: "Status", sort: "status", render: (t) => <Pill status={t.status} /> },
          { key: "due", label: "Due", sort: "due", render: (t) => fmtDate(t.dueDate) },
        ]} />
        <Pagination page={page} pages={pages(total, take)} query={kept} />
      </Panel>
    </>
  );
}
