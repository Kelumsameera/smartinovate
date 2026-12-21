/**
 * Portfolio data.
 *
 * Only projects with `published: true` appear on the website, in the sitemap
 * and in structured data. Before publishing a project, confirm with the owner:
 *   - SmartInnovate built it and may show it publicly
 *   - screenshots contain no customer data, internal IPs or credentials
 *   - the live demo URL works
 *
 * Technology entries for published projects were checked against the live
 * deployment (framework assets and hosting headers) on 2026-12-21.
 * Do not add metrics or client outcomes unless the client has confirmed them.
 */
import assets from "./project-assets.json";
import framed from "./device-frames.json";

/** Delivery status labels shown on cards. Use the status that is true today. */
export const projectStatus = {
  completed: { label: "Completed", tone: "emerald" },
  prototype: { label: "Prototype", tone: "amber" },
  development: { label: "In development", tone: "sky" },
};

/**
 * A screenshot built by scripts/build-project-assets.mjs.
 * Returns the largest WebP as src plus AVIF/WebP srcsets and the true aspect ratio.
 */
export function shot(slug, name, device = "browser") {
  const meta = assets[slug]?.[name];
  if (!meta) throw new Error(`Missing project asset ${slug}/${name}`);
  const widths = [...meta.widths].sort((a, b) => a - b);
  const set = (ext) => widths.map((w) => `/projects/${slug}/${name}-${w}.${ext} ${w}w`).join(", ");
  return {
    src: `/projects/${slug}/${name}-${widths.at(-1)}.webp`,
    avif: set("avif"),
    webp: set("webp"),
    width: meta.width,
    height: meta.height,
    device,
    // Real device frame composite (scripts/build-device-frames.mjs), when one was built.
    framed: device === "phone" && framed[slug]?.[name]
      ? { webp: `/projects/${slug}/${name}-framed-${framed[slug][name].width}.webp`, avif: `/projects/${slug}/${name}-framed-${framed[slug][name].width}.avif`, ...framed[slug][name] }
      : null,
  };
}

export const projectCategories = [
  "Websites",
  "E-commerce",
  "Business Systems",
  "Industrial & IoT",
];

export const projects = [
  {
    slug: "camx-security",
    published: true,
    title: "CAMX Secure",
    client: "CAMX Secure",
    category: "Websites",
    tagline: "Business website for a CCTV and security installation company",
    liveUrl: "https://camx.lk/",
    problem:
      "CAMX Secure needed a professional online presence that explains its CCTV and security services clearly and makes it easy for homeowners and businesses to get in touch.",
    solution:
      "We designed and developed a fast, responsive website with a strong visual identity, clear service listings and direct inquiry paths, built on Next.js for performance and search visibility.",
    features: [
      "Responsive service-business website",
      "Service listings for CCTV and security solutions",
      "Inquiry and contact paths on every page",
      "Search-engine-friendly page structure",
    ],
    tech: ["Next.js", "React", "Vercel"],
    status: "completed",
    theme: { from: "#0f172a", to: "#1d4ed8", accent: "#38bdf8" },
    shots: [shot("camx-security", "cctv")],
  },
  {
    slug: "ecommerce-platform",
    published: true,
    title: "Computer Store E-commerce Platform",
    client: "Isuru Technologies (ICM)",
    category: "E-commerce",
    tagline: "Online store for computer hardware and accessories",
    liveUrl: "https://i-computers-frontend-chi.vercel.app/",
    problem:
      "A computer hardware retailer wanted customers to browse products and place orders online instead of relying only on walk-in and phone sales.",
    solution:
      "We built a custom e-commerce front end with product browsing, cart and customer accounts, plus quick contact options for customers who prefer to call or message.",
    features: [
      "Product catalogue and search",
      "Shopping cart and customer accounts",
      "Online payment and order tracking",
      "Phone, WhatsApp and Messenger quick-contact",
    ],
    tech: ["React", "Vite", "Vercel"],
    status: "completed",
    theme: { from: "#1e1b4b", to: "#7c3aed", accent: "#c4b5fd" },
    shots: [shot("ecommerce-platform", "ecommerce")],
  },
  {
    slug: "sri-lanka-tours-driver",
    published: true,
    title: "Sri Lanka Tours & Driver Booking",
    client: "Sri Lanka tour operator",
    category: "Websites",
    tagline: "Private tours, day trips and airport transfers with a chauffeur-guide",
    // Live site checked on 2026-12-21 (Next.js assets, Hostinger CDN). Screenshots taken from the live site.
    liveUrl: "https://srilankatoursdriver.com/",
    problem:
      "A tour operator needed a way for international travellers to discover Sri Lankan destinations and book tours or a private driver without long email exchanges.",
    solution:
      "A multilingual travel website with tour packages, destinations, excursions and seasonal offers, where travellers book online or request a tailor-made trip and reach the driver on WhatsApp.",
    features: [
      "Tour packages filtered by type and length, with day-by-day routes",
      "Destinations, excursions, seasonal offers, gallery and blog",
      "Online booking and free tailor-made trip requests",
      "Customer sign-in",
      "Language selector, light and dark themes, currency converter",
      "One-tap call and WhatsApp contact",
    ],
    tech: ["Next.js", "React", "Hostinger"],
    status: "completed",
    theme: { from: "#3b1d0f", to: "#7c2d12", accent: "#fbbf24" },
    shots: [shot("sri-lanka-tours-driver", "home-desktop"), shot("sri-lanka-tours-driver", "tours-desktop")],
  },

  {
    slug: "network-vision-enterprise",
    published: true,
    title: "SmartInnovate Network Vision Enterprise",
    client: "SmartInnovate product",
    category: "Industrial & IoT",
    tagline: "Network monitoring and physical infrastructure documentation for Windows",
    status: "prototype",
    theme: { from: "#020617", to: "#0f766e", accent: "#2dd4bf" },
    shots: [
      shot("network-vision-enterprise", "floor-plan"),
      shot("network-vision-enterprise", "digital-twin"),
      shot("network-vision-enterprise", "operations"),
    ],
    // Screenshots show the real interface with a synthetic demo site and fictional addresses.
    screenshotNote: "Screenshots use a fictional demo site, not a customer network.",
    liveUrl: null,
    problem:
      "Teams that run factory and office networks often keep floor plans, rack layouts, cabling and IP addressing in separate drawings and spreadsheets, so nobody has one current picture of the site.",
    solution:
      "A Windows desktop app that monitors the PC's network adapters and documents sites, floor plans, racks, cabling and IP addressing in one place. The same interface can run from a separate HTTPS server that receives readings from site agents.",
    features: [
      "Floor plan designer with walls, rooms, devices and cable routes",
      "3D digital twin of the documented site",
      "Cable map, port map and rack views",
      "IP address planning by subnet and VLAN",
      "AutoCAD DXF floor plan import",
      "English and Sinhala interface",
    ],
    tech: ["Go", "React", "TypeScript", "Vite", "WebView2"],
  },
  {
    slug: "learning-management-system",
    published: true,
    title: "Sipsara Knowledge Hub",
    client: "Sipsara Knowledge Hub",
    category: "Business Systems",
    tagline: "Bilingual learning platform for an education institute",
    status: "development",
    theme: { from: "#2e1065", to: "#6d28d9", accent: "#facc15" },
    shots: [
      shot("learning-management-system", "homepage"),
      shot("learning-management-system", "course-catalogue"),
      shot("learning-management-system", "mobile-home", "phone"),
    ],
    liveUrl: "https://sipsara-knowledge-hub.vercel.app/",
    problem:
      "An education institute running physical, online and recorded classes needed one system for its public website, enrolment, classes, attendance and payments, in both Sinhala and English.",
    solution:
      "A bilingual platform with a public website and course catalogue, plus role-based portals for administrators, staff, teachers, students and parents.",
    features: [
      "Sinhala and English public website and course catalogue",
      "Role-based portals for staff, teachers, students and parents",
      "Admissions, enrolment, classes and timetables",
      "QR attendance with audited corrections",
      "Invoices, payments and certificates",
    ],
    tech: ["Next.js", "React", "TypeScript", "NestJS", "PostgreSQL", "Prisma", "Expo"],
  },
  {
    slug: "gate-pass-management-system",
    published: true,
    title: "Enterprise Gate Pass Management System",
    client: "Manufacturing company (name withheld)",
    category: "Business Systems",
    tagline: "Digital gate passes for people, vehicles, goods and visitors",
    status: "prototype",
    theme: { from: "#0b1f3a", to: "#0f766e", accent: "#5eead4" },
    shots: [
      shot("gate-pass-management-system", "dashboard"),
      shot("gate-pass-management-system", "pass-types"),
      shot("gate-pass-management-system", "digital-pass"),
      shot("gate-pass-management-system", "mobile-dashboard", "phone"),
    ],
    // Company name and logo are masked and the QR code is blurred. Data shown is development test data.
    screenshotNote: "Screenshots show development test data. Company branding is hidden.",
    liveUrl: null,
    problem:
      "Paper gate slips for employees, vehicles, goods and visitors were slow to approve and left no reliable record of who approved what and who passed the gate.",
    solution:
      "A bilingual web system where staff request a gate pass, managers approve it on screen, and security checks a QR pass at the gate, with a permanent record of every step.",
    features: [
      "Seven pass types, including employee, vehicle, returnable goods and visitor",
      "Multi-step approvals by role",
      "QR passes checked at the guardroom",
      "Vehicle meter readings and distance",
      "Dashboards for each role",
      "English and Sinhala interface",
    ],
    tech: ["Next.js", "React", "Node.js", "Express", "PostgreSQL"],
  },

  {
    slug: "mould-tracker",
    published: true,
    title: "Mould Tracker",
    client: "Injection moulding and extrusion plant",
    category: "Industrial & IoT",
    tagline: "Location, condition and history of every mould and extrusion die",
    status: "development",
    theme: { from: "#0f2a33", to: "#1d6f77", accent: "#fbbf24" },
    // Screenshots come from the project repository (docs/screenshots) and use fictional data.
    shots: [
      shot("mould-tracker", "search-desktop"),
      shot("mould-tracker", "racks-desktop"),
      shot("mould-tracker", "search-mobile", "phone"),
    ],
    screenshotNote: "Screenshots show fictional data.",
    liveUrl: null,
    problem:
      "Moulds and extrusion dies move between machines, the production floor, the mould room, the tool room and the workshop, so finding one and knowing its condition depended on asking around.",
    solution:
      "A web app that records where each mould and die is, its status and every move and repair, with a rack map of the mould room and a read-only view anyone on the plant network can open.",
    features: [
      "Live location of every mould and die, with moves through an isolation area",
      "Status, blocked cavities, shots to service, work logs with photos and problem reports",
      "Mould room racks by zone, row and pallet position, with free-capacity checks",
      "Seven roles, editable permissions, time-limited grants and a full audit log",
      "English and Sinhala interface",
      "Installable app (PWA, Windows and Android) with LAN HTTPS and passkeys",
    ],
    tech: ["Next.js", "React", "Node.js", "Express", "MongoDB"],
  },

  /* ----- Awaiting owner confirmation and screenshots (not published) ----- */
  { slug: "engineering-warehouse-management", published: false, title: "Engineering Warehouse Management System", category: "Business Systems" },
  { slug: "cmms-platform", published: false, title: "CMMS Platform", category: "Industrial & IoT" },
  { slug: "industrial-iot-monitoring", published: false, title: "Industrial IoT Monitoring System", category: "Industrial & IoT" },
  { slug: "pkv-ai-studio", published: false, title: "PKV AI Studio", category: "Business Systems" },
];

// Cover image fields are derived from the first screenshot.
export const publishedProjects = projects
  .filter((p) => p.published)
  .map((p) => ({ ...p, image: p.shots[0].src, imageWidth: p.shots[0].width, imageHeight: p.shots[0].height }));

export function getProject(slug) {
  return publishedProjects.find((p) => p.slug === slug);
}
