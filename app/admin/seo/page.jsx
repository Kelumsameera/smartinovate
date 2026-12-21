import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { PageHeader, Panel, Pill, Table, Empty } from "@/app/components/app/ui";
import { SITE_URL } from "@/app/lib/site";

export const metadata = { title: "SEO" };

const check = (title, desc) => {
  const issues = [];
  if (!title) issues.push("no SEO title");
  else if (title.length > 70) issues.push("title over 70 characters");
  if (!desc) issues.push("no description");
  else if (desc.length > 170) issues.push("description over 170 characters");
  return issues;
};

export default async function Seo() {
  await requirePage("content.write", "/admin/seo");
  const [pages, posts] = await Promise.all([db.contentPage.findMany({ where: { status: "PUBLISHED" } }), db.blogPost.findMany({ where: { status: "PUBLISHED" } })]);
  const rows = [
    ...pages.map((p) => ({ id: p.id, kind: "Page", title: p.title, url: ["privacy", "terms"].includes(p.slug) ? `/${p.slug}` : `/pages/${p.slug}`, edit: `/admin/content/${p.id}`, issues: check(p.seoTitle || p.title, p.seoDescription) })),
    ...posts.map((p) => ({ id: p.id, kind: "Blog post", title: p.title, url: `/blog/${p.slug}`, edit: `/admin/blog/${p.id}`, issues: check(p.title, p.excerpt) })),
  ];
  return (
    <>
      <PageHeader title="SEO" description="Checks for database-managed content. Service, solution and project pages have hand-written metadata in code." crumbs={[{ label: "Admin", href: "/admin" }, { label: "SEO" }]} />
      <Panel title="Site" className="mb-6">
        <ul className="space-y-1.5 text-sm">
          <li>Canonical base URL: <code>{SITE_URL}</code> (set by <code>NEXT_PUBLIC_SITE_URL</code>)</li>
          <li><a className="text-brand-blue" href="/sitemap.xml" target="_blank" rel="noopener">sitemap.xml</a> includes published pages and blog posts automatically.</li>
          <li><a className="text-brand-blue" href="/robots.txt" target="_blank" rel="noopener">robots.txt</a> blocks /admin, /portal, /api and the sign-in pages; those pages also send noindex.</li>
        </ul>
      </Panel>
      <Panel pad={false}>
        <Table caption="Published content" rows={rows} empty={<Empty title="No published database content" />} columns={[
          { key: "title", label: "Title", render: (r) => <Link className="font-semibold text-brand-blue" href={r.edit}>{r.title}</Link> },
          { key: "kind", label: "Type" },
          { key: "url", label: "URL", render: (r) => <code className="text-xs">{r.url}</code> },
          { key: "issues", label: "Checks", render: (r) => r.issues.length ? <Pill tone="amber">{r.issues.join(", ")}</Pill> : <Pill tone="green">OK</Pill> },
        ]} />
      </Panel>
    </>
  );
}
