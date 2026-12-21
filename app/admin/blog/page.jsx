import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { PageHeader, Panel, Pill, Table, Empty, fmtDate } from "@/app/components/app/ui";

export const metadata = { title: "Blog" };

export default async function Blog() {
  await requirePage("content.write", "/admin/blog");
  const rows = await db.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
  return (
    <>
      <PageHeader title="Blog" description="Published posts appear at /blog." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Blog" }]} actions={<Link href="/admin/blog/new" className="btn btn-sm btn-primary">New post</Link>} />
      <Panel pad={false}>
        <Table caption="Blog posts" rows={rows} empty={<Empty title="No posts yet" />} columns={[
          { key: "title", label: "Title", render: (p) => <Link className="font-semibold text-brand-blue" href={`/admin/blog/${p.id}`}>{p.title}</Link> },
          { key: "slug", label: "URL", render: (p) => <code className="text-xs">/blog/{p.slug}</code> },
          { key: "status", label: "Status", render: (p) => <Pill status={p.status} /> },
          { key: "pub", label: "Published", render: (p) => fmtDate(p.publishedAt) },
        ]} />
      </Panel>
    </>
  );
}
