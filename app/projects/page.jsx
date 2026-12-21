import { PageHero } from "@/app/components/ui/Section";
import { ProjectCard, CTABand } from "@/app/components/blocks";
import TrackedLink from "@/app/components/TrackedLink";
import ProjectGrid from "./ProjectGrid";
import { publishedProjects, projectCategories } from "@/app/lib/projects";
import { db } from "@/app/lib/server/db";
import { renderMarkdown } from "@/app/lib/markdown";
import { pageMetadata, JsonLd, breadcrumbSchema } from "@/app/lib/seo";

export const metadata = pageMetadata({
  title: "Projects & Case Studies",
  description:
    "Case studies of websites, e-commerce platforms and business systems designed and developed by SmartInnovate for clients in Sri Lanka.",
  path: "/projects",
});

const crumbs = [{ name: "Home", href: "/" }, { name: "Projects", href: "/projects" }];

export const revalidate = 300;

async function extraEntries() {
  if (!process.env.DATABASE_URL) return [];
  return db.portfolioProject.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ sort: "asc" }, { updatedAt: "desc" }] }).catch(() => []);
}

export default async function ProjectsPage() {
  const extra = await extraEntries();
  const items = publishedProjects.map((p, i) => ({
    slug: p.slug,
    category: p.category,
    node: <ProjectCard project={p} priority={i < 3} />,
  }));
  return (
    <>
      <JsonLd data={breadcrumbSchema(crumbs)} />
      <PageHero
        breadcrumbs={crumbs}
        eyebrow="Portfolio"
        title="Projects we’ve designed and built"
        intro="Real platforms in use by our clients. Each case study explains the problem, what we built and the technology behind it."
      >
        <TrackedLink href="/get-started" event="quote_start" params={{ location: "projects_hero" }} className="btn btn-primary">
          Start your project
        </TrackedLink>
      </PageHero>

      <section className="section bg-surface">
        <div className="container-site">
          <ProjectGrid categories={projectCategories} items={items} />
          {extra.length > 0 && (
            <div className="mt-16">
              <h2 className="text-2xl font-bold">More of our work</h2>
              <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {extra.map((p) => (
                  <li key={p.id} className="card overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.imageKey && <img src={`/media/${p.imageKey}`} alt={`${p.title} screenshot`} loading="lazy" className="aspect-[16/10] w-full object-cover" />}
                    <div className="p-6">
                      <h3 className="text-lg font-bold">{p.title}</h3>
                      <p className="mt-2 text-ink-soft">{p.summary}</p>
                      {p.body && <div className="prose-site mt-3 text-sm" dangerouslySetInnerHTML={{ __html: renderMarkdown(p.body) }} />}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-12 max-w-2xl text-sm text-ink-muted">
            Some of our enterprise and industrial work runs on private networks and is covered by client
            confidentiality. Ask us for a private walkthrough of relevant systems.
          </p>
        </div>
      </section>

      <CTABand location="projects_cta" title="Want results like these?" />
    </>
  );
}
