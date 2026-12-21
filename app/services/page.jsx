import { ServiceCard, ProcessSteps, CTABand } from "@/app/components/blocks";
import { PageHero, SectionHeader } from "@/app/components/ui/Section";
import TrackedLink from "@/app/components/TrackedLink";
import { services } from "@/app/lib/services";
import { pageMetadata, JsonLd, breadcrumbSchema } from "@/app/lib/seo";

export const metadata = pageMetadata({
  title: "Software, Web, Mobile, IoT & Automation Services",
  description:
    "Explore SmartInnovate services: custom software, website and mobile app development, e-commerce, ERP/POS, IoT, industrial automation, cloud and IT consulting in Sri Lanka.",
  path: "/services",
  keywords: ["software development services Sri Lanka", "IT services Sri Lanka", "automation services Sri Lanka"],
});

const crumbs = [{ name: "Home", href: "/" }, { name: "Services", href: "/services" }];

export default function ServicesPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema(crumbs)} />
      <PageHero
        breadcrumbs={crumbs}
        eyebrow="Services"
        title="Technology services built around your business"
        intro="Choose a single service or combine several. We handle the full stack — from interface design to cloud hosting, devices and control systems."
      >
        <TrackedLink href="/get-started" event="quote_start" params={{ location: "services_hero" }} className="btn btn-primary">
          Request a Quote
        </TrackedLink>
        <TrackedLink href="/contact" className="btn btn-ghost-light">Talk to an engineer</TrackedLink>
      </PageHero>

      <section className="section" aria-labelledby="all-services">
        <div className="container-site">
          <SectionHeader id="all-services" eyebrow="Our capabilities" title="Nine areas of expertise, one accountable team" />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s, i) => <ServiceCard key={s.slug} service={s} index={i} />)}
          </div>
        </div>
      </section>

      <section className="section bg-tech on-dark" aria-labelledby="svc-process">
        <div className="container-site">
          <SectionHeader id="svc-process" eyebrow="How we work" title="The same clear process for every service" align="center" />
          <div className="mt-14"><ProcessSteps /></div>
        </div>
      </section>

      <CTABand location="services_cta" />
    </>
  );
}
