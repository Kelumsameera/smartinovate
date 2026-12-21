import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { can } from "@/app/lib/platform/rbac";
import { formatMoney } from "@/app/lib/platform/money";
import { PageHeader, Panel, Pill, Table, Empty, fmtDate } from "@/app/components/app/ui";
import CustomerForm from "../CustomerForm";

export const metadata = { title: "Customer" };

export default async function Customer({ params }) {
  const user = await requirePage("customers.read", "/admin/customers");
  const { id } = await params;
  const c = await db.customer.findFirst({
    where: { id, deletedAt: null },
    include: {
      projects: { where: { deletedAt: null }, orderBy: { updatedAt: "desc" } },
      inquiries: { orderBy: { createdAt: "desc" }, take: 10 },
      tickets: { orderBy: { updatedAt: "desc" }, take: 10 },
      ...(can(user, "finance.read") ? { quotations: { orderBy: { createdAt: "desc" }, take: 10 }, invoices: { orderBy: { issuedAt: "desc" }, take: 10 } } : {}),
    },
  });
  if (!c) notFound();
  return (
    <>
      <PageHeader title={c.companyName || c.contactName} description={c.companyName ? c.contactName : c.email} crumbs={[{ label: "Admin", href: "/admin" }, { label: "Customers", href: "/admin/customers" }, { label: c.companyName || c.contactName }]}
        actions={<Pill tone={c.userId ? "green" : "gray"}>{c.userId ? "Portal account" : "No portal account"}</Pill>} />
      <div className="grid gap-6 xl:grid-cols-[1fr_1.5fr]">
        <Panel title="Details">{can(user, "customers.write") ? <CustomerForm customer={c} /> : <dl className="space-y-2 text-sm"><div>{c.email}</div><div>{c.phone || "—"}</div><div>{c.address || ""}</div></dl>}</Panel>
        <div className="space-y-6">
          <Panel title="Projects" pad={false}>
            <Table caption="Projects" rows={c.projects} empty={<Empty title="No projects" />} columns={[
              { key: "name", label: "Project", render: (p) => <Link className="font-semibold text-brand-blue" href={`/admin/projects/${p.id}`}>{p.name}</Link> },
              { key: "status", label: "Status", render: (p) => <Pill status={p.status} /> },
              { key: "due", label: "Due", render: (p) => fmtDate(p.dueDate) },
            ]} />
          </Panel>
          {c.quotations && (
            <Panel title="Quotations and invoices" pad={false}>
              <Table caption="Finance" rows={[...c.quotations.map((q) => ({ ...q, kind: "Quotation", href: `/admin/quotations/${q.id}`, date: q.createdAt })), ...c.invoices.map((i) => ({ ...i, kind: i.isCreditNote ? "Credit note" : "Invoice", href: `/admin/invoices/${i.id}`, date: i.issuedAt }))]} empty={<Empty title="No quotations or invoices" />} columns={[
                { key: "number", label: "Number", render: (r) => <Link className="font-semibold text-brand-blue" href={r.href}>{r.number}</Link> },
                { key: "kind", label: "Type" },
                { key: "total", label: "Total", render: (r) => formatMoney(r.total.toString(), r.currency) },
                { key: "status", label: "Status", render: (r) => <Pill status={r.status} /> },
                { key: "date", label: "Date", render: (r) => fmtDate(r.date) },
              ]} />
            </Panel>
          )}
          <Panel title="Inquiries and tickets">
            <ul className="space-y-2 text-sm">
              {c.inquiries.map((i) => <li key={i.id}><Link href={`/admin/leads/${i.id}`} className="flex justify-between hover:text-brand-blue"><span>Inquiry: {i.service || "general"}</span><Pill status={i.status} /></Link></li>)}
              {c.tickets.map((t) => <li key={t.id}><Link href={`/admin/tickets/${t.id}`} className="flex justify-between hover:text-brand-blue"><span>{t.number}: {t.subject}</span><Pill status={t.status} /></Link></li>)}
              {!c.inquiries.length && !c.tickets.length && <li className="text-slate-500">None yet.</li>}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
