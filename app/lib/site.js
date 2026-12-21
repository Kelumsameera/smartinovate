/**
 * Central business configuration.
 * Every page, component, API route and structured-data block reads from here,
 * so contact details and URLs only need to change in one place.
 *
 * Values that may differ per deployment come from environment variables
 * (see .env.example). Defaults are the values the owner has confirmed.
 */

import { resolveOrigin } from "./origin.js";

// Vercel exposes the stable production domain at build time (no scheme).
// An explicit domain is still supported when the owner later configures one.
export const SITE_URL = resolveOrigin(
  process.env.NEXT_PUBLIC_SITE_URL,
  process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL,
  "http://localhost:3000",
);

export const site = {
  name: "SmartInnovate",
  legalName: "SmartInnovate",
  tagline: "Intelligent Innovation Solutions",
  description:
    "SmartInnovate is a Sri Lankan technology company building custom software, websites, mobile apps, ERP and POS systems, IoT and industrial automation solutions.",
  url: SITE_URL,
  locale: "en_LK",

  phone: {
    display: "+94 76 778 5300",
    e164: "+94767785300",
    href: "tel:+94767785300",
  },

  whatsapp: {
    display: "+94 76 778 5300",
    number: "94767785300",
    url: "https://wa.me/94767785300",
  },

  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "info@smartinnovate.com",

  address: {
    street: "150/1 Deniya Road, Kuruppumulla",
    locality: "Panadura",
    country: "Sri Lanka",
    countryCode: "LK",
    full: "150/1 Deniya Road, Kuruppumulla, Panadura, Sri Lanka",
    mapsEmbed:
      "https://www.google.com/maps?q=6.7937607,79.9095952&z=17&output=embed",
    mapsLink: "https://www.google.com/maps/search/?api=1&query=SmartInnovate+150%2F1+Deniya+Road+Panadura&query_place_id=ChIJWUMFFABH4joR7yHb1p-V8pc",
  },

  /** Only accounts that are confirmed to belong to SmartInnovate. */
  social: {
    facebook: "https://www.facebook.com/profile.php?id=61578057524423",
  },

  logo: {
    full: "/brand/logo-full.webp",
    wordmark: "/brand/logo-wordmark.png",
    mark: "/brand/logo-mark.png",
  },
};

/** Build a WhatsApp link with an optional prefilled message. */
export function whatsappLink(message) {
  if (!message) return site.whatsapp.url;
  return `${site.whatsapp.url}?text=${encodeURIComponent(message)}`;
}

export function absoluteUrl(path = "/") {
  return `${SITE_URL}${path === "/" ? "" : path}`;
}
