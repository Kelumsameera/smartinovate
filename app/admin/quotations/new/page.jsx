import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { PageHeader, Panel } from "@/app/components/app/ui";
import QuotationForm from "../QuotationForm";

export const metadata = { title: "New quotation" };

export default async function NewQuotation({ searchParams }) {
  await requirePage("finance.write", "/admin/quotations/new");
  const sp = await searchParams;
  const [customers, projects] = await Promise.all([
    db.customer.findMany({ where: { deletedAt: null }, orderBy: { companyName: "asc" } }),
    db.project.findMany({ where: { deletedAt: null, status: { notIn: ["COMPLETED", "CANCELLED"] } }, include: { customer: true } }),
  ]);
  return (
    <>
      <PageHeader title="New quotation" crumbs={[{ label: "Admin", href: "/admin" }, { label: "Quotations", href: "/admin/quotations" }, { label: "New" }]} />
      <Panel className="max-w-4xl"><QuotationForm customers={customers} projects={projects} presetCustomer={sp.customer} /></Panel>
    </>
  );
}
