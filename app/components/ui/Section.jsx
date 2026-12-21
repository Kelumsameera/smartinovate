import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function SectionHeader({ eyebrow, title, intro, align = "left", as: H = "h2", id, className = "" }) {
  const center = align === "center";
  return (
    <div className={`${center ? "mx-auto text-center" : ""} max-w-3xl ${className}`}>
      {eyebrow && <p className={`eyebrow ${center ? "justify-center" : ""}`}>{eyebrow}</p>}
      <H id={id} className="mt-3 text-3xl font-bold sm:text-4xl lg:text-[2.75rem]">{title}</H>
      {intro && <p className="mt-4 text-lg text-ink-muted on-dark-muted">{intro}</p>}
    </div>
  );
}

export function Breadcrumbs({ items, dark = false }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className={`flex flex-wrap items-center gap-1 text-sm ${dark ? "text-slate-300" : "text-ink-muted"}`}>
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={item.href || item.name} className="flex items-center gap-1">
              {i > 0 && <ChevronRight aria-hidden="true" className="size-3.5 opacity-60" />}
              {last ? (
                <span aria-current="page" className={dark ? "text-white" : "text-ink"}>{item.name}</span>
              ) : (
                <Link href={item.href} className="underline-offset-4 hover:underline">{item.name}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Dark page header used by every internal page. */
export function PageHero({ eyebrow, title, intro, breadcrumbs, children, aside }) {
  return (
    <section className="bg-tech on-dark relative overflow-hidden pt-32 pb-16 sm:pt-36 lg:pt-40 lg:pb-20">
      <div aria-hidden="true" className="grid-pattern-dark absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
      <div className="container-site relative">
        {breadcrumbs && <Breadcrumbs items={breadcrumbs} dark />}
        <div className={`mt-6 grid gap-10 ${aside ? "lg:grid-cols-[1.25fr_1fr] lg:items-center" : ""}`}>
          <div className="max-w-3xl">
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl lg:text-[3.4rem]">{title}</h1>
            {intro && <p className="mt-5 text-lg leading-relaxed text-slate-300 sm:text-xl">{intro}</p>}
            {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
          </div>
          {aside}
        </div>
      </div>
    </section>
  );
}
