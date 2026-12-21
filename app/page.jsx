import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Hero from "./components/home/Hero";
import ReviewsSection from "./components/reviews/ReviewsSection";
import { siteSetting } from "./lib/server/content";
import { ProcessSteps, Testimonials, CTABand } from "./components/blocks";
import ServiceGrid from "./components/home/ServiceGrid";
import PortfolioExplorer from "./components/home/PortfolioExplorer";
import TechEcosystem from "./components/home/TechEcosystem";
import SectionCurve from "./components/ui/SectionCurve";
import { SectionHeader } from "./components/ui/Section";
import { IconTile } from "./components/ui/Icon";
import Reveal from "./components/Reveal";
import { publishedProjects } from "./lib/projects";
import { site } from "./lib/site";
import { pageMetadata } from "./lib/seo";

export const metadata = pageMetadata({
  title: `${site.name} | Software, Web, IoT & Automation Company in Sri Lanka`,
  absoluteTitle: true,
  description:
    "SmartInnovate designs and develops custom software, websites, mobile apps, ERP/POS systems, IoT and industrial automation solutions for businesses in Sri Lanka and worldwide.",
  path: "/",
  keywords: [
    "software company Sri Lanka",
    "web development Sri Lanka",
    "mobile app development Sri Lanka",
    "ERP system Sri Lanka",
    "IoT solutions Sri Lanka",
    "industrial automation Sri Lanka",
  ],
});

const benefits = [
  { icon: "layers", accent: "blue", title: "Tailored engineering", text: "Solutions designed around your processes, not a template you have to adapt to." },
  { icon: "shield", accent: "navy", title: "Secure architecture", text: "Access control, validated inputs and protected secrets are part of the design from day one." },
  { icon: "cloud", accent: "cyan", title: "Scalable systems", text: "Clean architecture that can take on more users, branches and features as you grow." },
  { icon: "users", accent: "green", title: "User-focused design", text: "Interfaces your staff and customers can use confidently with little training." },
  { icon: "eye", accent: "blue", title: "Transparent process", text: "Clear scope, regular demos and direct contact with the engineers building your system." },
  { icon: "support", accent: "green", title: "Long-term support", text: "Maintenance, improvements and technical help after launch, agreed up front." },
];

// Featured order for the explorer: richest real screenshots first.
const featuredOrder = [
  "network-vision-enterprise",
  "gate-pass-management-system",
  "mould-tracker",
  "learning-management-system",
  "camx-security",
  "ecommerce-platform",
  "sri-lanka-tours-driver",
];
const featured = featuredOrder.map((slug) => publishedProjects.find((p) => p.slug === slug)).filter(Boolean);
const techProjects = publishedProjects.map(({ slug, title, tech }) => ({ slug, title, tech }));

export const revalidate = 300;

export default async function HomePage() {
  const hero = await siteSetting("home.hero", null);
  return (
    <>
      <Hero content={hero} />

      <ServiceGrid />
      <SectionCurve from="#0d1117" to="var(--color-surface)" />

      {/* Featured projects */}
      <section className="section bg-surface" aria-labelledby="projects-heading">
        <div className="container-site">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionHeader
              id="projects-heading"
              eyebrow="Featured work"
              title="Explore our work"
              intro="Real interfaces from systems we have designed and built, from live websites to industrial and enterprise platforms."
            />
            <Link href="/projects" className="btn btn-secondary shrink-0 self-start lg:self-auto">
              View all projects <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <div className="mt-12">
            <PortfolioExplorer projects={featured} />
          </div>
        </div>
      </section>

      {/* Why SmartInnovate */}
      <section className="section" aria-labelledby="why-heading">
        <div className="container-site grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeader
              id="why-heading"
              eyebrow={`Why ${site.name}`}
              title="A dependable engineering partner"
              intro="We combine software development with electrical and automation engineering, so we understand both the business process and the equipment behind it."
            />
            <Link href="/about" className="mt-8 inline-flex items-center gap-1.5 font-semibold text-brand-blue hover:underline">
              About our team <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {benefits.map((b, i) => (
              <Reveal key={b.title} delay={(i % 2) * 80} className="card p-6">
                <IconTile name={b.icon} accent={b.accent} />
                <h3 className="mt-4 text-lg font-bold">{b.title}</h3>
                <p className="mt-2 text-[0.95rem] text-ink-muted">{b.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <SectionCurve from="#ffffff" to="#111827" flip />
      {/* Process */}
      <section className="section bg-tech on-dark relative overflow-hidden" aria-labelledby="process-heading">
        <div aria-hidden="true" className="grid-pattern-dark absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="container-site relative">
          <SectionHeader
            id="process-heading"
            eyebrow="How we work"
            title="A clear process from idea to support"
            intro="Every project follows the same transparent steps, so you always know what is happening and what comes next."
            align="center"
          />
          <div className="mt-14">
            <ProcessSteps />
          </div>
        </div>
      </section>

      <SectionCurve from="#111827" to="var(--color-surface)" flip />
      <section className="section bg-surface" aria-labelledby="tech-heading">
        <div className="container-site">
          <SectionHeader
            eyebrow="Technology"
            id="tech-heading"
            title="Our technology ecosystem"
            intro="Proven, well-supported tools chosen for each layer of a system. Trademarks belong to their owners; listing a technology does not imply a partnership."
            align="center"
          />
          <div className="mt-12">
            <TechEcosystem projects={techProjects} />
          </div>
        </div>
      </section>
      <Testimonials />
      <ReviewsSection />
      <CTABand location="home_final_cta" />
    </>
  );
}
