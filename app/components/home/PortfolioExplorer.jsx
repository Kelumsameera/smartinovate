"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { DeviceFor } from "@/app/components/ui/Devices";
import TrackedLink from "@/app/components/TrackedLink";

const tone = { completed: "emerald", prototype: "amber", development: "sky" };
const label = { completed: "Completed", prototype: "Prototype", development: "In development" };

/**
 * Featured project explorer. Each project brings its own colour theme and real screenshots,
 * shown in the device that matches the screenshot (phone, monitor, browser or laptop).
 *
 * On large, tall screens the explorer is scroll-driven: the panel stays pinned while the
 * page scrolls, and each scroll step brings in the next project. Elsewhere it is a plain tab list.
 */
const STEP_VH = 70; // scroll distance per project, in viewport heights
export default function PortfolioExplorer({ projects }) {
  const [active, setActive] = useState(0);
  const [view, setView] = useState(0);
  const reduce = useReducedMotion();
  const id = useId();
  const p = projects[active];
  const shot = p.shots[Math.min(view, p.shots.length - 1)];

  const outer = useRef(null);
  const current = useRef(0);
  const [scrolly, setScrolly] = useState(false);

  // Enable scroll-driven mode only where the pinned panel fits on screen.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (min-height: 820px)");
    const update = () => setScrolly(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Map scroll progress through the tall wrapper to the active project.
  useEffect(() => {
    if (!scrolly) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = outer.current;
        if (!el) return;
        const step = (innerHeight * STEP_VH) / 100;
        const i = Math.max(0, Math.min(projects.length - 1, Math.floor(-el.getBoundingClientRect().top / step)));
        if (current.current !== i) { current.current = i; setActive(i); setView(0); }
      });
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", onScroll); };
  }, [scrolly, projects.length]);

  const select = (i) => {
    if (scrolly && outer.current) {
      // Scroll to that project's step; the scroll handler then activates it.
      const top = outer.current.getBoundingClientRect().top + scrollY;
      const step = (innerHeight * STEP_VH) / 100;
      scrollTo({ top: top + i * step + 2, behavior: reduce ? "auto" : "smooth" });
      return;
    }
    setActive(i);
    setView(0);
  };
  const onKey = (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (active + step + projects.length) % projects.length;
    select(next);
    document.getElementById(`${id}-t${next}`)?.focus();
  };

  const fade = reduce
    ? { initial: false, animate: { opacity: 1 }, exit: { opacity: 1 } }
    : { initial: { opacity: 0, y: 24, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: -16, scale: 0.98 }, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } };

  return (
    <LazyMotion features={domAnimation} strict>
      <div ref={outer} style={scrolly ? { height: `calc(${(projects.length - 1) * STEP_VH}vh + 100vh - 8rem)` } : undefined}>
      <div className={`grid gap-6 lg:grid-cols-[19rem_1fr] lg:gap-8 ${scrolly ? "sticky top-28" : ""}`}>
        <div role="tablist" aria-label="Featured projects" aria-orientation="vertical" onKeyDown={onKey} className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
          {projects.map((x, i) => {
            const on = i === active;
            return (
              <button
                key={x.slug}
                id={`${id}-t${i}`}
                role="tab"
                type="button"
                aria-selected={on}
                aria-controls={`${id}-panel`}
                tabIndex={on ? 0 : -1}
                onClick={() => select(i)}
                className={`group relative w-64 shrink-0 snap-start rounded-[1.4rem] p-4 text-left whitespace-normal ring-1 backdrop-blur-xl transition-all duration-300 lg:w-auto ${
                  on ? "bg-white shadow-[0_12px_32px_-12px_rgb(0_0_0/0.18)] ring-black/5" : "bg-white/55 ring-black/5 hover:bg-white/90"
                }`}
              >
                <span aria-hidden="true" className="absolute inset-y-3 left-0 w-1 rounded-full transition-opacity" style={{ background: x.theme.accent, opacity: on ? 1 : 0 }} />
                <span className={`status-badge status-${tone[x.status]}`}>{label[x.status]}</span>
                <span className="mt-2 block text-[0.95rem] leading-snug font-bold text-ink">{x.title}</span>
                <span className="mt-1 line-clamp-2 block text-xs text-ink-muted">{x.tagline}</span>
              </button>
            );
          })}
        </div>

        <div
          id={`${id}-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-t${active}`}
          className="on-dark relative isolate overflow-hidden rounded-[2rem] p-5 text-white shadow-[0_30px_60px_-30px_rgb(0_0_0/0.5)] sm:p-8 lg:p-10"
          style={{ background: `linear-gradient(135deg, ${p.theme.from}, ${p.theme.to})` }}
        >
          <div aria-hidden="true" className="grid-pattern-dark absolute inset-0 -z-10 opacity-40 [mask-image:radial-gradient(ellipse_at_70%_30%,black,transparent_70%)]" />
          <AnimatePresence mode="wait" initial={false}>
            <m.div key={p.slug} {...fade} className="grid items-center gap-8 xl:grid-cols-[0.8fr_1.2fr]">
              <div>
                <p className="text-xs font-semibold tracking-wider uppercase" style={{ color: p.theme.accent }}>{p.category}</p>
                <h3 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">{p.title}</h3>
                <p className="mt-3 text-white/80">{p.solution}</p>
                <ul className="mt-5 grid gap-1.5 text-sm text-white/85">
                  {p.features.slice(0, 4).map((f) => (
                    <li key={f} className="flex gap-2"><span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full" style={{ background: p.theme.accent }} />{f}</li>
                  ))}
                </ul>
                <ul className="mt-5 flex flex-wrap gap-1.5">
                  {p.tech.map((t) => <li key={t} className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white ring-1 ring-white/15">{t}</li>)}
                </ul>
                <div className="mt-6 flex flex-wrap items-center gap-4 text-sm font-semibold">
                  <Link href={`/projects/${p.slug}`} className="btn btn-sm bg-white text-navy-950 hover:bg-white/90">
                    View case study <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                  {p.liveUrl && (
                    <TrackedLink href={p.liveUrl} event="view_project" params={{ project: p.slug, location: "home_explorer" }} className="btn btn-sm btn-ghost-light">
                      Live site <ArrowUpRight aria-hidden="true" className="size-4" /><span className="sr-only">(opens in a new tab)</span>
                    </TrackedLink>
                  )}
                </div>
                {p.screenshotNote && <p className="mt-4 text-xs text-white/60">{p.screenshotNote}</p>}
              </div>

              <div>
                <AnimatePresence mode="wait" initial={false}>
                  <m.div key={shot.src} {...fade} className={shot.device === "phone" ? "mx-auto w-[46%] max-w-[15rem]" : ""}>
                    <DeviceFor shot={shot} alt={`${p.title} screenshot ${view + 1} of ${p.shots.length}`} url={p.liveUrl} sizes="(min-width: 1280px) 560px, (min-width: 1024px) 60vw, 92vw" />
                  </m.div>
                </AnimatePresence>
                {p.shots.length > 1 && (
                  <div className="mt-4 flex justify-center" role="group" aria-label="Screenshots">
                    {p.shots.map((s, i) => (
                      <button
                        key={s.src}
                        type="button"
                        onClick={() => setView(i)}
                        aria-pressed={i === view}
                        aria-label={`Show screenshot ${i + 1}`}
                        className="group/dot flex h-8 min-w-8 items-center justify-center px-1"
                      >
                        <span aria-hidden="true" className={`h-2.5 rounded-full transition-all ${i === view ? "w-8 bg-white" : "w-2.5 bg-white/40 group-hover/dot:bg-white/70"}`} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </m.div>
          </AnimatePresence>
        </div>
      </div>
      </div>
    </LazyMotion>
  );
}
