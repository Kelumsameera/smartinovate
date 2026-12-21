import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { PageHeader, Panel, Pill, Table, Empty, fmtDateTime } from "@/app/components/app/ui";

export const metadata = { title: "Pages" };

// Pages with these slugs replace the built-in text of the matching website page when published.
const KNOWN = { privacy: "/privacy", terms: "/terms" };

export default async function Pages() {
  await requirePage("content.write", "/admin/content");
  const rows = await db.contentPage.findMany({ orderBy: { updatedAt: "desc" }, include: { _count: { select: { revisions: true } } } });
  return (
    <>
      <PageHeader title="Pages" description="Legal pages and other standalone pages. Published pages are live at /pages/<slug>; the slugs privacy and terms replace the built-in Privacy Policy and Terms text." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Pages" }]} actions={<Link href="/admin/content/new" className="btn btn-sm btn-primary">New page</Link>} />
      <Panel pad={false}>
        <Table caption="Pages" rows={rows} empty={<Empty title="No pages yet" text="Create a page with slug “terms” or “privacy” to manage those texts here." />} columns={[
          { key: "title", label: "Title", render: (p) => <Link className="font-semibold text-brand-blue" href={`/admin/content/${p.id}`}>{p.title}</Link> },
          { key: "slug", label: "URL", render: (p) => <code className="text-xs">{KNOWN[p.slug] || `/pages/${p.slug}`}</code> },
          { key: "status", label: "Status", render: (p) => <Pill status={p.status} /> },
          { key: "rev", label: "Revisions", render: (p) => p._count.revisions },
          { key: "updated", label: "Updated", render: (p) => fmtDateTime(p.updatedAt) },
        ]} />
      </Panel>
    </>
  );
}
