import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { portalContext } from "@/app/lib/server/portal";
import { PageHeader, Panel, Pill, Table, Empty, fmtDateTime } from "@/app/components/app/ui";

export const metadata = { title: "Support" };

export default async function Tickets() {
  const { customer } = await portalContext("/portal/tickets");
  const rows = await db.supportTicket.findMany({ where: { customerId: customer.id }, orderBy: { updatedAt: "desc" }, include: { project: { select: { name: true } } } });
  return (
    <>
      <PageHeader title="Support" crumbs={[{ label: "Portal", href: "/portal" }, { label: "Support" }]} actions={<Link href="/portal/tickets/new" className="btn btn-primary btn-sm">New ticket</Link>} />
      <Panel pad={false}>
        <Table caption="Support tickets" rows={rows} empty={<Empty title="No tickets" text="Need help? Open a ticket and we will reply here." action={<Link href="/portal/tickets/new" className="btn btn-primary btn-sm">New ticket</Link>} />}
          columns={[
            { key: "number", label: "Ticket", render: (r) => <Link className="font-semibold text-brand-blue" href={`/portal/tickets/${r.id}`}>{r.number}</Link> },
            { key: "subject", label: "Subject" },
            { key: "project", label: "Project", render: (r) => r.project?.name || "—" },
            { key: "priority", label: "Priority", render: (r) => <Pill status={r.priority} /> },
            { key: "status", label: "Status", render: (r) => <Pill status={r.status} /> },
            { key: "updatedAt", label: "Updated", render: (r) => fmtDateTime(r.updatedAt) },
          ]} />
      </Panel>
    </>
  );
}
