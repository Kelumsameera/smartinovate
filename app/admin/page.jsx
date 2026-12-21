import Link from "next/link";
import { Users, UserPlus, Inbox, Trophy, FolderKanban, CheckCircle2, AlarmClock, FileText, Receipt, Wallet, LifeBuoy, Star, Banknote } from "lucide-react";
import { db } from "@/app/lib/server/db";
import { requirePage, employeeFor } from "@/app/lib/server/session";
import { can } from "@/app/lib/platform/rbac";
import { formatMoney } from "@/app/lib/platform/money";
import { PageHeader, Panel, Stat, Pill, Empty, Table, fmtDate, fmtDateTime, label } from "@/app/components/app/ui";
import { InquiryChart, RevenueChart, StatusChart } from "@/app/components/app/Charts";

export const metadata = { title: "Dashboard" };
const ACTIVE = ["PLANNING", "DESIGN", "DEVELOPMENT", "TESTING", "CLIENT_REVIEW", "DEPLOYMENT"];

function range(sp) {
  const to = sp.to && !isNaN(Date.parse(sp.to)) ? new Date(sp.to) : new Date();
  const from = sp.from && !isNaN(Date.parse(sp.from)) ? new Date(sp.from) : new Date(to.getTime() - 180 * 864e5);
  to.setHours(23, 59, 59, 999);
  return { from, to };
}
const iso = (d) => d.toISOString().slice(0, 10);
const sumBy = (rows) => rows.map((r) => `${formatMoney(r._sum.v?.toString() || "0", r.currency)}`).join(" · ") || formatMoney("0", "LKR");

export default async function AdminHome({ searchParams }) {
  const user = await requirePage("admin.access", "/admin");
  if (!can(user, "dashboard.view")) return <MyWork user={user} />;
  const sp = await searchParams;
  const { from, to } = range(sp);
  const inRange = { gte: from, lte: to };
  const finance = can(user, "finance.read");

  const [customers, newCustomers, inquiries, won, active, completed, overdue, pendingQuotes, openTickets, rating, statusRows, inqMonthly, recent] = await Promise.all([
    db.customer.count({ where: { deletedAt: null } }),
    db.customer.count({ where: { deletedAt: null, createdAt: inRange } }),
    db.inquiry.count({ where: { createdAt: inRange } }),
    db.inquiry.count({ where: { createdAt: inRange, status: "WON" } }),
    db.project.count({ where: { deletedAt: null, status: { in: ACTIVE } } }),
    db.project.count({ where: { deletedAt: null, status: "COMPLETED" } }),
    db.project.count({ where: { deletedAt: null, status: { in: ACTIVE }, dueDate: { lt: new Date() } } }),
    db.quotation.count({ where: { status: "SENT" } }),
    db.supportTicket.count({ where: { status: { notIn: ["RESOLVED", "CLOSED"] } } }),
    db.review.aggregate({ where: { status: "PUBLISHED" }, _avg: { rating: true }, _count: true }),
    db.project.groupBy({ by: ["status"], where: { deletedAt: null }, _count: true }),
    db.$queryRaw`SELECT to_char(date_trunc('month', "createdAt"), 'Mon YY') AS month, date_trunc('month', "createdAt") AS m, count(*)::int AS inquiries, count(*) FILTER (WHERE status = 'WON')::int AS won FROM "Inquiry" WHERE "createdAt" BETWEEN ${from} AND ${to} GROUP BY 1, 2 ORDER BY 2`,
    db.auditLog.findMany({ where: { action: { notIn: ["auth.login", "auth.logout", "document.download"] } }, orderBy: { createdAt: "desc" }, take: 8, include: { actor: { select: { name: true } } } }),
  ]);

  let money = null;
  if (finance) {
    const [invoiced, outstandingRows, revenue, revMonthly] = await Promise.all([
      db.invoice.groupBy({ by: ["currency"], where: { isCreditNote: false, status: { notIn: ["DRAFT", "VOID"] }, issuedAt: inRange }, _sum: { total: true } }),
      db.$queryRaw`SELECT currency, sum(total - "amountPaid") AS v FROM "Invoice" WHERE status IN ('ISSUED','PARTIALLY_PAID') AND "isCreditNote" = false GROUP BY currency`,
      db.$queryRaw`SELECT i.currency, sum(p.amount) AS v FROM "Payment" p JOIN "Invoice" i ON i.id = p."invoiceId" WHERE p."receivedAt" BETWEEN ${from} AND ${to} GROUP BY i.currency`,
      db.$queryRaw`SELECT to_char(date_trunc('month', p."receivedAt"), 'Mon YY') AS month, date_trunc('month', p."receivedAt") AS m, sum(p.amount)::float AS revenue FROM "Payment" p JOIN "Invoice" i ON i.id = p."invoiceId" WHERE i.currency = 'LKR' AND p."receivedAt" BETWEEN ${from} AND ${to} GROUP BY 1, 2 ORDER BY 2`,
    ]);
    money = {
      invoiced: sumBy(invoiced.map((r) => ({ currency: r.currency, _sum: { v: r._sum.total } }))),
      outstanding: sumBy(outstandingRows.map((r) => ({ currency: r.currency, _sum: { v: r.v } }))),
      revenue: sumBy(revenue.map((r) => ({ currency: r.currency, _sum: { v: r.v } }))),
      monthly: revMonthly.map((r) => ({ month: r.month, revenue: Number(r.revenue) })),
    };
  }

  const conv = inquiries ? Math.round((won / inquiries) * 100) : 0;
  return (
    <>
      <PageHeader title="Dashboard" description={`Figures from the SmartInnovate database for ${fmtDate(from)} – ${fmtDate(to)}.`}
        actions={
          <form method="get" className="flex flex-wrap items-end gap-2">
            <div><label htmlFor="from" className="block text-xs text-slate-500">From</label><input id="from" type="date" name="from" defaultValue={iso(from)} className="app-input h-9" /></div>
            <div><label htmlFor="to" className="block text-xs text-slate-500">To</label><input id="to" type="date" name="to" defaultValue={iso(to)} className="app-input h-9" /></div>
            <button className="btn btn-sm btn-secondary">Apply</button>
          </form>
        } />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total customers" value={customers} icon={Users} href="/admin/customers" />
        <Stat label="New customers" value={newCustomers} hint="In the selected period" icon={UserPlus} tone="green" />
        <Stat label="Inquiries" value={inquiries} hint="In the selected period" icon={Inbox} tone="violet" href="/admin/leads" />
        <Stat label="Converted inquiries" value={won} hint={`${conv}% marked Won`} icon={Trophy} tone="amber" />
        <Stat label="Active projects" value={active} icon={FolderKanban} href="/admin/projects" />
        <Stat label="Completed projects" value={completed} icon={CheckCircle2} tone="green" />
        <Stat label="Overdue projects" value={overdue} hint="Past due date, not completed" icon={AlarmClock} tone="red" href="/admin/projects?overdue=1" />
        <Stat label="Pending quotations" value={pendingQuotes} hint="Sent, awaiting customer" icon={FileText} tone="amber" href="/admin/quotations?status=SENT" />
        {money && <>
          <Stat label="Total invoiced" value={<span className="text-lg">{money.invoiced}</span>} hint="Issued in period, credit notes excluded" icon={Receipt} />
          <Stat label="Outstanding invoices" value={<span className="text-lg">{money.outstanding}</span>} hint="All unpaid balances" icon={Banknote} tone="red" href="/admin/invoices?status=ISSUED" />
          <Stat label="Confirmed revenue" value={<span className="text-lg">{money.revenue}</span>} hint="Payments recorded in period" icon={Wallet} tone="green" href="/admin/payments" />
        </>}
        <Stat label="Open support tickets" value={openTickets} icon={LifeBuoy} tone="violet" href="/admin/tickets" />
        <Stat label="Customer satisfaction" value={rating._count ? `${rating._avg.rating.toFixed(1)} / 5` : "No reviews yet"} hint={`Average of ${rating._count} published website review${rating._count === 1 ? "" : "s"}`} icon={Star} tone="amber" href="/admin/reviews" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Inquiry conversion">{inqMonthly.length ? <InquiryChart data={inqMonthly.map(({ month, inquiries: i, won: w }) => ({ month, inquiries: i, won: w }))} /> : <Empty title="No inquiries in this period" />}</Panel>
        {money ? <Panel title="Revenue (LKR payments)">{money.monthly.length ? <RevenueChart data={money.monthly} currency="LKR" /> : <Empty title="No payments in this period" />}</Panel> : null}
        <Panel title="Project status distribution">{statusRows.length ? <StatusChart data={statusRows.map((r) => ({ status: label(r.status), count: r._count }))} /> : <Empty title="No projects yet" />}</Panel>
        <Panel title="Recent activity" actions={<Link href="/admin/activity" className="text-sm font-semibold text-brand-blue">All activity</Link>}>
          {recent.length ? <ul className="space-y-3">{recent.map((a) => <li key={a.id} className="flex items-start justify-between gap-3 text-sm"><span><span className="font-medium">{a.actor?.name || "System"}</span> <span className="text-slate-500">{a.action.replace(/[._]/g, " ")}</span></span><span className="shrink-0 text-xs text-slate-500">{fmtDateTime(a.createdAt)}</span></li>)}</ul> : <Empty title="No activity yet" />}
        </Panel>
      </div>
    </>
  );
}

/** Dashboard for project managers, developers, support and content staff: their own work. */
async function MyWork({ user }) {
  const emp = await employeeFor(user);
  const [tasks, projects, tickets] = await Promise.all([
    emp ? db.task.findMany({ where: { assigneeId: emp.id, status: { not: "DONE" } }, include: { project: { select: { name: true, id: true } } }, orderBy: [{ dueDate: "asc" }], take: 20 }) : [],
    emp ? db.project.findMany({ where: { deletedAt: null, members: { some: { employeeId: emp.id } }, status: { notIn: ["COMPLETED", "CANCELLED"] } }, take: 10 }) : [],
    emp ? db.supportTicket.findMany({ where: { assigneeId: emp.id, status: { notIn: ["RESOLVED", "CLOSED"] } }, take: 10 }) : [],
  ]);
  return (
    <>
      <PageHeader title={`Welcome, ${(user.name || "").split(" ")[0] || "there"}`} description="Your assigned work." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="My open tasks" pad={false}>
          <Table caption="My open tasks" rows={tasks} empty={<Empty title="No open tasks" />} columns={[
            { key: "title", label: "Task", render: (t) => <Link className="font-semibold text-brand-blue" href={`/admin/projects/${t.project.id}#tasks`}>{t.title}</Link> },
            { key: "p", label: "Project", render: (t) => t.project.name },
            { key: "status", label: "Status", render: (t) => <Pill status={t.status} /> },
            { key: "due", label: "Due", render: (t) => fmtDate(t.dueDate) },
          ]} />
        </Panel>
        <div className="space-y-6">
          <Panel title="My projects">{projects.length ? <ul className="space-y-2">{projects.map((p) => <li key={p.id}><Link href={`/admin/projects/${p.id}`} className="flex items-center justify-between rounded-xl p-2 text-sm hover:bg-black/[0.03]"><span className="font-medium">{p.name}</span><Pill status={p.status} /></Link></li>)}</ul> : <Empty title="No assigned projects" />}</Panel>
          {can(user, "tickets.reply") && <Panel title="My tickets">{tickets.length ? <ul className="space-y-2">{tickets.map((t) => <li key={t.id}><Link href={`/admin/tickets/${t.id}`} className="flex items-center justify-between rounded-xl p-2 text-sm hover:bg-black/[0.03]"><span>{t.number} · {t.subject}</span><Pill status={t.status} /></Link></li>)}</ul> : <Empty title="No assigned tickets" />}</Panel>}
        </div>
      </div>
    </>
  );
}
