import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { listParams, pages, keep, contains } from "@/app/lib/server/list";
import { PageHeader, Panel, Table, Pagination, Filters, Empty, fmtDateTime } from "@/app/components/app/ui";

export const metadata = { title: "Audit logs" };

export default async function Audit({ searchParams }) {
  await requirePage("audit.read", "/admin/audit");
  const sp = await searchParams;
  const { page, take, skip, q } = listParams(sp, {});
  const where = { ...(sp.entity ? { entity: String(sp.entity) } : {}), ...(q ? { OR: [{ action: contains(q) }, { entityId: q }, { actor: { email: contains(q) } }] } : {}) };
  const [rows, total, entities] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, take, skip, include: { actor: { select: { name: true, email: true } } } }),
    db.auditLog.count({ where }),
    db.auditLog.findMany({ distinct: ["entity"], select: { entity: true } }),
  ]);
  const kept = keep(sp, ["q", "entity"]);
  return (
    <>
      <PageHeader title="Audit logs" description="Append-only record of sign-ins, permission changes and business actions. Only Super Admins can read it." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Audit logs" }]} />
      <Panel pad={false}>
        <Filters q={q} selects={[{ name: "entity", label: "Entity", value: sp.entity, options: entities.map((e) => ({ value: e.entity, label: e.entity })) }]} />
        <Table caption="Audit log" rows={rows} empty={<Empty title="No entries" />} columns={[
          { key: "time", label: "Time", render: (a) => <span className="whitespace-nowrap">{fmtDateTime(a.createdAt)}</span> },
          { key: "actor", label: "Actor", render: (a) => a.actor ? <>{a.actor.name}<span className="block text-xs text-slate-500">{a.actor.email}</span></> : "System" },
          { key: "action", label: "Action", render: (a) => <code className="text-xs">{a.action}</code> },
          { key: "entity", label: "Entity", render: (a) => `${a.entity}${a.entityId ? ` · ${a.entityId.slice(0, 10)}` : ""}` },
          { key: "meta", label: "Details", render: (a) => a.meta ? <code className="block max-w-xs truncate text-xs text-slate-500" title={JSON.stringify(a.meta)}>{JSON.stringify(a.meta)}</code> : "—" },
        ]} />
        <Pagination page={page} pages={pages(total, take)} query={kept} />
      </Panel>
    </>
  );
}
