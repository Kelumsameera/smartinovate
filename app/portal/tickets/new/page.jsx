import { db } from "@/app/lib/server/db";
import { portalContext } from "@/app/lib/server/portal";
import { PageHeader, Panel, Field } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import { createTicketAction } from "@/app/lib/server/actions/portal";

export const metadata = { title: "New support ticket" };

export default async function NewTicket({ searchParams }) {
  const { customer } = await portalContext("/portal/tickets/new");
  const sp = await searchParams;
  const projects = await db.project.findMany({ where: { customerId: customer.id, deletedAt: null, status: { not: "DRAFT" } }, select: { id: true, name: true } });
  return (
    <>
      <PageHeader title="New support ticket" crumbs={[{ label: "Portal", href: "/portal" }, { label: "Support", href: "/portal/tickets" }, { label: "New" }]} />
      <Panel className="max-w-2xl">
        <ActionForm action={createTicketAction} submit="Create ticket" multipart>
          <Field label="Subject" name="subject" required maxLength={160} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Project" name="projectId" defaultValue={sp.project} options={[{ value: "", label: "Not about a specific project" }, ...projects.map((p) => ({ value: p.id, label: p.name }))]} />
            <Field label="Priority" name="priority" defaultValue="MEDIUM" options={["LOW", "MEDIUM", "HIGH", "URGENT"]} />
          </div>
          <Field label="Describe the issue" name="body" required rows={6} maxLength={5000} />
          <Field label="Attachments" name="files" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.zip" hint="Up to 5 files, 10 MB each." />
        </ActionForm>
      </Panel>
    </>
  );
}
