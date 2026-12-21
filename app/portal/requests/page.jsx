import { db } from "@/app/lib/server/db";
import { portalContext } from "@/app/lib/server/portal";
import { PageHeader, Panel, Pill, Field, Table, Empty, fmtDate } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import { requestProjectAction } from "@/app/lib/server/actions/portal";
import { serviceOptions } from "@/app/lib/services";

export const metadata = { title: "Project requests" };
const budgets = ["Under LKR 250,000", "LKR 250,000 – 750,000", "LKR 750,000 – 2,000,000", "Over LKR 2,000,000", "Not sure yet"];
const timelines = ["As soon as possible", "1–3 months", "3–6 months", "Flexible"];

export default async function Requests() {
  const { customer } = await portalContext("/portal/requests");
  const list = await db.projectRequest.findMany({ where: { customerId: customer.id }, orderBy: { createdAt: "desc" }, include: { _count: { select: { documents: true } } } });
  return (
    <>
      <PageHeader title="Project requests" description="Tell us what you need. We reply with questions or a quotation." crumbs={[{ label: "Portal", href: "/portal" }, { label: "Requests" }]} />
      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <Panel title="Request a new project">
          <ActionForm action={requestProjectAction} submit="Send request" reset multipart>
            <Field label="Service" name="service" required options={serviceOptions} />
            <Field label="Project title" name="title" required maxLength={140} />
            <Field label="Requirements" name="requirements" required rows={6} maxLength={5000} hint="What should it do, who uses it, and any systems it must work with." />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Approximate budget" name="budget" options={["", ...budgets].map((v) => ({ value: v, label: v || "Select" }))} />
              <Field label="Expected timeline" name="timeline" options={["", ...timelines].map((v) => ({ value: v, label: v || "Select" }))} />
            </div>
            <Field label="Reference files" name="files" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.zip" hint="Up to 5 files, 10 MB each. PDF, PNG, JPEG, WebP or ZIP." />
          </ActionForm>
        </Panel>
        <Panel title="Your requests" pad={false}>
          <Table caption="Your project requests" rows={list} empty={<Empty title="No requests yet" />}
            columns={[{ key: "title", label: "Request" }, { key: "status", label: "Status", render: (r) => <Pill status={r.status} /> }, { key: "createdAt", label: "Sent", render: (r) => fmtDate(r.createdAt) }]} />
        </Panel>
      </div>
    </>
  );
}
