import { requirePage } from "@/app/lib/server/session";
import { PageHeader, Panel, Field } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import { createLeadAction } from "@/app/lib/server/actions/admin";
import { serviceOptions } from "@/app/lib/services";

export const metadata = { title: "Add lead" };

export default async function NewLead() {
  await requirePage("leads.write", "/admin/leads/new");
  return (
    <>
      <PageHeader title="Add lead" description="Record an inquiry received by phone, email, WhatsApp or in person." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Leads", href: "/admin/leads" }, { label: "New" }]} />
      <Panel className="max-w-3xl">
        <ActionForm action={createLeadAction} submit="Create lead">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" name="name" required maxLength={120} />
            <Field label="Email" name="email" type="email" required />
            <Field label="Phone" name="phone" maxLength={30} />
            <Field label="Company" name="company" maxLength={120} />
            <Field label="Service" name="service" options={["", ...serviceOptions].map((v) => ({ value: v, label: v || "Select" }))} />
            <Field label="Source" name="source" defaultValue="MANUAL" options={["MANUAL", "EMAIL", "WHATSAPP", "WEBSITE_FORM", "QUOTE_FORM"]} />
            <Field label="Budget" name="budget" maxLength={60} />
          </div>
          <Field label="Message or requirements" name="message" required rows={5} />
        </ActionForm>
      </Panel>
    </>
  );
}
