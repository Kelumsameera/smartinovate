import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage, staffProjectFilter } from "@/app/lib/server/session";
import { listParams, pages, keep, contains } from "@/app/lib/server/list";
import { can } from "@/app/lib/platform/rbac";
import { PageHeader, Panel, Pill, Table, Pagination, Filters, Empty, Progress, fmtDate } from "@/app/components/app/ui";

export const metadata = { title: "Projects" };
const STATUSES = ["DRAFT", "PLANNING", "DESIGN", "DEVELOPMENT", "TESTING", "CLIENT_REVIEW", "DEPLOYMENT", "COMPLETED", "ON_HOLD", "CANCELLED"];
const ACTIVE = ["PLANNING", "DESIGN", "DEVELOPMENT", "TESTING", "CLIENT_REVIEW", "DEPLOYMENT"];

export default async function Projects({ searchParams }) {
  const user = await requirePage(["projects.read.all", "projects.read.assigned"], "/admin/projects");
  const sp = await searchParams;
  const { page, take, skip, q, sort, orderBy } = listParams(sp, { name: "name", status: "status", due: "dueDate", progress: "progress" }, "updatedAt");
  const scope = await staffProjectFilter(user);
  const where = {
    deletedAt: null, ...scope,
    ...(STATUSES.includes(sp.status) ? { status: sp.status } : {}),
    ...(sp.overdue ? { status: { in: ACTIVE }, dueDate: { lt: new Date() } } : {}),
    ...(q ? { OR: [{ name: contains(q) }, { code: contains(q) }, { customer: { companyName: contains(q) } }] } : {}),
  };
  const [rows, total] = await Promise.all([
    db.project.findMany({ where, orderBy, take, skip, include: { customer: { select: { companyName: true, contactName: true } } } }),
    db.project.count({ where }),
  ]);
  const kept = keep(sp, ["q", "status", "overdue", "sort", "dir"]);
  return (
    <>
      <PageHeader title="Projects" description={can(user, "projects.read.all") ? undefined : "Projects you are a member of."} crumbs={[{ label: "Admin", href: "/admin" }, { label: "Projects" }]} actions={can(user, "projects.write") && <Link href="/admin/projects/new" className="btn btn-sm btn-primary">New project</Link>} />
      <Panel pad={false}>
        <Filters q={q} selects={[{ name: "status", label: "Status", value: sp.status, options: STATUSES }]} />
        <Table caption="Projects" rows={rows} sort={sort} baseQuery={kept} empty={<Empty title="No projects found" />} columns={[
          { key: "name", label: "Project", sort: "name", render: (r) => <><Link className="font-semibold text-brand-blue" href={`/admin/projects/${r.id}`}>{r.name}</Link><p className="text-xs text-slate-500">{r.code}</p></> },
          { key: "customer", label: "Customer", render: (r) => r.customer.companyName || r.customer.contactName },
          { key: "status", label: "Status", sort: "status", render: (r) => <Pill status={r.status} /> },
          { key: "priority", label: "Priority", render: (r) => <Pill status={r.priority} /> },
          { key: "progress", label: "Progress", sort: "progress", className: "w-44", render: (r) => <Progress value={r.progress} /> },
          { key: "due", label: "Due", sort: "due", render: (r) => <span className={r.dueDate && r.dueDate < new Date() && ACTIVE.includes(r.status) ? "font-semibold text-red-600" : ""}>{fmtDate(r.dueDate)}</span> },
        ]} />
        <Pagination page={page} pages={pages(total, take)} query={kept} />
      </Panel>
    </>
  );
}
