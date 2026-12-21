import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { listParams, pages, keep, contains } from "@/app/lib/server/list";
import { can } from "@/app/lib/platform/rbac";
import { PageHeader, Panel, Pill, Table, Pagination, Filters, Empty, Field, fmtDate } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import { inviteStaffAction } from "@/app/lib/server/actions/admin";

export const metadata = { title: "Users" };

export default async function Users({ searchParams }) {
  const user = await requirePage("users.manage", "/admin/users");
  const sp = await searchParams;
  const { page, take, skip, q, sort, orderBy } = listParams(sp, { name: "name", email: "email", created: "createdAt" });
  const roleFilter = sp.role ? { roles: { some: { role: { key: String(sp.role) } } } } : {};
  const where = { deletedAt: null, ...roleFilter, ...(sp.status === "SUSPENDED" ? { status: "SUSPENDED" } : {}), ...(q ? { OR: [{ name: contains(q) }, { email: contains(q) }] } : {}) };
  const [rows, total, roles] = await Promise.all([
    db.user.findMany({ where, orderBy, take, skip, include: { roles: { include: { role: true } }, accounts: { select: { provider: true } } } }),
    db.user.count({ where }),
    db.role.findMany({ orderBy: { key: "asc" } }),
  ]);
  const kept = keep(sp, ["q", "role", "status", "sort", "dir"]);
  return (
    <>
      <PageHeader title="Users" description="Every account signs in through the same system. Access comes from roles, never from the sign-in method." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Users" }]} />
      <div className="grid gap-6 2xl:grid-cols-[1fr_22rem]">
        <Panel pad={false}>
          <Filters q={q} selects={[{ name: "role", label: "Role", value: sp.role, options: roles.map((r) => r.key) }, { name: "status", label: "Status", value: sp.status, options: ["SUSPENDED"] }]} />
          <Table caption="Users" rows={rows} sort={sort} baseQuery={kept} empty={<Empty title="No users" />} columns={[
            { key: "name", label: "Name", sort: "name", render: (u) => <Link className="font-semibold text-brand-blue" href={`/admin/users/${u.id}`}>{u.name || "(no name)"}</Link> },
            { key: "email", label: "Email", sort: "email" },
            { key: "roles", label: "Roles", render: (u) => <div className="flex flex-wrap gap-1">{u.roles.map((r) => <Pill key={r.roleId} tone={r.role.key === "CUSTOMER" ? "gray" : "violet"} status={r.role.key} />)}</div> },
            { key: "via", label: "Sign-in", render: (u) => [u.passwordHash ? "Password" : null, ...u.accounts.map((a) => a.provider)].filter(Boolean).join(", ") || "Not set up" },
            { key: "status", label: "Status", render: (u) => <Pill status={u.status} /> },
            { key: "created", label: "Created", sort: "created", render: (u) => fmtDate(u.createdAt) },
          ]} />
          <Pagination page={page} pages={pages(total, take)} query={kept} />
        </Panel>
        {can(user, "roles.manage") && (
          <Panel title="Add a staff member">
            <ActionForm action={inviteStaffAction} submit="Add staff member" reset>
              <Field label="Full name" name="name" required />
              <Field label="Work email" name="email" type="email" required />
              <Field label="Role" name="role" options={["ADMIN", "PROJECT_MANAGER", "DEVELOPER", "FINANCE_MANAGER", "SUPPORT_AGENT", "CONTENT_MANAGER"]} />
              <Field label="Job title" name="jobTitle" required />
              <Field label="Department" name="department" />
              <p className="text-xs text-slate-500">They sign in with Google using this email, or set a password with “Forgot password”. Share the sign-in link with them yourself.</p>
            </ActionForm>
          </Panel>
        )}
      </div>
    </>
  );
}
