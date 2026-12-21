/**
 * Consent-aware analytics helpers.
 *
 * Events are pushed to the GTM dataLayer. Google Tag Manager (configured with
 * Consent Mode) decides whether to forward them to GA4 / Ads, based on the
 * visitor's choice in the consent banner.
 *
 * NEVER pass personal data (name, email, phone, message text) to `track`.
 * Allowed parameters are filtered against an allow-list below.
 */

// Existing container ID kept as default so current tracking continues.
// Set NEXT_PUBLIC_GTM_ID="" to disable, or to another container ID.
export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID ?? "GTM-KLKSJJRF";

const ALLOWED_PARAMS = new Set([
  "location",      // where on the site the interaction happened
  "service",       // selected service name (not personal)
  "project",       // project slug
  "page_path",
  "method",        // delivery channel / contact method
  "form",          // form identifier
]);

export function track(event, params = {}) {
  if (typeof window === "undefined") return;
  const safe = {};
  for (const [k, v] of Object.entries(params)) {
    if (ALLOWED_PARAMS.has(k) && (typeof v === "string" || typeof v === "number")) {
      safe[k] = typeof v === "string" ? v.slice(0, 100) : v;
    }
  }
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...safe });
}

export const CONSENT_KEY = "si-consent-v1";
