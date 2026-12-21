import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { PageHeader, Panel, Empty } from "@/app/components/app/ui";

export const metadata = { title: "Teams" };

/** Teams are departments; project teams are managed on each project. */
export default async function Teams() {
  await requirePage("team.read", "/admin/teams");
  const emps = await db.employee.findMany({ where: { active: true }, include: { user: { select: { name: true } }, tasks: { where: { status: { not: "DONE" } }, select: { id: true } }, projects: { include: { project: { select: { name: true, status: true } } } } } });
  const groups = emps.reduce((m, e) => { const k = e.department || "No department"; (m[k] ||= []).push(e); return m; }, {});
  return (
    <>
      <PageHeader title="Teams" description="Active staff grouped by department, with their current projects." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Teams" }]} />
      {Object.keys(groups).length ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {Object.entries(groups).map(([dept, list]) => (
            <Panel key={dept} title={`${dept} (${list.length})`}>
              <ul className="space-y-3">
                {list.map((e) => (
                  <li key={e.id} className="text-sm">
                    <p className="font-semibold">{e.user.name} <span className="font-normal text-slate-500">· {e.jobTitle}</span></p>
                    <p className="text-xs text-slate-500">{e.tasks.length} open tasks · {e.projects.filter((p) => !["COMPLETED", "CANCELLED"].includes(p.project.status)).map((p) => p.project.name).join(", ") || "No active projects"}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>
      ) : <Panel><Empty title="No active employees" /></Panel>}
    </>
  );
}
