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
 * The explorer is scroll-driven on every screen: it stays pinned while the page scrolls, and
 * each scroll step brings in the next project; the page continues only after the last one.
 * The pinned area is sized to the viewport, so short screens get a compact panel.
 * With reduced motion it is a plain tab list.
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

  // Scroll-driven everywhere except very short landscape phones and reduced motion.
  useEffect(() => {
    const mq = window.matchMedia("(min-height: 520px)");
    const update = () => setScrolly(mq.matches && !reduce);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [reduce]);

  // Keep the active tab visible in the horizontal (mobile) tab strip.
  const strip = useRef(null);
  useEffect(() => {
    const el = strip.current?.children[active];
    const box = strip.current;
    if (!el || !box) return;
    // Horizontal strip on phones, vertical list on larger screens: either may need to scroll.
    if (box.scrollWidth > box.clientWidth) box.scrollTo({ left: el.offsetLeft - 16, behavior: "smooth" });
    if (box.scrollHeight > box.clientHeight) box.scrollTo({ top: el.offsetTop - box.offsetTop - (box.clientHeight - el.offsetHeight) / 2, behavior: "smooth" });
  }, [active]);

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
      <div ref={outer} style={scrolly ? { height: `calc(${projects.length * STEP_VH}svh + 100svh - 7rem)` } : undefined}>
      <div
        data-scrolly={scrolly || undefined}
        className={`grid gap-4 lg:grid-cols-[19rem_1fr] lg:gap-8 ${scrolly ? "sticky top-24 h-[calc(100svh-7rem)] grid-rows-[auto_minmax(0,1fr)] lg:grid-rows-1" : ""}`}
      >
        <div ref={strip} role="tablist" aria-label="Featured projects" aria-orientation="vertical" onKeyDown={onKey} className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:overflow-y-auto lg:px-0 lg:pb-0">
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
                className={`group relative w-64 shrink-0 snap-start rounded-[1.4rem] p-4 text-left [@media(max-height:760px)]:p-3 whitespace-normal ring-1 backdrop-blur-xl transition-all duration-300 lg:w-auto ${
                  on ? "bg-white shadow-[0_12px_32px_-12px_rgb(0_0_0/0.18)] ring-black/5" : "bg-white/55 ring-black/5 hover:bg-white/90"
                }`}
              >
                <span aria-hidden="true" className="absolute inset-y-3 left-0 w-1 rounded-full transition-opacity" style={{ background: x.theme.accent, opacity: on ? 1 : 0 }} />
                <span className={`status-badge status-${tone[x.status]}`}>{label[x.status]}</span>
                <span className="mt-2 block text-[0.95rem] leading-snug font-bold text-ink">{x.title}</span>
                <span className="mt-1 line-clamp-2 block text-xs text-ink-muted [@media(max-height:760px)]:hidden">{x.tagline}</span>
              </button>
            );
          })}
        </div>

        <div
          id={`${id}-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-t${active}`}
          className="on-dark relative isolate min-h-0 overflow-hidden rounded-[2rem] p-5 text-white shadow-[0_30px_60px_-30px_rgb(0_0_0/0.5)] sm:p-8 lg:p-10"
          style={{ background: `linear-gradient(135deg, ${p.theme.from}, ${p.theme.to})` }}
        >
          <div aria-hidden="true" className="grid-pattern-dark absolute inset-0 -z-10 opacity-40 [mask-image:radial-gradient(ellipse_at_70%_30%,black,transparent_70%)]" />
          <AnimatePresence mode="wait" initial={false}>
            <m.div key={p.slug} {...fade} className="grid h-full items-center [[data-scrolly]_&]:grid-rows-[auto_minmax(0,1fr)] gap-5 sm:gap-8 xl:grid-cols-[0.8fr_1.2fr] xl:grid-rows-1">
              <div>
                <p className="text-xs font-semibold tracking-wider uppercase" style={{ color: p.theme.accent }}>{p.category}</p>
                <h3 className="mt-2 text-xl font-extrabold text-white sm:text-3xl">{p.title}</h3>
                <p className="mt-3 line-clamp-3 text-sm text-white/80 sm:text-base [@media(min-height:900px)]:line-clamp-none">{p.solution}</p>
                <ul className="mt-5 hidden gap-1.5 text-sm text-white/85 [@media(min-height:860px)]:sm:grid">
                  {p.features.slice(0, 4).map((f) => (
                    <li key={f} className="flex gap-2"><span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full" style={{ background: p.theme.accent }} />{f}</li>
                  ))}
                </ul>
                <ul className="mt-5 hidden flex-wrap gap-1.5 [@media(min-height:700px)]:sm:flex">
                  {p.tech.map((t) => <li key={t} className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white ring-1 ring-white/15">{t}</li>)}
                </ul>
                <div className="mt-5 flex flex-wrap items-center gap-3 text-sm font-semibold">
                  <Link href={`/projects/${p.slug}`} className="btn btn-sm bg-white text-navy-950 hover:bg-white/90">
                    View case study <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                  {p.liveUrl && (
                    <TrackedLink href={p.liveUrl} event="view_project" params={{ project: p.slug, location: "home_explorer" }} className="btn btn-sm btn-ghost-light">
                      Live site <ArrowUpRight aria-hidden="true" className="size-4" /><span className="sr-only">(opens in a new tab)</span>
                    </TrackedLink>
                  )}
                </div>
                {p.screenshotNote && <p className="mt-4 hidden text-xs text-white/60 [@media(min-height:900px)]:block">{p.screenshotNote}</p>}
              </div>

              {/* Size container: the device below scales to the height that is left in the panel. */}
              <div className={`flex min-h-0 flex-col justify-center ${scrolly ? "h-full [container-type:size]" : ""}`}>
                <AnimatePresence mode="wait" initial={false}>
                  <m.div
                    key={shot.src}
                    {...fade}
                    // Width follows the free height, so the device always fits inside the pinned panel.
                    // --ar is the device's width/height (screenshot ratio, less a little for the frame).
                    style={{ "--ar": shot.device === "phone" ? 0.47 : (shot.width / shot.height) * 0.82 }}
                    className={`mx-auto ${shot.device === "phone"
                      ? scrolly ? "w-[min(46%,15rem,calc((100cqh-3rem)*var(--ar)))]" : "w-[46%] max-w-[15rem]"
                      : scrolly ? "w-[min(100%,calc((100cqh-3rem)*var(--ar)))]" : ""}`}
                  >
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
