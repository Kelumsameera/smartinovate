import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { listParams, pages } from "@/app/lib/server/list";
import { PageHeader, Panel, Empty, Pagination, fmtDateTime } from "@/app/components/app/ui";

export const metadata = { title: "Activities" };

// Business activity feed: excludes sign-ins and security events (those are in Audit logs).
const BUSINESS = ["Inquiry", "Customer", "Project", "Task", "Quotation", "Invoice", "SupportTicket", "Review", "ContentPage", "BlogPost", "ProjectRequest"];

export default async function Activity({ searchParams }) {
  await requirePage(["dashboard.view", "audit.read"], "/admin/activity");
  const sp = await searchParams;
  const { page, take, skip } = listParams(sp, {});
  const where = { entity: { in: BUSINESS } };
  const [rows, total] = await Promise.all([db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, take, skip, include: { actor: { select: { name: true } } } }), db.auditLog.count({ where })]);
  return (
    <>
      <PageHeader title="Activities" crumbs={[{ label: "Admin", href: "/admin" }, { label: "Activities" }]} />
      <Panel pad={false}>
        {rows.length ? (
          <ol className="divide-y divide-black/5 dark:divide-white/5">
            {rows.map((a) => <li key={a.id} className="flex flex-col gap-1 px-5 py-3 text-sm sm:flex-row sm:justify-between"><span><span className="font-semibold">{a.actor?.name || "System"}</span> {a.action.replace(/[._]/g, " ")} <span className="text-slate-500">({a.entity})</span></span><span className="text-xs text-slate-500">{fmtDateTime(a.createdAt)}</span></li>)}
          </ol>
        ) : <Empty title="No activity yet" />}
        <Pagination page={page} pages={pages(total, take)} />
      </Panel>
    </>
  );
}
