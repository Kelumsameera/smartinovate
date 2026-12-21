import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero, SectionHeader } from "@/app/components/ui/Section";
import { IconTile } from "@/app/components/ui/Icon";
import { CTABand, ProcessSteps } from "@/app/components/blocks";
import Reveal from "@/app/components/Reveal";
import TrackedLink from "@/app/components/TrackedLink";
import { site } from "@/app/lib/site";
import { pageMetadata, JsonLd, breadcrumbSchema } from "@/app/lib/seo";

export const metadata = pageMetadata({
  title: "About Us",
  description:
    "SmartInnovate is a Sri Lankan technology company combining software development with industrial automation and IoT engineering to build practical business solutions.",
  path: "/about",
});

const crumbs = [{ name: "Home", href: "/" }, { name: "About", href: "/about" }];

const values = [
  { icon: "shield", title: "Integrity", text: "Honest advice, clear estimates and transparent communication." },
  { icon: "rocket", title: "Innovation", text: "Modern, well-supported technology chosen for long-term value." },
  { icon: "layers", title: "Quality", text: "Reviewed code, tested releases and documented handovers." },
  { icon: "users", title: "Client success", text: "We measure our work by how well it serves your business." },
];

/** Team listed as provided by the owner. Photos can be added to /public/team/. */
const team = [
  {
    name: "Sameera Kelum",
    role: "Founder & Lead Developer",
    bio: "Leads full-stack software development, IoT systems and cloud architecture at SmartInnovate.",
  },
  {
    name: "Chanaka Madushan",
    role: "Automation Engineer",
    bio: "Specialises in industrial automation, PLC programming, SCADA systems and smart manufacturing.",
  },
];

function initials(name) {
  return name.split(" ").map((n) => n[0]).join("").slice(0, 2);
}

export default function AboutPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema(crumbs)} />
      <PageHero
        breadcrumbs={crumbs}
        eyebrow={`About ${site.name}`}
        title="Software and engineering expertise under one roof"
        intro="We are a Sri Lankan technology company that builds digital products and connects them to the real world — from business systems and websites to sensors, machines and control panels."
      />

      <section className="section">
        <div className="container-site grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <SectionHeader eyebrow="Who we are" title="Built by engineers who understand operations" />
            <div className="prose-site mt-6 text-lg">
              <p>
                {site.name} was founded to help organisations replace manual, disconnected processes with reliable
                digital systems. Our team brings together software development and electrical and automation
                engineering experience.
              </p>
              <p>
                That combination lets us deliver projects that other agencies often split between several
                suppliers: a customer-facing website, the internal system behind it, and the equipment-level
                integration on the factory floor.
              </p>
              <p>
                We work with startups, SMEs and larger organisations in Sri Lanka and overseas, and we stay involved
                after launch to support and improve what we build.
              </p>
            </div>
          </div>
          <div className="relative">
            <div className="bg-tech on-dark rounded-3xl p-8 sm:p-10">
              <Image src={site.logo.mark} alt="" width={396} height={512} className="mx-auto h-40 w-auto opacity-95" />
              <dl className="mt-8 grid gap-6 sm:grid-cols-2">
                <div>
                  <dt className="text-sm font-semibold text-brand-cyan">Our vision</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-slate-300">To be a trusted technology partner that helps businesses grow through intelligent, dependable digital solutions.</dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-brand-cyan">Our mission</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-slate-300">To solve real business problems with secure, well-engineered software, IoT and automation — and support it for the long term.</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      <section className="section bg-surface" aria-labelledby="values">
        <div className="container-site">
          <SectionHeader id="values" eyebrow="Our values" title="How we work with clients" align="center" />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v, i) => (
              <Reveal key={v.title} delay={i * 70} className="card p-6">
                <IconTile name={v.icon} accent={i % 2 ? "green" : "blue"} />
                <h3 className="mt-4 text-lg font-bold">{v.title}</h3>
                <p className="mt-2 text-[0.95rem] text-ink-muted">{v.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="team">
        <div className="container-site">
          <SectionHeader id="team" eyebrow="Leadership" title="Meet the team" align="center" />
          <div className="mx-auto mt-12 grid max-w-4xl gap-6 sm:grid-cols-2">
            {team.map((m) => (
              <article key={m.name} className="card flex gap-5 p-6 sm:p-7">
                <span aria-hidden="true" className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-brand-blue to-brand-emerald font-display text-xl font-bold text-white">
                  {initials(m.name)}
                </span>
                <div>
                  <h3 className="text-lg font-bold">{m.name}</h3>
                  <p className="text-sm font-semibold text-brand-blue">{m.role}</p>
                  <p className="mt-3 text-[0.95rem] text-ink-muted">{m.bio}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-tech on-dark" aria-labelledby="about-process">
        <div className="container-site">
          <SectionHeader id="about-process" eyebrow="Our process" title="From first conversation to long-term support" align="center" />
          <div className="mt-14"><ProcessSteps /></div>
          <div className="mt-12 flex flex-wrap justify-center gap-3">
            <TrackedLink href="/get-started" event="quote_start" params={{ location: "about_process" }} className="btn btn-primary">Start a project</TrackedLink>
            <Link href="/projects" className="btn btn-ghost-light">See our work <ArrowRight aria-hidden="true" className="size-4" /></Link>
          </div>
        </div>
      </section>

      <CTABand location="about_cta" title="Let’s build something useful together" />
    </>
  );
}
