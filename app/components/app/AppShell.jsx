"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import * as Icons from "lucide-react";

/**
 * Shared shell for the customer portal and admin panel: collapsible sidebar with
 * searchable navigation, mobile drawer, light/dark theme and a top bar.
 * `sections` only contains modules the server already decided this user may see.
 */
export default function AppShell({ sections, user, area, topbar, children }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [dark, setDark] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    setDark(localStorage.getItem("si-theme") === "dark");
    setCollapsed(localStorage.getItem("si-sidebar") === "1");
  }, []);
  useEffect(() => { setDrawer(false); }, [path]);
  useEffect(() => {
    if (!drawer) return;
    const k = (e) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [drawer]);

  const toggleTheme = () => { const v = !dark; setDark(v); localStorage.setItem("si-theme", v ? "dark" : "light"); };
  const toggleCollapse = () => { const v = !collapsed; setCollapsed(v); localStorage.setItem("si-sidebar", v ? "1" : "0"); };

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return sections;
    return sections.map((s) => ({ ...s, items: s.items.filter((i) => i.label.toLowerCase().includes(t)) })).filter((s) => s.items.length);
  }, [q, sections]);

  const isActive = (href) => (href === `/${area}` ? path === href : path === href || path.startsWith(href + "/"));

  const nav = (mini) => (
    <nav aria-label={area === "admin" ? "Admin" : "Portal"} className="flex-1 overflow-y-auto px-3 pb-6">
      {!mini && (
        <div className="px-1 pb-3">
          <label htmlFor={`navq-${mini}`} className="sr-only">Search navigation</label>
          <div className="relative">
            <Icons.Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input id={`navq-${mini}`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search menu" className="h-10 w-full rounded-full bg-black/[0.04] pr-3 pl-9 text-sm outline-none ring-brand-blue/40 placeholder:text-slate-400 focus:ring-2 dark:bg-white/[0.06] dark:text-white" />
          </div>
        </div>
      )}
      {filtered.map((s) => (
        <div key={s.title} className="mb-4">
          {!mini && <p className="px-3 pb-1.5 text-[0.7rem] font-semibold tracking-wider text-slate-400 uppercase">{s.title}</p>}
          <ul className="space-y-0.5">
            {s.items.map((i) => {
              const I = Icons[i.icon] || Icons.Circle;
              const on = isActive(i.href);
              return (
                <li key={i.href}>
                  <Link href={i.href} aria-current={on ? "page" : undefined} title={mini ? i.label : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${mini ? "justify-center" : ""} ${on ? "bg-brand-blue text-white shadow-[0_6px_16px_-8px_rgb(8_120_209/0.8)]" : "text-slate-600 hover:bg-black/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.06]"}`}>
                    <I className="size-[1.1rem] shrink-0" aria-hidden="true" />
                    {!mini && <span className="truncate">{i.label}</span>}
                    {mini && <span className="sr-only">{i.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const brand = (
    <Link href={`/${area}`} className="flex h-16 shrink-0 items-center px-5">
      <Image src={dark ? "/brand/logo-full-light.webp" : "/brand/logo-full.webp"} alt="SmartInnovate" width={1676} height={470} className="h-9 w-auto" />
    </Link>
  );

  return (
    <div className={dark ? "dark" : ""}>
      <div className="min-h-dvh bg-[#f4f6fa] text-ink dark:bg-[#0b0f17] dark:text-slate-100">
        <aside className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-black/5 bg-white/80 backdrop-blur-xl transition-[width] lg:flex dark:border-white/5 dark:bg-[#0f141d]/90 ${collapsed ? "w-20" : "w-64"}`}>
          {collapsed ? <Link href={`/${area}`} className="flex h-16 items-center justify-center"><Image src="/brand/logo-mark.png" alt="SmartInnovate" width={40} height={40} className="size-9 object-contain" /></Link> : brand}
          {nav(collapsed)}
          <button type="button" onClick={toggleCollapse} className="m-3 flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-medium text-slate-500 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]">
            {collapsed ? <Icons.ChevronsRight className="size-4" aria-hidden="true" /> : <><Icons.ChevronsLeft className="size-4" aria-hidden="true" /> Collapse</>}
            <span className="sr-only">{collapsed ? "Expand sidebar" : ""}</span>
          </button>
        </aside>

        {drawer && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setDrawer(false)} />
            <aside className="relative flex h-full w-72 max-w-[85vw] flex-col bg-white dark:bg-[#0f141d]">
              <div className="flex items-center justify-between pr-3">{brand}<button type="button" onClick={() => setDrawer(false)} className="inline-flex size-10 items-center justify-center rounded-full hover:bg-black/5" aria-label="Close menu"><Icons.X className="size-5" aria-hidden="true" /></button></div>
              {nav(false)}
            </aside>
          </div>
        )}

        <div className={`transition-[padding] ${collapsed ? "lg:pl-20" : "lg:pl-64"}`}>
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-black/5 bg-white/75 px-4 backdrop-blur-xl sm:px-6 dark:border-white/5 dark:bg-[#0b0f17]/80">
            <button type="button" onClick={() => setDrawer(true)} className="inline-flex size-10 items-center justify-center rounded-full hover:bg-black/5 lg:hidden dark:hover:bg-white/10" aria-label="Open menu"><Icons.Menu className="size-5" aria-hidden="true" /></button>
            <div className="min-w-0 flex-1">{topbar}</div>
            <button type="button" onClick={toggleTheme} className="inline-flex size-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10" aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}>
              {dark ? <Icons.Sun className="size-5" aria-hidden="true" /> : <Icons.Moon className="size-5" aria-hidden="true" />}
            </button>
            {user}
          </header>
          <div id="app-main" className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
