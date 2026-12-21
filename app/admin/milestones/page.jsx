import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage, staffProjectFilter } from "@/app/lib/server/session";
import { PageHeader, Panel, Pill, Table, Empty, fmtDate } from "@/app/components/app/ui";

export const metadata = { title: "Milestones" };

export default async function Milestones() {
  const user = await requirePage(["projects.read.all", "projects.read.assigned"], "/admin/milestones");
  const scope = await staffProjectFilter(user);
  const rows = await db.milestone.findMany({ where: { status: { not: "DONE" }, project: { deletedAt: null, status: { notIn: ["COMPLETED", "CANCELLED"] }, ...scope } }, orderBy: [{ dueDate: "asc" }], take: 100, include: { project: { select: { id: true, name: true } } } });
  return (
    <>
      <PageHeader title="Upcoming milestones" description="Open milestones across active projects, earliest first." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Milestones" }]} />
      <Panel pad={false}>
        <Table caption="Open milestones" rows={rows} empty={<Empty title="No open milestones" />} columns={[
          { key: "title", label: "Milestone" },
          { key: "project", label: "Project", render: (m) => <Link className="font-semibold text-brand-blue" href={`/admin/projects/${m.project.id}`}>{m.project.name}</Link> },
          { key: "status", label: "Status", render: (m) => <Pill status={m.status} /> },
          { key: "due", label: "Due", render: (m) => <span className={m.dueDate && m.dueDate < new Date() ? "font-semibold text-red-600" : ""}>{fmtDate(m.dueDate)}</span> },
        ]} />
      </Panel>
    </>
  );
}
