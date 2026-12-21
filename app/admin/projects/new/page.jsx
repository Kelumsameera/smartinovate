import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { PageHeader, Panel, Field } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import { createProjectAction } from "@/app/lib/server/actions/admin";

export const metadata = { title: "New project" };

export default async function NewProject({ searchParams }) {
  await requirePage("projects.write", "/admin/projects/new");
  const sp = await searchParams;
  const customers = await db.customer.findMany({ where: { deletedAt: null }, orderBy: { companyName: "asc" }, select: { id: true, companyName: true, contactName: true } });
  return (
    <>
      <PageHeader title="New project" crumbs={[{ label: "Admin", href: "/admin" }, { label: "Projects", href: "/admin/projects" }, { label: "New" }]} />
      <Panel className="max-w-3xl">
        <ActionForm action={createProjectAction} submit="Create project">
          <Field label="Project name" name="name" required maxLength={140} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer" name="customerId" required defaultValue={sp.customer} options={customers.map((c) => ({ value: c.id, label: c.companyName ? `${c.companyName} (${c.contactName})` : c.contactName }))} />
            <Field label="Category" name="category" maxLength={80} placeholder="Web application, IoT, ERP…" />
            <Field label="Start date" name="startDate" type="date" />
            <Field label="Due date" name="dueDate" type="date" />
            <Field label="Budget" name="budget" inputMode="decimal" pattern="\d+(\.\d{1,2})?" placeholder="450000.00" />
            <Field label="Currency" name="currency" defaultValue="LKR" options={["LKR", "USD"]} />
            <Field label="Priority" name="priority" defaultValue="MEDIUM" options={["LOW", "MEDIUM", "HIGH", "URGENT"]} />
          </div>
          <Field label="Description" name="description" rows={4} />
        </ActionForm>
      </Panel>
    </>
  );
}
