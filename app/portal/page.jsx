import Link from "next/link";
import { FolderKanban, FileText, Receipt, LifeBuoy, CheckCircle2 } from "lucide-react";
import { db } from "@/app/lib/server/db";
import { portalContext } from "@/app/lib/server/portal";
import { PageHeader, Panel, Stat, Pill, Progress, Empty, fmtDate, fmtDateTime } from "@/app/components/app/ui";
import { formatMoney, fromCents, toCents } from "@/app/lib/platform/money";

export const metadata = { title: "Dashboard" };
const ACTIVE = ["PLANNING", "DESIGN", "DEVELOPMENT", "TESTING", "CLIENT_REVIEW", "DEPLOYMENT"];

export default async function PortalHome() {
  const { user, customer } = await portalContext();
  const cid = customer.id;
  const [projects, completed, quotes, invoices, tickets, notes] = await Promise.all([
    db.project.findMany({ where: { customerId: cid, deletedAt: null, status: { in: ACTIVE } }, orderBy: { updatedAt: "desc" }, take: 5 }),
    db.project.count({ where: { customerId: cid, deletedAt: null, status: "COMPLETED" } }),
    db.quotation.findMany({ where: { customerId: cid, status: "SENT" }, orderBy: { createdAt: "desc" } }),
    db.invoice.findMany({ where: { customerId: cid, status: { in: ["ISSUED", "PARTIALLY_PAID"] } } }),
    db.supportTicket.count({ where: { customerId: cid, status: { notIn: ["RESOLVED", "CLOSED"] } } }),
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);
  const due = invoices.reduce((s, i) => s + toCents(i.total.toString()) - toCents(i.amountPaid.toString()), 0n);
  const cur = invoices[0]?.currency || customer.currency;

  return (
    <>
      <PageHeader title={`Hello, ${(user.name || "there").split(" ")[0]}`} description={customer.companyName || "Your SmartInnovate account overview"}
        actions={<><Link href="/portal/requests" className="btn btn-primary btn-sm">Request a project</Link><Link href="/portal/tickets/new" className="btn btn-secondary btn-sm">Get support</Link></>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Active projects" value={projects.length} icon={FolderKanban} href="/portal/projects" />
        <Stat label="Completed projects" value={completed} icon={CheckCircle2} tone="green" href="/portal/projects?status=COMPLETED" />
        <Stat label="Quotations to review" value={quotes.length} icon={FileText} tone="amber" href="/portal/quotations" />
        <Stat label="Unpaid invoices" value={invoices.length} hint={invoices.length ? `${formatMoney(fromCents(due), cur)} outstanding` : undefined} icon={Receipt} tone="violet" href="/portal/invoices" />
        <Stat label="Open support tickets" value={tickets} icon={LifeBuoy} tone="red" href="/portal/tickets" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Active projects" actions={<Link href="/portal/projects" className="text-sm font-semibold text-brand-blue">View all</Link>}>
          {projects.length ? (
            <ul className="space-y-4">
              {projects.map((p) => (
                <li key={p.id}>
                  <Link href={`/portal/projects/${p.id}`} className="block rounded-2xl p-3 transition hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
                    <div className="mb-2 flex items-center justify-between gap-3"><p className="font-semibold">{p.name}</p><Pill status={p.status} /></div>
                    <Progress value={p.progress} />
                    <p className="mt-2 text-xs text-slate-500">Due {fmtDate(p.dueDate)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty title="No active projects" text="When we start a project for you, its progress appears here." action={<Link href="/portal/requests" className="btn btn-primary btn-sm">Request a project</Link>} />}
        </Panel>
        <div className="space-y-6">
          <Panel title="Quotations to review">
            {quotes.length ? <ul className="space-y-2">{quotes.map((q) => <li key={q.id}><Link href={`/portal/quotations/${q.id}`} className="flex items-center justify-between rounded-xl p-2 hover:bg-black/[0.03]"><span className="text-sm font-medium">{q.number} · {q.title}</span><span className="text-sm tabular-nums">{formatMoney(q.total.toString(), q.currency)}</span></Link></li>)}</ul> : <p className="text-sm text-slate-500">No quotations are waiting for you.</p>}
          </Panel>
          <Panel title="Recent notifications" actions={<Link href="/portal/notifications" className="text-sm font-semibold text-brand-blue">All</Link>}>
            {notes.length ? <ul className="space-y-3">{notes.map((n) => <li key={n.id} className="text-sm"><p className={n.readAt ? "" : "font-semibold"}>{n.title}</p><p className="text-xs text-slate-500">{fmtDateTime(n.createdAt)}</p></li>)}</ul> : <p className="text-sm text-slate-500">You are all caught up.</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}
