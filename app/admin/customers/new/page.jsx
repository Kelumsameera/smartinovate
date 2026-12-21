import { requirePage } from "@/app/lib/server/session";
import { PageHeader, Panel } from "@/app/components/app/ui";
import CustomerForm from "../CustomerForm";

export const metadata = { title: "Add customer" };

export default async function NewCustomer() {
  await requirePage("customers.write", "/admin/customers/new");
  return (
    <>
      <PageHeader title="Add customer" description="When this person registers with the same email, their portal account is linked to this record automatically." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Customers", href: "/admin/customers" }, { label: "New" }]} />
      <Panel className="max-w-2xl"><CustomerForm /></Panel>
    </>
  );
}
