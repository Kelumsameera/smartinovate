import { requirePage } from "@/app/lib/server/session";
import { PageHeader, Panel } from "@/app/components/app/ui";
import PageForm from "../PageForm";

export const metadata = { title: "New page" };

export default async function NewPage() {
  await requirePage("content.write", "/admin/content/new");
  return (
    <>
      <PageHeader title="New page" crumbs={[{ label: "Admin", href: "/admin" }, { label: "Pages", href: "/admin/content" }, { label: "New" }]} />
      <Panel className="max-w-4xl"><PageForm /></Panel>
    </>
  );
}
