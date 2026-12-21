/**
 * Reusable page blocks shared by the homepage and internal pages.
 * All are Server Components; interactive bits use TrackedLink.
 */
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Quote } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import {
  SiNextdotjs, SiReact, SiNodedotjs, SiTailwindcss, SiMongodb, SiPostgresql, SiFlutter,
  SiAndroid, SiFirebase, SiDocker, SiVercel, SiAmazonwebservices, SiPython, SiEspressif,
  SiArduino, SiMqtt, SiGrafana, SiNodered, SiLinux, SiGithubactions,
} from "react-icons/si";
import { IconTile, Icon } from "./ui/Icon";
import { SectionHeader } from "./ui/Section";
import TrackedLink from "./TrackedLink";
import Reveal from "./Reveal";
import { serviceHref } from "@/app/lib/services";
import { whatsappLink } from "@/app/lib/site";
import { projectStatus } from "@/app/lib/projects";

/* ---------------- Services ---------------- */

export function ServiceCard({ service, index = 0 }) {
  return (
    <Reveal delay={(index % 3) * 80} className="h-full">
      <Link
        href={serviceHref(service)}
        className="card card-hover group flex h-full flex-col p-6 sm:p-7"
      >
        <IconTile name={service.icon} accent={service.accent} />
        <h3 className="mt-5 text-lg font-bold">{service.title}</h3>
        <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-muted">{service.summary}</p>
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {service.capabilities.slice(0, 3).map((c) => (
            <li key={c} className="chip">{c}</li>
          ))}
        </ul>
        <span className="mt-auto flex items-center gap-1.5 pt-6 text-sm font-semibold text-brand-blue">
          Learn more
          <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
          <span className="sr-only">about {service.title}</span>
        </span>
      </Link>
    </Reveal>
  );
}

/* ---------------- Projects ---------------- */

export function ProjectCard({ project, priority = false }) {
  return (
    <article className="card card-hover group flex h-full flex-col overflow-hidden">
      <Link href={`/projects/${project.slug}`} className="block" tabIndex={-1} aria-hidden="true">
        <div
          className="relative aspect-[16/10] overflow-hidden border-b border-line"
          style={project.theme ? { background: `linear-gradient(135deg, ${project.theme.from}, ${project.theme.to})` } : undefined}
        >
          <div className="absolute inset-x-[7%] top-[9%] bottom-0 overflow-hidden rounded-t-lg shadow-lift ring-1 ring-white/15 transition-transform duration-500 group-hover:-translate-y-1.5">
            <Image
              src={project.image}
              alt=""
              fill
              priority={priority}
              sizes="(min-width: 1024px) 360px, (min-width: 640px) 45vw, 90vw"
              className="object-cover object-top"
            />
          </div>
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold tracking-wider text-brand-blue uppercase">{project.category}</p>
          {project.status && <StatusBadge status={project.status} />}
        </div>
        <h3 className="mt-2 text-lg font-bold">
          <Link href={`/projects/${project.slug}`} className="hover:text-brand-blue">
            {project.title}
          </Link>
        </h3>
        <p className="mt-2 text-[0.95rem] text-ink-muted">{project.tagline}</p>
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {project.tech.map((t) => <li key={t} className="chip">{t}</li>)}
        </ul>
        <div className="mt-auto flex flex-wrap items-center gap-4 pt-6 text-sm font-semibold">
          <Link href={`/projects/${project.slug}`} className="flex items-center gap-1.5 text-brand-blue hover:underline">
            View case study <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          {project.liveUrl && (
            <TrackedLink
              href={project.liveUrl}
              event="view_project"
              params={{ project: project.slug, location: "card_live_link" }}
              className="flex items-center gap-1 text-ink-soft hover:text-ink"
            >
              Live site <ArrowUpRight aria-hidden="true" className="size-4" />
              <span className="sr-only">(opens in a new tab)</span>
            </TrackedLink>
          )}
        </div>
      </div>
    </article>
  );
}

/** Delivery status label (completed, prototype, in development). */
export function StatusBadge({ status, onDark = false }) {
  const s = projectStatus[status];
  if (!s) return null;
  return <span className={`status-badge status-${s.tone} ${onDark ? "status-on-dark" : ""}`}>{s.label}</span>;
}

/* ---------------- Process ---------------- */

const steps = [
  { icon: "search", title: "Discovery", text: "We learn your goals, users and constraints." },
  { icon: "clipboard", title: "Planning", text: "Scope, architecture and a clear estimate." },
  { icon: "pen", title: "UI/UX Design", text: "Wireframes and visual design you approve." },
  { icon: "terminal", title: "Development", text: "Built in iterations with regular demos." },
  { icon: "flask", title: "Testing", text: "Functional, device and security checks." },
  { icon: "rocket", title: "Deployment", text: "Launch, data migration and handover." },
  { icon: "support", title: "Support", text: "Maintenance and improvements after launch." },
];

export function ProcessSteps({ dark = true }) {
  return (
    <ol className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-7 lg:gap-3">
      <span aria-hidden="true" className={`absolute top-7 right-[7%] left-[7%] hidden h-px lg:block ${dark ? "bg-linear-to-r from-brand-cyan/10 via-brand-cyan/50 to-brand-emerald/10" : "bg-line"}`} />
      {steps.map((s, i) => (
        <Reveal as="li" key={s.title} delay={i * 60} className="relative flex gap-4 lg:flex-col lg:items-center lg:text-center">
          <span className={`relative z-10 flex size-14 shrink-0 items-center justify-center rounded-2xl ring-1 ${dark ? "bg-navy-800 text-brand-cyan ring-white/15" : "bg-white text-brand-blue ring-line shadow-card"}`}>
            <Icon name={s.icon} className="size-6" />
            <span className={`absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full text-[11px] font-bold ${dark ? "bg-brand-emerald text-navy-950" : "bg-navy-900 text-white"}`}>
              {i + 1}
            </span>
          </span>
          <div>
            <h3 className={`text-base font-bold ${dark ? "text-white" : ""}`}>{s.title}</h3>
            <p className={`mt-1 text-sm ${dark ? "text-slate-300" : "text-ink-muted"}`}>{s.text}</p>
          </div>
        </Reveal>
      ))}
    </ol>
  );
}

/* ---------------- Technologies ---------------- */

const tech = [
  ["Next.js", SiNextdotjs], ["React", SiReact], ["Node.js", SiNodedotjs], ["Tailwind CSS", SiTailwindcss],
  ["MongoDB", SiMongodb], ["PostgreSQL", SiPostgresql], ["Flutter", SiFlutter], ["Android", SiAndroid],
  ["Firebase", SiFirebase], ["Docker", SiDocker], ["Vercel", SiVercel], ["AWS", SiAmazonwebservices],
  ["Python", SiPython], ["ESP32", SiEspressif], ["Arduino", SiArduino], ["MQTT", SiMqtt],
  ["Node-RED", SiNodered], ["Grafana", SiGrafana], ["Linux", SiLinux], ["GitHub Actions", SiGithubactions],
];

export function Technologies() {
  return (
    <section className="section bg-surface" aria-labelledby="tech-heading">
      <div className="container-site">
        <SectionHeader
          eyebrow="Technology"
          id="tech-heading"
          title="Technologies We Use"
          intro="Proven, well-supported tools chosen for each project’s requirements. Trademarks belong to their respective owners; listing a technology does not imply a partnership."
          align="center"
        />
        <ul className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {tech.map(([name, Logo]) => (
            <li key={name} className="flex items-center gap-3 rounded-2xl border border-black/5 bg-white/70 backdrop-blur-xl px-4 py-3.5 text-sm font-semibold text-ink-soft">
              <Logo aria-hidden="true" className="size-5 shrink-0 text-navy-800" />
              {name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------------- Testimonial ---------------- */

/**
 * Only owner-approved testimonials from real clients belong here.
 * The previous site listed four reviews; three could not be linked to a
 * verifiable project and were removed pending owner confirmation.
 */
const testimonials = [
  {
    quote:
      "SmartInnovate team delivered our camx.lk website with excellent design, performance and professionalism. The team was responsive and technically strong throughout the project. Highly recommended for web development and digital solutions.",
    name: "Kalana Kavinda",
    role: "CEO, CAMX Secure",
    project: "/projects/camx-security",
  },
];

export function Testimonials() {
  if (!testimonials.length) return null;
  return (
    <section className="section" aria-labelledby="testimonials-heading">
      <div className="container-site">
        <SectionHeader eyebrow="Client feedback" id="testimonials-heading" title="What our clients say" align="center" />
        <div className="mx-auto mt-12 grid max-w-4xl gap-6">
          {testimonials.map((t) => (
            <figure key={t.name} className="card relative overflow-hidden p-8 sm:p-12">
              <Quote aria-hidden="true" className="absolute top-6 right-6 size-16 text-surface-2" />
              <blockquote className="relative text-lg leading-relaxed text-ink sm:text-xl">“{t.quote}”</blockquote>
              <figcaption className="relative mt-8 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-bold">{t.name}</p>
                  <p className="text-sm text-ink-muted">{t.role}</p>
                </div>
                {t.project && (
                  <Link href={t.project} className="flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:underline">
                    See the project <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Final CTA ---------------- */

export function CTABand({
  title = "Have a project in mind?",
  text = "Tell us what you want to build. We’ll review your requirements and reply with practical next steps — no obligation.",
  location = "cta_band",
}) {
  return (
    <section className="section">
      <div className="container-site">
        <div className="bg-tech on-dark relative overflow-hidden rounded-[1.75rem] px-6 py-14 sm:px-12 lg:px-16 lg:py-16">
          <div aria-hidden="true" className="grid-pattern-dark absolute inset-0 [mask-image:radial-gradient(ellipse_at_right,black,transparent_70%)]" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <h2 className="text-3xl font-bold sm:text-4xl">{title}</h2>
              <p className="mt-4 max-w-2xl text-lg text-slate-300">{text}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
              <TrackedLink href="/get-started" event="quote_start" params={{ location }} className="btn btn-primary">
                Request a Quote <ArrowRight aria-hidden="true" className="size-4" />
              </TrackedLink>
              <TrackedLink
                href={whatsappLink("Hello SmartInnovate, I'd like to discuss a project.")}
                event="whatsapp_click"
                params={{ location }}
                className="btn btn-whatsapp"
              >
                <FaWhatsapp aria-hidden="true" className="size-5" /> Chat on WhatsApp
              </TrackedLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
