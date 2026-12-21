"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X, ArrowRight } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { services, serviceHref } from "@/app/lib/services";
import { site, whatsappLink } from "@/app/lib/site";
import { Icon } from "@/app/components/ui/Icon";
import { track } from "@/app/lib/analytics";
import AccountMenu from "@/app/components/AccountMenu";

const links = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services", menu: true },
  { href: "/solutions", label: "Solutions" },
  { href: "/projects", label: "Projects" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

function isActive(pathname, href) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);
  const [mobileServices, setMobileServices] = useState(false);

  const menuRef = useRef(null);
  const menuButtonRef = useRef(null);
  const drawerRef = useRef(null);
  const drawerButtonRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close everything on route change.
  useEffect(() => {
    setDrawer(false);
    setMenu(false);
    setMobileServices(false);
  }, [pathname]);

  const closeDrawer = useCallback(() => {
    setDrawer(false);
    drawerButtonRef.current?.focus();
  }, []);

  // Drawer: scroll lock, Escape, focus trap.
  useEffect(() => {
    if (!drawer) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const panel = drawerRef.current;
    const focusables = () => panel?.querySelectorAll('a[href], button:not([disabled])') || [];
    focusables()[0]?.focus();

    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); closeDrawer(); return; }
      if (e.key !== "Tab") return;
      const items = Array.from(focusables());
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [drawer, closeDrawer]);

  // Desktop dropdown: Escape and outside click.
  useEffect(() => {
    if (!menu) return;
    const onKey = (e) => {
      if (e.key === "Escape") { setMenu(false); menuButtonRef.current?.focus(); }
    };
    const onClick = (e) => {
      if (!menuRef.current?.contains(e.target)) setMenu(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [menu]);

  const solid = scrolled || drawer;

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-navy-900 focus:shadow-lift">
        Skip to content
      </a>
      <header
        className="fixed inset-x-0 top-0 z-50 bg-white"
      >
        {/* Ribbon edge: white bar curves down on the left; a brand-gradient ribbon tapers to a thin green line on the right.
            Absolutely positioned below the bar, so it never changes layout. */}
        <div aria-hidden="true" className="header-ribbon pointer-events-none absolute inset-x-0 top-full h-8 sm:h-11 lg:h-14">
          <svg className="block size-full" viewBox="0 0 1440 80" preserveAspectRatio="none">
            <defs>
              <linearGradient id="si-ribbon-main" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#0878D1" />
                <stop offset="0.4" stopColor="#00BFE7" />
                <stop offset="0.75" stopColor="#00B86B" />
                <stop offset="1" stopColor="#70D600" />
              </linearGradient>
              <linearGradient id="si-ribbon-deep" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#0663AD" />
                <stop offset="0.7" stopColor="#0878D1" />
                <stop offset="1" stopColor="#0878D1" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="si-ribbon-accent" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#00B86B" stopOpacity="0" />
                <stop offset="0.4" stopColor="#00B86B" />
                <stop offset="1" stopColor="#70D600" />
              </linearGradient>
            </defs>
            {/* Wide outer ribbon: deep on the left, tapering as it rises to the right */}
            <path fill="url(#si-ribbon-main)" d="M0 18C200 46 380 46 560 34 800 20 1100 12 1440 4V12C1100 22 820 34 620 50 440 64 220 80 0 52Z" />
            {/* Inner deep-blue band, left half only */}
            <path fill="url(#si-ribbon-deep)" d="M0 18C200 46 380 46 560 34 660 28 600 34 480 44 330 56 170 56 0 32Z" />
            {/* Thin green accent continuing to the right edge */}
            <path fill="url(#si-ribbon-accent)" d="M560 46C820 32 1100 22 1440 15V18C1100 25 820 35 560 48Z" />
            {/* White bar edge on top keeps the curve clean */}
            <path fill="#fff" d="M0 0H1440V4C1100 12 800 20 560 34 380 46 200 46 0 18Z" />
          </svg>
        </div>
        <div className="container-site flex h-[4.75rem] xl:h-20 items-center justify-between gap-6">
          <Link href="/" className="flex shrink-0 items-center" aria-label={`${site.name} home`}>
            <Image
              src={site.logo.full}
              alt={`${site.name} — ${site.tagline}`}
              width={1676}
              height={470}
              priority
              sizes="(min-width: 1280px) 200px, 160px"
              className="h-11 w-auto sm:h-[3.25rem] xl:h-14"
            />
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {links.map((l) =>
                l.menu ? (
                  <li key={l.href} className="relative" ref={menuRef}>
                    <button
                      ref={menuButtonRef}
                      type="button"
                      aria-expanded={menu}
                      aria-controls="services-menu"
                      onClick={() => setMenu((v) => !v)}
                      className={`flex items-center gap-1 rounded-full px-3.5 py-2 text-[0.95rem] font-medium transition-colors hover:text-brand-blue ${
                        isActive(pathname, l.href) ? "text-brand-blue" : "text-ink-soft"
                      }`}
                    >
                      {l.label}
                      <ChevronDown aria-hidden="true" className={`size-4 transition-transform ${menu ? "rotate-180" : ""}`} />
                    </button>
                    <div
                      id="services-menu"
                      hidden={!menu}
                      className="absolute top-full left-1/2 mt-3 w-[min(44rem,90vw)] -translate-x-1/2 rounded-[1.5rem] border border-black/5 bg-white/90 p-3 shadow-lift backdrop-blur-xl"
                    >
                      <ul className="grid grid-cols-2 gap-1">
                        {services.map((s) => (
                          <li key={s.slug}>
                            <Link
                              href={serviceHref(s)}
                              className="group flex gap-3 rounded-xl p-3 transition-colors hover:bg-surface"
                            >
                              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface text-brand-blue ring-1 ring-line group-hover:bg-white">
                                <Icon name={s.icon} className="size-[1.15rem]" />
                              </span>
                              <span>
                                <span className="block text-sm font-semibold text-ink">{s.title}</span>
                                <span className="mt-0.5 line-clamp-1 block text-xs leading-snug text-ink-muted">{s.summary}</span>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-2 flex items-center justify-between rounded-xl bg-surface px-4 py-3">
                        <span className="text-sm text-ink-soft">Not sure what you need?</span>
                        <Link href="/services" className="flex items-center gap-1 text-sm font-semibold text-brand-blue hover:underline">
                          View all services <ArrowRight aria-hidden="true" className="size-4" />
                        </Link>
                      </div>
                    </div>
                  </li>
                ) : (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={isActive(pathname, l.href) ? "page" : undefined}
                      className={`rounded-full px-3.5 py-2 text-[0.95rem] font-medium transition-colors hover:text-brand-blue ${
                        isActive(pathname, l.href) ? "text-brand-blue" : "text-ink-soft"
                      }`}
                    >
                      {l.label}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/get-started"
              onClick={() => track("quote_start", { location: "header" })}
              className="btn btn-primary btn-sm hidden sm:inline-flex"
            >
              Request a Quote
            </Link>
            <div className="hidden lg:block"><AccountMenu /></div>
            <button
              ref={drawerButtonRef}
              type="button"
              onClick={() => setDrawer(true)}
              aria-expanded={drawer}
              aria-controls="mobile-drawer"
              className="inline-flex size-11 items-center justify-center rounded-full text-navy-900 ring-1 ring-line hover:bg-surface lg:hidden"
            >
              <Menu aria-hidden="true" className="size-6" />
              <span className="sr-only">Open menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-[60] lg:hidden ${drawer ? "" : "pointer-events-none"}`}
        aria-hidden={!drawer}
      >
        <div
          onClick={closeDrawer}
          className={`absolute inset-0 bg-navy-950/50 backdrop-blur-sm transition-opacity duration-300 ${drawer ? "opacity-100" : "opacity-0"}`}
        />
        <div
          id="mobile-drawer"
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          inert={!drawer}
          className={`absolute inset-y-0 right-0 flex w-[min(24rem,88vw)] flex-col bg-white shadow-lift transition-transform duration-300 ease-out ${
            drawer ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex h-[4.5rem] items-center justify-between border-b border-line px-5">
            <Image src={site.logo.full} alt="" width={1676} height={470} sizes="150px" className="h-10 w-auto" />
            <button
              type="button"
              onClick={closeDrawer}
              className="inline-flex size-11 items-center justify-center rounded-full ring-1 ring-line hover:bg-surface"
            >
              <X aria-hidden="true" className="size-6" />
              <span className="sr-only">Close menu</span>
            </button>
          </div>

          <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-3 py-4">
            <ul className="space-y-1">
              {links.map((l) =>
                l.menu ? (
                  <li key={l.href}>
                    <button
                      type="button"
                      aria-expanded={mobileServices}
                      aria-controls="mobile-services"
                      onClick={() => setMobileServices((v) => !v)}
                      className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-base font-semibold text-ink hover:bg-surface"
                    >
                      {l.label}
                      <ChevronDown aria-hidden="true" className={`size-5 transition-transform ${mobileServices ? "rotate-180" : ""}`} />
                    </button>
                    <ul id="mobile-services" hidden={!mobileServices} className="mt-1 mb-2 space-y-0.5 border-l-2 border-line pl-3 ml-5">
                      <li>
                        <Link href="/services" className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-brand-blue hover:bg-surface">
                          All services
                        </Link>
                      </li>
                      {services.map((s) => (
                        <li key={s.slug}>
                          <Link href={serviceHref(s)} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-ink-soft hover:bg-surface hover:text-ink">
                            <Icon name={s.icon} className="size-4 text-brand-blue" />
                            {s.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                ) : (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={isActive(pathname, l.href) ? "page" : undefined}
                      className={`block rounded-xl px-4 py-3 text-base font-semibold hover:bg-surface ${
                        isActive(pathname, l.href) ? "text-brand-blue" : "text-ink"
                      }`}
                    >
                      {l.label}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </nav>

          <div className="space-y-2 border-t border-line p-5">
            <MobileAccount />
            <Link href="/get-started" onClick={() => track("quote_start", { location: "mobile_menu" })} className="btn btn-primary w-full">
              Request a Quote
            </Link>
            <a
              href={whatsappLink("Hello SmartInnovate, I'd like to discuss a project.")}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("whatsapp_click", { location: "mobile_menu" })}
              className="btn btn-whatsapp w-full"
            >
              <FaWhatsapp aria-hidden="true" className="size-5" /> Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

function MobileAccount() {
  return <div className="flex justify-center"><AccountMenu compact /></div>;
}
