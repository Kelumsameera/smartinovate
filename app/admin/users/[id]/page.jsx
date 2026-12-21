import { notFound } from "next/navigation";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { can } from "@/app/lib/platform/rbac";
import { PageHeader, Panel, Pill, fmtDate, fmtDateTime, label } from "@/app/components/app/ui";
import ActionForm, { ConfirmButton } from "@/app/components/app/ActionForm";
import { setUserRolesAction, userStatusAction } from "@/app/lib/server/actions/admin";

export const metadata = { title: "User" };

export default async function User({ params }) {
  const me = await requirePage("users.manage", "/admin/users");
  const { id } = await params;
  const u = await db.user.findFirst({ where: { id, deletedAt: null }, include: { roles: { include: { role: true } }, accounts: { select: { provider: true } }, customer: true, employee: true } });
  if (!u) notFound();
  const [roles, audit] = await Promise.all([
    db.role.findMany({ orderBy: { key: "asc" } }),
    can(me, "audit.read") ? db.auditLog.findMany({ where: { OR: [{ actorId: id }, { entity: "User", entityId: id }] }, orderBy: { createdAt: "desc" }, take: 25 }) : [],
  ]);
  const has = (k) => u.roles.some((r) => r.role.key === k);
  return (
    <>
      <PageHeader title={u.name || u.email} description={u.email} crumbs={[{ label: "Admin", href: "/admin" }, { label: "Users", href: "/admin/users" }, { label: u.name || u.email }]} actions={<Pill status={u.status} />} />
      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <div className="space-y-6">
          <Panel title="Account">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Created</dt><dd>{fmtDate(u.createdAt)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Email verified</dt><dd>{u.emailVerified ? fmtDate(u.emailVerified) : "No"}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Sign-in methods</dt><dd>{[u.passwordHash ? "Password" : null, ...u.accounts.map((a) => a.provider)].filter(Boolean).join(", ") || "None yet"}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Locked until</dt><dd>{u.lockedUntil && u.lockedUntil > new Date() ? fmtDateTime(u.lockedUntil) : "Not locked"}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Linked records</dt><dd>{[u.customer && "Customer", u.employee && "Employee"].filter(Boolean).join(", ") || "None"}</dd></div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              {u.status === "ACTIVE" && u.id !== me.id && <form action={userStatusAction}><input type="hidden" name="userId" value={u.id} /><input type="hidden" name="op" value="suspend" /><ConfirmButton message="Suspend this account and sign it out everywhere?" className="btn btn-sm btn-secondary text-red-600">Suspend</ConfirmButton></form>}
              {(u.status === "SUSPENDED" || (u.lockedUntil && u.lockedUntil > new Date())) && <form action={userStatusAction}><input type="hidden" name="userId" value={u.id} /><input type="hidden" name="op" value="activate" /><button className="btn btn-sm btn-secondary">Reactivate and unlock</button></form>}
              <form action={userStatusAction}><input type="hidden" name="userId" value={u.id} /><input type="hidden" name="op" value="revoke" /><ConfirmButton message="Sign this user out on every device?" className="btn btn-sm btn-secondary">Revoke all sessions</ConfirmButton></form>
            </div>
          </Panel>
          {can(me, "roles.manage") && (
            <Panel title="Roles">
              <ActionForm action={setUserRolesAction} submit="Save roles">
                <input type="hidden" name="userId" value={u.id} />
                <fieldset className="grid gap-2 sm:grid-cols-2">
                  <legend className="sr-only">Roles</legend>
                  {roles.map((r) => <label key={r.id} className="flex items-center gap-2 rounded-xl border border-black/5 p-2.5 text-sm dark:border-white/10"><input type="checkbox" name="roles" value={r.key} defaultChecked={has(r.key)} className="size-4 accent-brand-blue" />{label(r.key)}</label>)}
                </fieldset>
                <p className="text-xs text-slate-500">Changing roles signs the user out so the new permissions load. At least one Super Admin must remain.</p>
              </ActionForm>
            </Panel>
          )}
        </div>
        {can(me, "audit.read") && (
          <Panel title="Recent security and activity events">
            <ul className="space-y-2 text-sm">{audit.map((a) => <li key={a.id} className="flex justify-between gap-2"><span>{a.action.replace(/[._]/g, " ")}{a.actorId !== id ? " (by staff)" : ""}</span><span className="shrink-0 text-xs text-slate-500">{fmtDateTime(a.createdAt)}</span></li>)}</ul>
            {!audit.length && <p className="text-sm text-slate-500">No events.</p>}
          </Panel>
        )}
      </div>
    </>
  );
}
