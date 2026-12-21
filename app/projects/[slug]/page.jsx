import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, CheckCircle2, ArrowLeft } from "lucide-react";
import { PageHero } from "@/app/components/ui/Section";
import { DeviceFor } from "@/app/components/ui/Devices";
import { ProjectCard, CTABand, StatusBadge } from "@/app/components/blocks";
import TrackedLink from "@/app/components/TrackedLink";
import ViewEvent from "@/app/components/ViewEvent";
import { publishedProjects, getProject } from "@/app/lib/projects";
import { pageMetadata, JsonLd, breadcrumbSchema } from "@/app/lib/seo";
import { absoluteUrl, SITE_URL } from "@/app/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return publishedProjects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) return {};
  return pageMetadata({
    title: `${p.title} — Case Study`,
    description: `${p.tagline}. ${p.solution}`.slice(0, 158),
    path: `/projects/${p.slug}`,
    image: p.image,
  });
}

export default async function ProjectPage({ params }) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) notFound();
  const path = `/projects/${p.slug}`;
  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Projects", href: "/projects" },
    { name: p.title, href: path },
  ];
  const more = publishedProjects.filter((x) => x.slug !== p.slug).slice(0, 2);

  return (
    <>
      <JsonLd data={breadcrumbSchema(crumbs)} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          name: p.title,
          description: p.tagline,
          url: absoluteUrl(path),
          image: absoluteUrl(p.image),
          creator: { "@id": `${SITE_URL}/#organization` },
          ...(p.liveUrl ? { sameAs: p.liveUrl } : {}),
        }}
      />
      <ViewEvent event="view_project" params={{ project: p.slug }} />

      <PageHero breadcrumbs={crumbs} eyebrow={`Case study · ${p.category}`} title={p.title} intro={p.tagline}>
        {p.liveUrl && (
          <TrackedLink href={p.liveUrl} event="view_project" params={{ project: p.slug, location: "case_study_live" }} className="btn btn-primary">
            Visit live site <ArrowUpRight aria-hidden="true" className="size-4" />
            <span className="sr-only">(opens in a new tab)</span>
          </TrackedLink>
        )}
        <Link href="/projects" className="btn btn-ghost-light">
          <ArrowLeft aria-hidden="true" className="size-4" /> All projects
        </Link>
      </PageHero>

      <section className="section pt-12 lg:pt-16">
        <div className="container-site">
          <div
            className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-[1.75rem] px-5 pt-8 pb-6 sm:px-10 sm:pt-12"
            style={{ background: `linear-gradient(135deg, ${p.theme.from}, ${p.theme.to})` }}
          >
            <div aria-hidden="true" className="grid-pattern-dark absolute inset-0 -z-10 opacity-40" />
            <div className={p.shots[0].device === "phone" ? "mx-auto max-w-[16rem]" : "mx-auto max-w-4xl"}>
              <DeviceFor shot={p.shots[0]} alt={`${p.title}: main screen`} url={p.liveUrl} priority sizes="(min-width: 1024px) 896px, 92vw" />
            </div>
            {p.shots.length > 1 && (
              <ul className="mt-10 grid items-end gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {p.shots.slice(1).map((s, i) => (
                  <li key={s.src} className={s.device === "phone" ? "mx-auto w-1/2 max-w-[11rem] sm:w-2/3" : ""}>
                    <DeviceFor shot={s} alt={`${p.title}: screen ${i + 2}`} sizes="(min-width: 1024px) 360px, (min-width: 640px) 45vw, 92vw" prefer={s.device === "phone" ? undefined : "browser"} />
                  </li>
                ))}
              </ul>
            )}
            {p.screenshotNote && <p className="mt-6 text-center text-xs text-white/70">{p.screenshotNote}</p>}
          </div>

          <div className="mx-auto mt-16 grid max-w-5xl gap-12 lg:grid-cols-[1.5fr_1fr]">
            <div className="space-y-10">
              <div>
                <h2 className="text-2xl font-bold">The challenge</h2>
                <p className="mt-4 text-lg leading-relaxed text-ink-soft">{p.problem}</p>
              </div>
              <div>
                <h2 className="text-2xl font-bold">Our solution</h2>
                <p className="mt-4 text-lg leading-relaxed text-ink-soft">{p.solution}</p>
              </div>
              <div>
                <h2 className="text-2xl font-bold">Key features</h2>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-3 rounded-2xl border border-black/5 bg-white/70 p-4 text-ink-soft backdrop-blur-xl">
                      <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-emerald" /> {f}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
              <dl className="card divide-y divide-line">
                <div className="p-5">
                  <dt className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Client</dt>
                  <dd className="mt-1 font-semibold">{p.client}</dd>
                </div>
                <div className="p-5">
                  <dt className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Status</dt>
                  <dd className="mt-1.5"><StatusBadge status={p.status} /></dd>
                </div>
                <div className="p-5">
                  <dt className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Category</dt>
                  <dd className="mt-1 font-semibold">{p.category}</dd>
                </div>
                <div className="p-5">
                  <dt className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Technology</dt>
                  <dd className="mt-2 flex flex-wrap gap-1.5">
                    {p.tech.map((t) => <span key={t} className="chip">{t}</span>)}
                  </dd>
                </div>
                <div className="p-5">
                  <dt className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Live demo</dt>
                  <dd className="mt-1">
                    {p.liveUrl ? (
                      <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand-blue hover:underline">
                        {p.liveUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                        <ArrowUpRight aria-hidden="true" className="size-4" />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    ) : (
                      <span className="text-ink-muted">{p.status === "completed" ? "Available on request" : "Not publicly deployed"}</span>
                    )}
                  </dd>
                </div>
              </dl>
            </aside>
          </div>
        </div>
      </section>

      {more.length > 0 && (
        <section className="section bg-surface" aria-labelledby="more-projects">
          <div className="container-site">
            <h2 id="more-projects" className="text-3xl font-bold">More projects</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {more.map((m) => <ProjectCard key={m.slug} project={m} />)}
            </div>
          </div>
        </section>
      )}

      <CTABand location={`project_${p.slug}`} title="Planning something similar?" />
    </>
  );
}
