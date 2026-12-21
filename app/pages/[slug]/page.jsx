import { notFound } from "next/navigation";
import { PageHero } from "@/app/components/ui/Section";
import { db } from "@/app/lib/server/db";
import { renderMarkdown } from "@/app/lib/markdown";
import { currentUser } from "@/app/lib/server/session";
import { can } from "@/app/lib/platform/rbac";

export const dynamic = "force-dynamic";

async function load(slug, preview) {
  const page = await db.contentPage.findUnique({ where: { slug } }).catch(() => null);
  if (!page) return null;
  if (page.status === "PUBLISHED") return page;
  // Drafts are visible only to content managers, as a preview.
  if (preview && can(await currentUser(), "content.write")) return page;
  return null;
}

export async function generateMetadata({ params, searchParams }) {
  const page = await load((await params).slug, (await searchParams).preview);
  if (!page) return {};
  return { title: page.seoTitle || page.title, description: page.seoDescription || undefined, alternates: { canonical: `/pages/${page.slug}` }, robots: page.status === "PUBLISHED" ? undefined : { index: false } };
}

export default async function CmsPage({ params, searchParams }) {
  const page = await load((await params).slug, (await searchParams).preview);
  if (!page) notFound();
  return (
    <>
      <PageHero eyebrow={page.status === "PUBLISHED" ? "SmartInnovate" : "Draft preview"} title={page.title} />
      <section className="container-site pb-24"><article className="prose-site mx-auto max-w-3xl" dangerouslySetInnerHTML={{ __html: renderMarkdown(page.body) }} /></section>
    </>
  );
}
