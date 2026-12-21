import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { PageHero, SectionHeader } from "@/app/components/ui/Section";
import { IconTile } from "@/app/components/ui/Icon";
import { CTABand, ProcessSteps } from "@/app/components/blocks";
import Reveal from "@/app/components/Reveal";
import TrackedLink from "@/app/components/TrackedLink";
import ViewEvent from "@/app/components/ViewEvent";
import { solutions, getSolution } from "@/app/lib/solutions";
import { pageMetadata, JsonLd, serviceSchema, breadcrumbSchema } from "@/app/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return solutions.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const s = getSolution(slug);
  if (!s) return {};
  return pageMetadata({
    title: `${s.title} Development in Sri Lanka`,
    description: s.summary,
    path: `/solutions/${s.slug}`,
    keywords: s.keywords,
  });
}

export default async function SolutionPage({ params }) {
  const { slug } = await params;
  const s = getSolution(slug);
  if (!s) notFound();
  const path = `/solutions/${s.slug}`;
  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Solutions", href: "/solutions" },
    { name: s.title, href: path },
  ];
  const others = solutions.filter((x) => x.slug !== s.slug);

  return (
    <>
      <JsonLd data={serviceSchema({ name: s.title, description: s.summary, path })} />
      <JsonLd data={breadcrumbSchema(crumbs)} />
      <ViewEvent event="view_service" params={{ service: s.slug }} />

      <PageHero breadcrumbs={crumbs} eyebrow="Solution" title={s.title} intro={s.summary}>
        <TrackedLink href={`/get-started?service=${encodeURIComponent(s.title)}`} event="quote_start" params={{ location: "solution_hero", service: s.slug }} className="btn btn-primary">
          Request a Quote
        </TrackedLink>
        <TrackedLink href="/contact" className="btn btn-ghost-light">Book a consultation</TrackedLink>
      </PageHero>

      <section className="section">
        <div className="container-site grid gap-6 lg:grid-cols-2">
          <div className="card p-8">
            <p className="eyebrow">The challenge</p>
            <p className="mt-4 text-lg leading-relaxed text-ink-soft">{s.problem}</p>
          </div>
          <div className="card border-brand-blue/30 bg-linear-to-br from-white to-surface p-8">
            <p className="eyebrow">Our approach</p>
            <p className="mt-4 text-lg leading-relaxed text-ink-soft">{s.approach}</p>
          </div>
        </div>
      </section>

      <section className="section bg-surface pt-0 sm:pt-0 lg:pt-0" aria-labelledby="modules">
        <div className="container-site pt-16 lg:pt-20">
          <SectionHeader id="modules" eyebrow="Modules" title="What the system can include" intro="Modules are selected and configured for your organisation — you only pay for what you need." />
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {s.modules.map((m, i) => (
              <Reveal as="li" key={m.title} delay={(i % 3) * 70} className="card p-6">
                <div className="flex items-center gap-3">
                  <CheckCircle2 aria-hidden="true" className="size-5 text-brand-emerald" />
                  <h3 className="text-lg font-bold">{m.title}</h3>
                </div>
                <p className="mt-3 text-[0.95rem] text-ink-muted">{m.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="container-site grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div>
            <SectionHeader eyebrow="Who it’s for" title="Built for organisations like yours" />
            <ul className="mt-8 space-y-3">
              {s.audience.map((a) => (
                <li key={a} className="flex items-center gap-3 text-lg text-ink-soft">
                  <span className="size-2 rounded-full bg-linear-to-r from-brand-cyan to-brand-emerald" /> {a}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-tech on-dark rounded-3xl p-8 sm:p-10">
            <h2 className="text-2xl font-bold">Delivery process</h2>
            <div className="mt-8"><ProcessSteps dark /></div>
          </div>
        </div>
      </section>

      <section className="section bg-surface" aria-labelledby="other-solutions">
        <div className="container-site">
          <SectionHeader id="other-solutions" eyebrow="More solutions" title="Explore other solutions" />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {others.map((o) => (
              <Link key={o.slug} href={`/solutions/${o.slug}`} className="card card-hover group flex items-start gap-4 p-6">
                <IconTile name={o.icon} />
                <span>
                  <span className="block font-bold">{o.title}</span>
                  <span className="mt-1 flex items-center gap-1 text-sm font-semibold text-brand-blue">
                    View <ArrowRight aria-hidden="true" className="size-4" />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CTABand location={`solution_${s.slug}`} />
    </>
  );
}
