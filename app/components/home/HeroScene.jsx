"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

// WebGL backdrop is optional: loaded only on capable desktops, never during SSR.
const HeroCanvas = dynamic(() => import("./HeroCanvas"), { ssr: false, loading: () => null });

/**
 * Pointer parallax for the hero device composition.
 * Writes --rx/--ry on the stage; CSS (hero-rig / hero-layer) does the 3D work.
 * Off for touch, reduced motion and when the hero is off-screen.
 */
export default function HeroScene({ children }) {
  const stage = useRef(null);
  const [webgl, setWebgl] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(pointer: fine) and (min-width: 1024px)");
    const saveData = navigator.connection?.saveData;
    setWebgl(!reduce.matches && fine.matches && !saveData && (navigator.hardwareConcurrency ?? 4) >= 4);

    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);

    if (reduce.matches || !fine.matches) return () => io.disconnect();
    const section = el.closest("section") ?? el;
    let frame = 0, x = 0, y = 0;
    const apply = () => { frame = 0; el.style.setProperty("--ry", x.toFixed(2)); el.style.setProperty("--rx", y.toFixed(2)); };
    const move = (e) => {
      const r = section.getBoundingClientRect();
      x = ((e.clientX - r.left) / r.width - 0.5) * 10;
      y = ((e.clientY - r.top) / r.height - 0.5) * -8;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const leave = () => { x = 0; y = 0; if (!frame) frame = requestAnimationFrame(apply); };
    section.addEventListener("pointermove", move, { passive: true });
    section.addEventListener("pointerleave", leave);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      section.removeEventListener("pointermove", move);
      section.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <>
      {webgl && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_65%_45%,black,transparent_75%)]">
          <HeroCanvas paused={!visible} />
        </div>
      )}
      <div ref={stage} className="hero-stage relative">{children}</div>
    </>
  );
}
