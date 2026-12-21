import { Field } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import { saveCustomerAction } from "@/app/lib/server/actions/admin";

export default function CustomerForm({ customer }) {
  const c = customer || {};
  return (
    <ActionForm action={saveCustomerAction} submit={customer ? "Save customer" : "Create customer"}>
      {customer && <input type="hidden" name="id" value={c.id} />}
      <Field label="Contact name" name="contactName" defaultValue={c.contactName} required maxLength={120} />
      <Field label="Email" name="email" type="email" defaultValue={c.email} required />
      <Field label="Company" name="companyName" defaultValue={c.companyName} maxLength={120} />
      <Field label="Phone" name="phone" defaultValue={c.phone} maxLength={30} />
      <Field label="Address" name="address" defaultValue={c.address} rows={2} maxLength={300} />
      <Field label="Default currency" name="currency" defaultValue={c.currency || "LKR"} options={["LKR", "USD"]} />
    </ActionForm>
  );
}
