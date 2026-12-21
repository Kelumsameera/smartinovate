"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ArrowRight, BrainCircuit, Cpu, Database, Layout, Server, Smartphone, Cloud, Search, MessageSquare, FileText } from "lucide-react";
import {
  SiNextdotjs, SiReact, SiTypescript, SiTailwindcss, SiVite, SiFlutter, SiExpo, SiAndroid, SiPwa,
  SiNodedotjs, SiExpress, SiNestjs, SiGo, SiPython, SiPostgresql, SiMongodb, SiPrisma, SiRedis,
  SiDocker, SiVercel, SiAmazonwebservices, SiLinux, SiGithubactions, SiEspressif, SiArduino, SiMqtt,
  SiNodered, SiGrafana,
} from "react-icons/si";

/**
 * Interactive map of the technology stack, grouped by layer.
 * `projects` lists published projects whose tech list includes the tool, so links are factual.
 * A tablist pattern: arrow keys move between layers; the panel updates in place.
 */
const layers = [
  { key: "frontend", label: "Frontend", icon: Layout, color: "#00BFE7", tools: [["Next.js", SiNextdotjs], ["React", SiReact], ["TypeScript", SiTypescript], ["Tailwind CSS", SiTailwindcss], ["Vite", SiVite]] },
  { key: "mobile", label: "Mobile", icon: Smartphone, color: "#38BDF8", tools: [["Flutter", SiFlutter], ["Expo", SiExpo], ["Android", SiAndroid], ["PWA", SiPwa]] },
  { key: "backend", label: "Backend", icon: Server, color: "#0878D1", tools: [["Node.js", SiNodedotjs], ["Express", SiExpress], ["NestJS", SiNestjs], ["Go", SiGo], ["Python", SiPython]] },
  { key: "data", label: "Data", icon: Database, color: "#22C55E", tools: [["PostgreSQL", SiPostgresql], ["MongoDB", SiMongodb], ["Prisma", SiPrisma], ["Redis", SiRedis]] },
  { key: "cloud", label: "Cloud & DevOps", icon: Cloud, color: "#2DD4BF", tools: [["Docker", SiDocker], ["Vercel", SiVercel], ["AWS", SiAmazonwebservices], ["Linux", SiLinux], ["GitHub Actions", SiGithubactions]] },
  { key: "iot", label: "IoT & Industrial", icon: Cpu, color: "#70D600", tools: [["ESP32", SiEspressif], ["Arduino", SiArduino], ["MQTT", SiMqtt], ["Node-RED", SiNodered], ["Grafana", SiGrafana]] },
  { key: "ai", label: "AI", icon: BrainCircuit, color: "#A78BFA", tools: [["Language models", MessageSquare], ["Document extraction", FileText], ["Semantic search", Search], ["Python", SiPython]] },
];

export default function TechEcosystem({ projects = [] }) {
  const [active, setActive] = useState(0);
  const id = useId();
  const layer = layers[active];
  const used = projects.filter((p) => p.tech.some((t) => layer.tools.some(([n]) => n === t)));

  const onKey = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (e.key === "Home" || e.key === "End" || step) {
      e.preventDefault();
      const next = e.key === "Home" ? 0 : e.key === "End" ? layers.length - 1 : (active + step + layers.length) % layers.length;
      setActive(next);
      document.getElementById(`${id}-tab-${next}`)?.focus();
    }
  };

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
      {/* Orbit: buttons on a ring around the hub (wraps into a row on small screens) */}
      <div className="relative">
        <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 hidden size-full lg:block">
          <circle cx="50" cy="50" r="38" fill="none" stroke="rgb(8 120 209 / 0.18)" strokeDasharray="1 1.6" />
          <circle cx="50" cy="50" r="22" fill="none" stroke="rgb(8 120 209 / 0.12)" />
          {layers.map((l, i) => {
            const [x, y] = pos(i);
            const on = i === active;
            return <line key={l.key} x1="50" y1="50" x2={x} y2={y} stroke={on ? l.color : "rgb(100 116 139 / 0.25)"} strokeWidth={on ? 0.7 : 0.3} className="transition-all duration-500" />;
          })}
        </svg>
        <div className="relative flex flex-wrap justify-center gap-2 lg:block lg:aspect-square">
          <div aria-hidden="true" className="absolute top-1/2 left-1/2 hidden size-[30%] -translate-1/2 flex-col items-center justify-center rounded-full bg-navy-950 text-center text-white shadow-glow ring-8 ring-brand-blue/10 lg:flex">
            <layer.icon className="size-7 transition-colors" style={{ color: layer.color }} />
            <span className="mt-1.5 px-2 text-xs font-bold">Your system</span>
          </div>
          <div role="tablist" aria-label="Technology layers" aria-orientation="horizontal" className="contents" onKeyDown={onKey}>
            {layers.map((l, i) => {
              const [x, y] = pos(i);
              const on = i === active;
              return (
                <button
                  key={l.key}
                  id={`${id}-tab-${i}`}
                  role="tab"
                  type="button"
                  aria-selected={on}
                  aria-controls={`${id}-panel`}
                  tabIndex={on ? 0 : -1}
                  onClick={() => setActive(i)}
                  onMouseEnter={() => setActive(i)}
                  style={{ "--x": `${x}%`, "--y": `${y}%`, "--c": l.color }}
                  className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold ring-1 transition-all duration-300 lg:absolute lg:top-[var(--y)] lg:left-[var(--x)] lg:-translate-1/2 ${
                    on ? "bg-navy-950 text-white shadow-lift ring-[var(--c)] lg:scale-110" : "bg-white text-ink-soft ring-line hover:ring-[var(--c)]"
                  }`}
                >
                  <l.icon aria-hidden="true" className="size-4" style={{ color: l.color }} />
                  {l.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Detail panel */}
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${active}`} className="card p-6 sm:p-8" aria-live="polite">
        <p className="text-xs font-semibold tracking-wider uppercase" style={{ color: layer.color === "#70D600" ? "#3f7a00" : "#0663ad" }}>
          {layer.label}
        </p>
        <ul key={layer.key} className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {layer.tools.map(([name, Logo], i) => (
            <li
              key={name}
              style={{ animationDelay: `${i * 50}ms` }}
              className="flex animate-fade-up items-center gap-2.5 rounded-2xl border border-black/5 bg-white/70 backdrop-blur-xl px-3 py-2.5 text-sm font-semibold text-ink-soft"
            >
              <Logo aria-hidden="true" className="size-5 shrink-0 text-navy-800" />
              {name}
            </li>
          ))}
        </ul>
        <div className="mt-6 border-t border-line pt-5">
          <p className="text-sm font-semibold text-ink">Used in our projects</p>
          {used.length ? (
            <ul className="mt-2 flex flex-wrap gap-2">
              {used.map((p) => (
                <li key={p.slug}>
                  <Link href={`/projects/${p.slug}`} className="inline-flex items-center gap-1 rounded-full bg-brand-blue/8 px-3 py-1 text-sm font-medium text-brand-blue-dark hover:bg-brand-blue/15">
                    {p.title} <ArrowRight aria-hidden="true" className="size-3.5" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-ink-muted">Available for client projects. No published case study uses this layer yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function pos(i) {
  const a = (i / layers.length) * Math.PI * 2 - Math.PI / 2;
  return [50 + Math.cos(a) * 38, 50 + Math.sin(a) * 38];
}
