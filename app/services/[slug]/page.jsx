import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { PageHero, SectionHeader } from "@/app/components/ui/Section";
import { IconTile } from "@/app/components/ui/Icon";
import { CTABand, ServiceCard } from "@/app/components/blocks";
import TrackedLink from "@/app/components/TrackedLink";
import ViewEvent from "@/app/components/ViewEvent";
import { detailServices, getService, services } from "@/app/lib/services";
import { pageMetadata, JsonLd, serviceSchema, breadcrumbSchema } from "@/app/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return detailServices.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const s = getService(slug);
  if (!s) return {};
  return pageMetadata({
    title: `${s.title} in Sri Lanka`,
    description: `${s.summary} ${s.intro}`.slice(0, 158),
    path: `/services/${s.slug}`,
    keywords: s.keywords,
  });
}

export default async function ServiceDetailPage({ params }) {
  const { slug } = await params;
  const s = getService(slug);
  if (!s) notFound();

  const path = `/services/${s.slug}`;
  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Services", href: "/services" },
    { name: s.title, href: path },
  ];
  const related = services.filter((x) => x.slug !== s.slug).slice(0, 3);

  return (
    <>
      <JsonLd data={serviceSchema({ name: s.title, description: s.summary, path })} />
      <JsonLd data={breadcrumbSchema(crumbs)} />
      <ViewEvent event="view_service" params={{ service: s.slug }} />

      <PageHero
        breadcrumbs={crumbs}
        eyebrow="Service"
        title={s.title}
        intro={s.summary}
        aside={
          <div className="hidden justify-self-end lg:block">
            <div className="rounded-3xl bg-white/5 p-8 ring-1 ring-white/10">
              <IconTile name={s.icon} accent={s.accent} size="lg" />
              <ul className="mt-6 space-y-3">
                {s.capabilities.slice(0, 4).map((c) => (
                  <li key={c} className="flex items-center gap-3 text-sm text-slate-200">
                    <CheckCircle2 aria-hidden="true" className="size-4 text-brand-emerald" /> {c}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        }
      >
        <TrackedLink href={`/get-started?service=${encodeURIComponent(s.title)}`} event="quote_start" params={{ location: "service_hero", service: s.slug }} className="btn btn-primary">
          Request a Quote
        </TrackedLink>
        <TrackedLink href="/projects" className="btn btn-ghost-light">See our work</TrackedLink>
      </PageHero>

      <section className="section">
        <div className="container-site grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
          <div>
            <SectionHeader eyebrow="Overview" title={`How we approach ${s.short.toLowerCase()}`} />
            <p className="mt-5 text-lg leading-relaxed text-ink-soft">{s.intro}</p>

            <h2 className="mt-12 text-2xl font-bold">What we deliver</h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {s.capabilities.map((c) => (
                <li key={c} className="flex gap-3 rounded-2xl border border-black/5 bg-white/70 backdrop-blur-xl p-4">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-emerald" />
                  <span className="text-ink-soft">{c}</span>
                </li>
              ))}
            </ul>

            {s.useCases?.length > 0 && (
              <>
                <h2 className="mt-12 text-2xl font-bold">Typical use cases</h2>
                <ul className="mt-6 space-y-3">
                  {s.useCases.map((u) => (
                    <li key={u} className="flex gap-3 text-ink-soft">
                      <ArrowRight aria-hidden="true" className="mt-1 size-4 shrink-0 text-brand-blue" /> {u}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
            {s.deliverables?.length > 0 && (
              <div className="card p-6">
                <h2 className="text-lg font-bold">Project deliverables</h2>
                <ol className="mt-4 space-y-3">
                  {s.deliverables.map((d, i) => (
                    <li key={d} className="flex gap-3 text-sm text-ink-soft">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-bold text-brand-blue ring-1 ring-line">{i + 1}</span>
                      {d}
                    </li>
                  ))}
                </ol>
              </div>
            )}
            <div className="card p-6">
              <h2 className="text-lg font-bold">Technologies</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {s.tech.map((t) => <li key={t} className="chip">{t}</li>)}
              </ul>
            </div>
            <div className="rounded-2xl bg-surface p-6 ring-1 ring-line">
              <h2 className="text-lg font-bold">Discuss your requirements</h2>
              <p className="mt-2 text-sm text-ink-muted">Share a short description and we’ll reply with questions and next steps.</p>
              <Link href={`/get-started?service=${encodeURIComponent(s.title)}`} className="btn btn-primary mt-5 w-full">
                Start a project inquiry
              </Link>
            </div>
          </aside>
        </div>
      </section>

      <section className="section bg-surface" aria-labelledby="related">
        <div className="container-site">
          <SectionHeader id="related" eyebrow="Related" title="Other services" />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r, i) => <ServiceCard key={r.slug} service={r} index={i} />)}
          </div>
        </div>
      </section>

      <CTABand location={`service_${s.slug}`} />
    </>
  );
}
