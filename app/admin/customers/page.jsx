import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { listParams, pages, keep, contains } from "@/app/lib/server/list";
import { can } from "@/app/lib/platform/rbac";
import { PageHeader, Panel, Pill, Table, Pagination, Filters, Empty, fmtDate } from "@/app/components/app/ui";

export const metadata = { title: "Customers" };

export default async function Customers({ searchParams }) {
  const user = await requirePage("customers.read", "/admin/customers");
  const sp = await searchParams;
  const { page, take, skip, q, sort, orderBy } = listParams(sp, { name: "contactName", company: "companyName", created: "createdAt" });
  const where = { deletedAt: null, ...(q ? { OR: [{ contactName: contains(q) }, { companyName: contains(q) }, { email: contains(q) }] } : {}) };
  const [rows, total] = await Promise.all([
    db.customer.findMany({ where, orderBy, take, skip, include: { _count: { select: { projects: true, tickets: true } } } }),
    db.customer.count({ where }),
  ]);
  const kept = keep(sp, ["q", "sort", "dir"]);
  return (
    <>
      <PageHeader title="Customers" crumbs={[{ label: "Admin", href: "/admin" }, { label: "Customers" }]} actions={can(user, "customers.write") && <Link href="/admin/customers/new" className="btn btn-sm btn-primary">Add customer</Link>} />
      <Panel pad={false}>
        <Filters q={q} />
        <Table caption="Customers" rows={rows} sort={sort} baseQuery={kept} empty={<Empty title="No customers found" />} columns={[
          { key: "name", label: "Contact", sort: "name", render: (r) => <Link className="font-semibold text-brand-blue" href={`/admin/customers/${r.id}`}>{r.contactName}</Link> },
          { key: "company", label: "Company", sort: "company", render: (r) => r.companyName || "—" },
          { key: "email", label: "Email" },
          { key: "portal", label: "Portal", render: (r) => <Pill tone={r.userId ? "green" : "gray"}>{r.userId ? "Has account" : "No account"}</Pill> },
          { key: "projects", label: "Projects", render: (r) => r._count.projects },
          { key: "created", label: "Since", sort: "created", render: (r) => fmtDate(r.createdAt) },
        ]} />
        <Pagination page={page} pages={pages(total, take)} query={kept} />
      </Panel>
    </>
  );
}
