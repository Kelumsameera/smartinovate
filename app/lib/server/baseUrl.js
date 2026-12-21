import "server-only";
import { headers } from "next/headers";

/**
 * Absolute base URL for links in emails and auth callbacks.
 * Order: AUTH_URL → NEXT_PUBLIC_SITE_URL → Vercel's production domain → the request's own host.
 * The production domain is never guessed; it comes from the environment.
 */
export function configuredBaseUrl() {
  const u = process.env.AUTH_URL || process.env.NEXT_PUBLIC_SITE_URL
    || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  return u.replace(/\/+$/, "");
}

export async function baseUrl() {
  const c = configuredBaseUrl();
  if (c) return c;
  const h = await headers();
  return `${h.get("x-forwarded-proto") || "http"}://${h.get("host")}`;
}
