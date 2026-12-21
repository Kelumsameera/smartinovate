/** @type {import('next').NextConfig} */

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig = {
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
