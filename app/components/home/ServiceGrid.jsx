import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import TiltCard from "@/app/components/TiltCard";
import ServiceVisual from "@/app/components/ServiceVisual";
import Reveal from "@/app/components/Reveal";
import { Icon } from "@/app/components/ui/Icon";
import { SectionHeader } from "@/app/components/ui/Section";
import { services, serviceHref } from "@/app/lib/services";

/** Homepage service grid: dark glass cards with tilt and a per-service illustration. */
export default function ServiceGrid() {
  return (
    <section className="section on-dark relative overflow-hidden bg-navy-950 text-white" aria-labelledby="services-heading">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(50rem_30rem_at_15%_35%,rgb(8_120_209/0.2),transparent_60%)]" />
      <div className="container-site relative">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeader
            id="services-heading"
            eyebrow="What we do"
            title="Engineering services for every stage of your digital journey"
            intro="From a first website to plant-floor automation, one team covers software, hardware integration and the infrastructure in between."
          />
          <Link href="/services" className="btn btn-ghost-light shrink-0 self-start lg:self-auto">
            All services <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {services.map((s, i) => (
            <Reveal as="li" key={s.slug} delay={(i % 4) * 70} className="h-full">
              <TiltCard className="group relative h-full rounded-[var(--radius-panel)]">
                <Link
                  href={serviceHref(s)}
                  className="relative flex h-full flex-col overflow-hidden rounded-[var(--radius-panel)] bg-white/[0.04] p-5 ring-1 ring-white/10 transition-colors hover:bg-white/[0.07] hover:ring-brand-cyan/40 focus-visible:ring-brand-cyan"
                >
                  <span aria-hidden="true" className="tilt-shine pointer-events-none absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100" />
                  <div className="relative -mx-1 rounded-xl bg-linear-to-br from-navy-800/80 to-navy-900/40 p-3 ring-1 ring-white/5">
                    <ServiceVisual slug={s.slug} className="h-24 w-full transition-transform duration-500 group-hover:scale-105" />
                  </div>
                  <div className="mt-5 flex items-center gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-cyan/10 text-brand-cyan ring-1 ring-brand-cyan/20">
                      <Icon name={s.icon} className="size-4" />
                    </span>
                    <h3 className="text-base leading-snug font-bold text-white">{s.title}</h3>
                  </div>
                  <p className="on-dark-muted mt-3 text-sm leading-relaxed">{s.summary}</p>
                  <span className="mt-auto flex items-center gap-1.5 pt-5 text-sm font-semibold text-brand-cyan">
                    Learn more
                    <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
                    <span className="sr-only">about {s.title}</span>
                  </span>
                </Link>
              </TiltCard>
            </Reveal>
          ))}
          <Reveal as="li" className="sm:col-span-2 lg:col-span-3 xl:col-span-4">
            <Link
              href="/contact"
              className="group flex flex-col gap-4 rounded-[var(--radius-panel)] bg-linear-to-r from-brand-blue to-brand-emerald-dark p-6 text-white sm:flex-row sm:items-center sm:p-7"
            >
              <MessageCircle aria-hidden="true" className="size-9 shrink-0" />
              <div className="flex-1">
                <p className="text-lg font-bold">Not sure which service fits?</p>
                <p className="mt-1 text-sm text-white/85">Tell us about the problem. We will suggest the simplest way to solve it.</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-navy-950">
                Talk to an engineer <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </Reveal>
        </ul>
      </div>
    </section>
  );
}
