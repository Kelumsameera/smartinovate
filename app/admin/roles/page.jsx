import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { PageHeader, Panel, label } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import { rolePermissionsAction } from "@/app/lib/server/actions/admin";

export const metadata = { title: "Roles and permissions" };

export default async function Roles() {
  await requirePage("roles.manage", "/admin/roles");
  const [roles, perms] = await Promise.all([
    db.role.findMany({ include: { permissions: { include: { permission: true } }, _count: { select: { users: true } } } }),
    db.permission.findMany({ orderBy: { key: "asc" } }),
  ]);
  const order = ["SUPER_ADMIN", "ADMIN", "PROJECT_MANAGER", "DEVELOPER", "FINANCE_MANAGER", "SUPPORT_AGENT", "CONTENT_MANAGER", "CUSTOMER"];
  roles.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  const has = (r, p) => r.permissions.some((x) => x.permission.key === p);
  return (
    <>
      <PageHeader title="Roles and permissions" description="Every page and action checks these permissions on the server. Super Admin always keeps every permission." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Roles" }]} />
      <Panel pad={false}>
        <ActionForm action={rolePermissionsAction} submit="Save permissions" className="space-y-4 p-4">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <caption className="sr-only">Permission matrix</caption>
              <thead>
                <tr className="border-b border-black/5 dark:border-white/10">
                  <th scope="col" className="px-3 py-2 text-left">Permission</th>
                  {roles.map((r) => <th key={r.id} scope="col" className="px-2 py-2 text-center text-xs">{label(r.key)}<span className="block font-normal text-slate-500">{r._count.users} users</span></th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/5">
                {perms.map((p) => (
                  <tr key={p.id}>
                    <th scope="row" className="px-3 py-2 text-left font-normal"><span className="font-mono text-xs">{p.key}</span><span className="block text-xs text-slate-500">{p.description}</span></th>
                    {roles.map((r) => (
                      <td key={r.id} className="text-center">
                        <input type="checkbox" name={`${r.key}:${p.key}`} defaultChecked={r.key === "SUPER_ADMIN" || has(r, p.key)} disabled={r.key === "SUPER_ADMIN"} aria-label={`${label(r.key)}: ${p.key}`} className="size-4 accent-brand-blue" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ActionForm>
      </Panel>
    </>
  );
}
