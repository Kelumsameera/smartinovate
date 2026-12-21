import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage, staffProjectFilter, employeeFor } from "@/app/lib/server/session";
import { can } from "@/app/lib/platform/rbac";
import { contains } from "@/app/lib/server/list";
import { PageHeader, Panel, Pill, Empty } from "@/app/components/app/ui";

export const metadata = { title: "Search" };

/** Global search. Each group is queried only if the user may read it. */
export default async function Search({ searchParams }) {
  const user = await requirePage("admin.access", "/admin/search");
  const q = String((await searchParams).q || "").trim().slice(0, 80);
  const groups = [];
  if (q.length >= 2) {
    const take = 8;
    if (can(user, "leads.read")) groups.push({ title: "Leads", items: (await db.inquiry.findMany({ where: { OR: [{ name: contains(q) }, { email: contains(q) }, { company: contains(q) }] }, take })).map((x) => ({ href: `/admin/leads/${x.id}`, label: x.name, sub: x.company || x.email, status: x.status })) });
    if (can(user, "customers.read")) groups.push({ title: "Customers", items: (await db.customer.findMany({ where: { deletedAt: null, OR: [{ contactName: contains(q) }, { companyName: contains(q) }, { email: contains(q) }] }, take })).map((x) => ({ href: `/admin/customers/${x.id}`, label: x.companyName || x.contactName, sub: x.email })) });
    if (can(user, "projects.read.all") || can(user, "projects.read.assigned")) {
      const scope = await staffProjectFilter(user);
      groups.push({ title: "Projects", items: (await db.project.findMany({ where: { deletedAt: null, ...scope, OR: [{ name: contains(q) }, { code: contains(q) }] }, take })).map((x) => ({ href: `/admin/projects/${x.id}`, label: x.name, sub: x.code, status: x.status })) });
    }
    if (can(user, "finance.read")) {
      groups.push({ title: "Quotations", items: (await db.quotation.findMany({ where: { OR: [{ number: contains(q) }, { title: contains(q) }] }, take })).map((x) => ({ href: `/admin/quotations/${x.id}`, label: x.number, sub: x.title, status: x.status })) });
      groups.push({ title: "Invoices", items: (await db.invoice.findMany({ where: { number: contains(q) }, take })).map((x) => ({ href: `/admin/invoices/${x.id}`, label: x.number, status: x.status })) });
    }
    if (can(user, "tickets.read.all") || can(user, "tickets.read.assigned")) {
      const emp = await employeeFor(user);
      const scope = can(user, "tickets.read.all") ? {} : { assigneeId: emp?.id || "__none__" };
      groups.push({ title: "Tickets", items: (await db.supportTicket.findMany({ where: { ...scope, OR: [{ number: contains(q) }, { subject: contains(q) }] }, take })).map((x) => ({ href: `/admin/tickets/${x.id}`, label: x.number, sub: x.subject, status: x.status })) });
    }
  }
  const any = groups.some((g) => g.items.length);
  return (
    <>
      <PageHeader title={q ? `Results for “${q}”` : "Search"} crumbs={[{ label: "Admin", href: "/admin" }, { label: "Search" }]} />
      {q.length < 2 ? <Panel><Empty title="Type at least two characters" /></Panel> : !any ? <Panel><Empty title="No matches" /></Panel> : (
        <div className="grid gap-6 lg:grid-cols-2">
          {groups.filter((g) => g.items.length).map((g) => (
            <Panel key={g.title} title={g.title}>
              <ul className="space-y-1">{g.items.map((i) => <li key={i.href}><Link href={i.href} className="flex items-center justify-between gap-2 rounded-xl p-2 text-sm hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"><span><span className="font-semibold">{i.label}</span>{i.sub && <span className="block text-xs text-slate-500">{i.sub}</span>}</span>{i.status && <Pill status={i.status} />}</Link></li>)}</ul>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}
