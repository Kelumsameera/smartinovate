import { SITE_URL } from "./lib/site";

export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/portal", "/auth/", "/login", "/register", "/forgot-password", "/reset-password", "/verify-email"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
