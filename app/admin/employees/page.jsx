import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { can } from "@/app/lib/platform/rbac";
import { PageHeader, Panel, Pill, Field, Table, Empty } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import { saveEmployeeAction } from "@/app/lib/server/actions/admin";

export const metadata = { title: "Employees" };

export default async function Employees() {
  const user = await requirePage("team.read", "/admin/employees");
  const rows = await db.employee.findMany({
    orderBy: [{ active: "desc" }, { department: "asc" }],
    include: {
      user: { select: { name: true, email: true, status: true, roles: { include: { role: { select: { key: true } } } } } },
      _count: { select: { projects: true } },
      tasks: { where: { status: { not: "DONE" } }, select: { id: true } },
    },
  });
  const w = can(user, "team.write");
  return (
    <>
      <PageHeader title="Employees" description="Workload counts open tasks and project memberships." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Employees" }]} />
      <Panel pad={false}>
        <Table caption="Employees" rows={rows} empty={<Empty title="No employees" />} columns={[
          { key: "name", label: "Name", render: (e) => <><p className="font-semibold">{e.user.name}</p><p className="text-xs text-slate-500">{e.user.email}</p></> },
          { key: "job", label: "Job role", render: (e) => e.jobTitle },
          { key: "dept", label: "Department", render: (e) => e.department || "—" },
          { key: "roles", label: "Access", render: (e) => <div className="flex flex-wrap gap-1">{e.user.roles.map((r) => <Pill key={r.role.key} tone="gray" status={r.role.key} />)}</div> },
          { key: "load", label: "Workload", render: (e) => `${e.tasks.length} open tasks · ${e._count.projects} projects` },
          { key: "status", label: "Status", render: (e) => <Pill status={e.active && e.user.status === "ACTIVE" ? "ACTIVE" : "SUSPENDED"}>{e.active ? (e.user.status === "ACTIVE" ? "Active" : "Suspended") : "Inactive"}</Pill> },
          ...(w ? [{ key: "edit", label: "", render: (e) => (
            <details><summary className="cursor-pointer text-sm font-semibold text-brand-blue">Edit</summary>
              <div className="mt-2 w-72"><ActionForm action={saveEmployeeAction} submit="Save" submitClass="btn btn-sm btn-primary" className="space-y-2">
                <input type="hidden" name="id" value={e.id} />
                <Field label="Job role" name="jobTitle" defaultValue={e.jobTitle} required />
                <Field label="Department" name="department" defaultValue={e.department} />
                <Field label="Phone" name="phone" defaultValue={e.phone} />
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={e.active} className="size-4 accent-brand-blue" />Active</label>
              </ActionForm></div>
            </details>
          ) }] : []),
        ]} />
      </Panel>
    </>
  );
}
