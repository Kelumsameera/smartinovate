import { notFound } from "next/navigation";
import { PageHero } from "@/app/components/ui/Section";
import { db } from "@/app/lib/server/db";
import { renderMarkdown } from "@/app/lib/markdown";
import { currentUser } from "@/app/lib/server/session";
import { can } from "@/app/lib/platform/rbac";
import { JsonLd } from "@/app/lib/seo";
import { absoluteUrl, site } from "@/app/lib/site";

export const dynamic = "force-dynamic";

async function load(slug, preview) {
  const post = await db.blogPost.findUnique({ where: { slug } }).catch(() => null);
  if (!post) return null;
  if (post.status === "PUBLISHED") return post;
  if (preview && can(await currentUser(), "content.write")) return post;
  return null;
}

export async function generateMetadata({ params, searchParams }) {
  const post = await load((await params).slug, (await searchParams).preview);
  if (!post) return {};
  return {
    title: post.title, description: post.excerpt || undefined, alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { type: "article", title: post.title, description: post.excerpt || undefined, publishedTime: post.publishedAt?.toISOString(), images: post.coverKey ? [`/media/${post.coverKey}`] : undefined },
    robots: post.status === "PUBLISHED" ? undefined : { index: false },
  };
}

export default async function Post({ params, searchParams }) {
  const post = await load((await params).slug, (await searchParams).preview);
  if (!post) notFound();
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, description: post.excerpt || undefined, datePublished: post.publishedAt?.toISOString(), dateModified: post.updatedAt.toISOString(), url: absoluteUrl(`/blog/${post.slug}`), publisher: { "@type": "Organization", name: site.name } }} />
      <PageHero breadcrumbs={[{ name: "Home", href: "/" }, { name: "Blog", href: "/blog" }, { name: post.title, href: `/blog/${post.slug}` }]} eyebrow={post.status === "PUBLISHED" ? post.publishedAt?.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "Draft preview"} title={post.title} intro={post.excerpt} />
      <section className="section">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {post.coverKey && <img src={`/media/${post.coverKey}`} alt="" className="container-site mb-10 max-h-[28rem] w-full rounded-3xl object-cover" />}
        <article className="container-site prose-site max-w-3xl" dangerouslySetInnerHTML={{ __html: renderMarkdown(post.body) }} />
      </section>
    </>
  );
}
