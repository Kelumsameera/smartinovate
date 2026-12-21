import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { PageHeader, Panel, Empty, Pill, fmtDateTime, Pagination } from "./ui";
import { markAllReadAction } from "@/app/lib/server/actions/portal";

export default async function NotificationsPage({ user, area, page = 1 }) {
  const take = 20;
  const [rows, total] = await Promise.all([
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take, skip: (page - 1) * take, include: { deliveries: true } }),
    db.notification.count({ where: { userId: user.id } }),
  ]);
  return (
    <>
      <PageHeader title="Notifications" crumbs={[{ label: area === "admin" ? "Admin" : "Portal", href: `/${area}` }, { label: "Notifications" }]}
        actions={<form action={markAllReadAction}><button className="btn btn-sm btn-secondary">Mark all as read</button></form>} />
      <Panel pad={false}>
        {rows.length ? (
          <ul className="divide-y divide-black/5 dark:divide-white/5">
            {rows.map((n) => (
              <li key={n.id} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className={`text-sm ${n.readAt ? "" : "font-semibold"}`}>{!n.readAt && <span className="mr-2 inline-block size-2 rounded-full bg-brand-blue" aria-label="Unread" />}{n.link ? <Link href={n.link} className="hover:text-brand-blue">{n.title}</Link> : n.title}</p>
                  <p className="text-sm text-slate-500">{n.body}</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs text-slate-500">
                  {n.deliveries.map((d) => <Pill key={d.id} status={d.status}>{d.channel.toLowerCase()}: {d.status.toLowerCase()}</Pill>)}
                  <span>{fmtDateTime(n.createdAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : <Empty title="No notifications" />}
        <Pagination page={page} pages={Math.ceil(total / take)} />
      </Panel>
    </>
  );
}
