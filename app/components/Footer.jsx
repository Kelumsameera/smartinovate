import Image from "next/image";
import Link from "next/link";
import { FaFacebookF, FaWhatsapp } from "react-icons/fa";
import { Mail, Phone, MapPin } from "lucide-react";
import { site, whatsappLink } from "@/app/lib/site";
import { services, serviceHref } from "@/app/lib/services";
import { solutions } from "@/app/lib/solutions";
import TrackedLink from "./TrackedLink";

export default function Footer() {
  return (
    <footer className="bg-tech on-dark relative overflow-hidden" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">Footer</h2>
      <div className="container-site relative py-16 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div className="max-w-sm">
            <Link href="/" className="inline-block rounded-lg" aria-label={`${site.name} home`}>
              <Image src="/brand/logo-full-light.webp" alt={site.name} width={1676} height={470} sizes="220px" className="h-14 w-auto" />
            </Link>
            <p className="mt-5 text-sm leading-relaxed text-slate-300">
              A Sri Lankan technology company designing and building software, websites, mobile apps, IoT and
              industrial automation solutions for businesses locally and abroad.
            </p>
            <div className="mt-6 flex gap-3">
              <TrackedLink
                href={site.social.facebook}
                event="social_click"
                params={{ method: "facebook", location: "footer" }}
                className="inline-flex size-10 items-center justify-center rounded-full bg-white/8 text-white ring-1 ring-white/15 transition hover:bg-brand-blue"
                aria-label="SmartInnovate on Facebook (opens in a new tab)"
              >
                <FaFacebookF aria-hidden="true" />
              </TrackedLink>
              <TrackedLink
                href={whatsappLink()}
                event="whatsapp_click"
                params={{ location: "footer_social" }}
                className="inline-flex size-10 items-center justify-center rounded-full bg-white/8 text-white ring-1 ring-white/15 transition hover:bg-whatsapp"
                aria-label="Chat with SmartInnovate on WhatsApp (opens in a new tab)"
              >
                <FaWhatsapp aria-hidden="true" />
              </TrackedLink>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            <div>
              <h3 className="text-sm font-semibold tracking-wide text-white">Services</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {services.map((s) => (
                  <li key={s.slug}>
                    <Link href={serviceHref(s)} className="text-slate-300 transition hover:text-white">{s.title}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold tracking-wide text-white">Company</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {[
                  ["/about", "About"],
                  ["/projects", "Projects"],
                  ["/solutions", "Solutions"],
                  ["/contact", "Contact"],
                  ["/get-started", "Request a Quote"],
                  ["/privacy", "Privacy Policy"],
                ].map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="text-slate-300 transition hover:text-white">{label}</Link>
                  </li>
                ))}
              </ul>
              <h3 className="mt-8 text-sm font-semibold tracking-wide text-white">Solutions</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {solutions.map((s) => (
                  <li key={s.slug}>
                    <Link href={`/solutions/${s.slug}`} className="text-slate-300 transition hover:text-white">{s.title}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <h3 className="text-sm font-semibold tracking-wide text-white">Contact</h3>
              <ul className="mt-4 space-y-4 text-sm">
                <li>
                  <TrackedLink href={site.phone.href} event="phone_click" params={{ location: "footer" }} className="flex gap-3 text-slate-300 hover:text-white">
                    <Phone aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-cyan" /> {site.phone.display}
                  </TrackedLink>
                </li>
                <li>
                  <TrackedLink href={whatsappLink()} event="whatsapp_click" params={{ location: "footer" }} className="flex gap-3 text-slate-300 hover:text-white">
                    <FaWhatsapp aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-emerald" /> WhatsApp {site.whatsapp.display}
                  </TrackedLink>
                </li>
                <li>
                  <TrackedLink href={`mailto:${site.email}`} event="email_click" params={{ location: "footer" }} className="flex gap-3 break-all text-slate-300 hover:text-white">
                    <Mail aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-cyan" /> {site.email}
                  </TrackedLink>
                </li>
                <li className="flex gap-3 text-slate-300">
                  <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-cyan" />
                  <address className="not-italic">{site.address.full}</address>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
          <p>{site.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
