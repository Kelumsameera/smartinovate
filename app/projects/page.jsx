import { PageHero } from "@/app/components/ui/Section";
import { ProjectCard, CTABand } from "@/app/components/blocks";
import TrackedLink from "@/app/components/TrackedLink";
import ProjectGrid from "./ProjectGrid";
import { publishedProjects, projectCategories } from "@/app/lib/projects";
import { pageMetadata, JsonLd, breadcrumbSchema } from "@/app/lib/seo";

export const metadata = pageMetadata({
  title: "Projects & Case Studies",
  description:
    "Case studies of websites, e-commerce platforms and business systems designed and developed by SmartInnovate for clients in Sri Lanka.",
  path: "/projects",
});

const crumbs = [{ name: "Home", href: "/" }, { name: "Projects", href: "/projects" }];

export default function ProjectsPage() {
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
