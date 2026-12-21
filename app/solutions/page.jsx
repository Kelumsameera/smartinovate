import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero, SectionHeader } from "@/app/components/ui/Section";
import { IconTile } from "@/app/components/ui/Icon";
import { CTABand } from "@/app/components/blocks";
import Reveal from "@/app/components/Reveal";
import TrackedLink from "@/app/components/TrackedLink";
import { solutions } from "@/app/lib/solutions";
import { pageMetadata, JsonLd, breadcrumbSchema } from "@/app/lib/seo";

export const metadata = pageMetadata({
  title: "Business Solutions: ERP, POS, LMS & Industrial IoT",
  description:
    "Ready-to-tailor business solutions from SmartInnovate: ERP and POS systems, learning management systems, industrial IoT monitoring and enterprise operations software.",
  path: "/solutions",
});

const crumbs = [{ name: "Home", href: "/" }, { name: "Solutions", href: "/solutions" }];

export default function SolutionsPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema(crumbs)} />
      <PageHero
        breadcrumbs={crumbs}
        eyebrow="Solutions"
        title="Solutions for common business challenges"
        intro="Proven system designs that we tailor to your organisation — so you start from a working foundation instead of a blank page."
      >
        <TrackedLink href="/get-started" event="quote_start" params={{ location: "solutions_hero" }} className="btn btn-primary">Request a Quote</TrackedLink>
      </PageHero>

      <section className="section">
        <div className="container-site">
          <SectionHeader eyebrow="Solution areas" title="Choose the area closest to your need" />
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {solutions.map((s, i) => (
              <Reveal key={s.slug} delay={(i % 2) * 80} className="h-full">
                <Link href={`/solutions/${s.slug}`} className="card card-hover group flex h-full flex-col p-7 sm:p-8">
                  <IconTile name={s.icon} accent={i % 2 ? "green" : "blue"} size="lg" />
                  <h2 className="mt-6 text-2xl font-bold">{s.title}</h2>
                  <p className="mt-3 text-ink-muted">{s.summary}</p>
                  <ul className="mt-5 flex flex-wrap gap-1.5">
                    {s.modules.slice(0, 4).map((m) => <li key={m.title} className="chip">{m.title}</li>)}
                  </ul>
                  <span className="mt-auto flex items-center gap-1.5 pt-7 font-semibold text-brand-blue">
                    Explore solution <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <CTABand location="solutions_cta" />
    </>
  );
}
