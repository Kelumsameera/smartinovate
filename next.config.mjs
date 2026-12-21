/** @type {import('next').NextConfig} */

// Content Security Policy. GTM needs its inline loader, so scripts allow 'unsafe-inline'
// (nonce-based CSP would make every page dynamic). The policy still blocks plugins,
// foreign framing, <base> hijacking and form posts to other sites.
const isDev = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://www.googletagmanager.com https://*.google-analytics.com https://googleads.g.doubleclick.net https://www.googleadservices.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.g.doubleclick.net https://www.google.com",
  "frame-src 'self' https://www.google.com https://maps.google.com https://www.googletagmanager.com https://td.doubleclick.net",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
  "frame-ancestors 'self'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig = {
  // Lets a verification build run beside a dev server without sharing .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  reactStrictMode: true,
  poweredByHeader: false,

  images: {
    formats: ["image/avif", "image/webp"],
    // All brand and project images are served locally from /public.
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },

  async redirects() {
    return [
      // Services that now have dedicated landing pages
      { source: "/services/ecommerce-solutions", destination: "/ecommerce", permanent: true },
      { source: "/services/erp-pos-systems", destination: "/solutions/erp-pos-systems", permanent: true },
      // Slugs used by the previous services data file
      { source: "/services/custom-software", destination: "/services/custom-software-development", permanent: true },
      { source: "/services/mobile-apps", destination: "/services/mobile-app-development", permanent: true },
      // Common alternatives
      { source: "/e-commerce", destination: "/ecommerce", permanent: true },
      { source: "/portfolio", destination: "/projects", permanent: true },
      { source: "/quote", destination: "/get-started", permanent: true },
    ];
  },
};

export default nextConfig;
