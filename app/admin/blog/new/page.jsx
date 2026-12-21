import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { PageHeader, Panel } from "@/app/components/app/ui";
import BlogForm from "../BlogForm";

export const metadata = { title: "New post" };

export default async function NewPost() {
  await requirePage("content.write", "/admin/blog/new");
  const media = await db.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <>
      <PageHeader title="New post" crumbs={[{ label: "Admin", href: "/admin" }, { label: "Blog", href: "/admin/blog" }, { label: "New" }]} />
      <Panel className="max-w-4xl"><BlogForm media={media} /></Panel>
    </>
  );
}
