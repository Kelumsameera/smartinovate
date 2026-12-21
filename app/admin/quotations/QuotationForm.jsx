import { Field } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import ItemsEditor from "@/app/components/app/ItemsEditor";
import { saveQuotationAction } from "@/app/lib/server/actions/admin";

const DEFAULT_TERMS = "50% advance payment before work begins; balance on delivery.\nPrices exclude third-party licences and hosting unless listed.\nThis quotation is valid until the date shown.";

export default function QuotationForm({ q, customers, projects, presetCustomer }) {
  const iso = (d) => (d ? new Date(d).toISOString().slice(0, 10) : new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10));
  return (
    <ActionForm action={saveQuotationAction} submit={q ? "Save quotation" : "Create quotation"}>
      {q && <input type="hidden" name="id" value={q.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" name="title" defaultValue={q?.title} required maxLength={160} />
        <Field label="Customer" name="customerId" required defaultValue={q?.customerId || presetCustomer} options={customers.map((c) => ({ value: c.id, label: c.companyName || c.contactName }))} />
        <Field label="Project (optional)" name="projectId" defaultValue={q?.projectId || ""} options={[{ value: "", label: "None" }, ...projects.map((p) => ({ value: p.id, label: `${p.name} (${p.customer.companyName || p.customer.contactName})` }))]} />
        <Field label="Currency" name="currency" defaultValue={q?.currency || "LKR"} options={["LKR", "USD"]} />
        <Field label="Valid until" name="validUntil" type="date" defaultValue={iso(q?.validUntil)} />
      </div>
      <ItemsEditor currency={q?.currency || "LKR"} discount={q?.discount?.toString() || "0"} taxRate={q?.taxRate?.toString() || "0"} initial={q?.items?.map((i) => ({ description: i.description, quantity: i.quantity.toString(), unitPrice: i.unitPrice.toString() })) || []} />
      <Field label="Terms and conditions" name="terms" rows={4} defaultValue={q?.terms ?? DEFAULT_TERMS} />
    </ActionForm>
  );
}
