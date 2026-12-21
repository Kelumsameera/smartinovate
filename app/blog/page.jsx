import Link from "next/link";
import { PageHero } from "@/app/components/ui/Section";
import { pageMetadata } from "@/app/lib/seo";
import { db } from "@/app/lib/server/db";

export const metadata = pageMetadata({ title: "Blog", description: "Articles from the SmartInnovate team on software, automation and digital projects.", path: "/blog" });
export const revalidate = 300;

export default async function Blog() {
  const posts = await db.blogPost.findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" } }).catch(() => []);
  return (
    <>
      <PageHero breadcrumbs={[{ name: "Home", href: "/" }, { name: "Blog", href: "/blog" }]} eyebrow="Insights" title="Blog" />
      <section className="section">
        <div className="container-site">
          {posts.length ? (
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <li key={p.id} className="card card-hover overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.coverKey && <img src={`/media/${p.coverKey}`} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />}
                  <div className="p-6">
                    <p className="text-xs text-ink-soft">{p.publishedAt?.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>
                    <h2 className="mt-2 text-xl font-bold"><Link href={`/blog/${p.slug}`} className="hover:text-brand-blue">{p.title}</Link></h2>
                    {p.excerpt && <p className="mt-2 text-ink-soft">{p.excerpt}</p>}
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="text-ink-soft">No articles have been published yet.</p>}
        </div>
      </section>
    </>
  );
}
