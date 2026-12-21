/**
 * Service catalogue. `slug` values for existing pages are unchanged so
 * published URLs keep working. Services with a dedicated landing page
 * (e-commerce, ERP/POS) set `href` to that page instead.
 */
export const services = [
  {
    slug: "custom-software-development",
    title: "Custom Software Development",
    short: "Custom Software",
    icon: "code",
    accent: "blue",
    summary:
      "Business software designed around your workflows — from internal tools to complete enterprise platforms.",
    intro:
      "Off-the-shelf software forces your team to work around its limits. We design and build software that fits the way your organisation actually operates, and that can grow with it.",
    capabilities: [
      "Enterprise web applications",
      "Workflow and approval systems",
      "API design and third-party integration",
      "Legacy system modernisation",
      "Role-based dashboards and reporting",
      "Secure multi-user access control",
    ],
    deliverables: [
      "Requirements and process mapping",
      "System architecture and data model",
      "UI/UX design for each user role",
      "Tested, documented source code",
      "Deployment and handover",
    ],
    tech: ["Next.js", "React", "Node.js", "PostgreSQL", "MongoDB", "REST APIs"],
    useCases: [
      "Replacing spreadsheets and paper forms with a central system",
      "Connecting separate tools so data is entered once",
      "Giving managers live visibility of operations",
    ],
    keywords: ["custom software development Sri Lanka", "enterprise software Sri Lanka", "business software development"],
  },
  {
    slug: "web-development",
    title: "Website Development",
    short: "Websites",
    icon: "globe",
    accent: "cyan",
    summary:
      "Fast, search-friendly corporate websites and web applications that turn visitors into enquiries.",
    intro:
      "Your website is often the first conversation a client has with your business. We build responsive, accessible and fast websites with clear messaging and a structure search engines understand.",
    capabilities: [
      "Corporate and service-business websites",
      "Landing pages built for lead generation",
      "Content management and blog setup",
      "Technical SEO and structured data",
      "Performance and Core Web Vitals tuning",
      "Analytics and conversion tracking",
    ],
    deliverables: [
      "Sitemap and content structure",
      "Responsive design for phone, tablet and desktop",
      "Contact and inquiry flows",
      "SEO metadata, sitemap and robots configuration",
      "Hosting and domain setup support",
    ],
    tech: ["Next.js", "React", "Tailwind CSS", "Vercel", "Google Analytics"],
    useCases: [
      "A professional web presence for a growing company",
      "Rebuilding a slow or outdated website",
      "Campaign pages for a new product or service",
    ],
    keywords: ["website development Sri Lanka", "web design company Sri Lanka", "Next.js developer Sri Lanka"],
  },
  {
    slug: "mobile-app-development",
    title: "Mobile App Development",
    short: "Mobile Apps",
    icon: "smartphone",
    accent: "blue",
    summary:
      "Android and iOS applications for customers, field teams and operations — designed for real-world use.",
    intro:
      "We build mobile apps that are simple to use, work reliably on everyday devices, and connect securely to your business systems.",
    capabilities: [
      "Cross-platform Android and iOS apps",
      "Customer-facing booking and ordering apps",
      "Field-service and inspection apps",
      "Offline-capable data capture",
      "Push notifications",
      "Backend APIs and admin panels",
    ],
    deliverables: [
      "User journeys and interface design",
      "App development and device testing",
      "Store listing preparation",
      "Admin dashboard and API",
      "Post-launch maintenance plan",
    ],
    tech: ["React Native", "Flutter", "Node.js", "Firebase", "REST APIs"],
    useCases: [
      "Letting customers book or order from their phone",
      "Replacing paper checklists for field technicians",
      "Giving staff mobile access to internal systems",
    ],
    keywords: ["mobile app development Sri Lanka", "Android app developer Sri Lanka", "iOS app development"],
  },
  {
    slug: "ecommerce-solutions",
    href: "/ecommerce",
    title: "E-commerce Solutions",
    short: "E-commerce",
    icon: "cart",
    accent: "green",
    summary:
      "Online stores with product management, secure payments and order tracking, built for Sri Lankan and global buyers.",
    intro:
      "We build online stores that are easy for customers to buy from and easy for your team to run.",
    capabilities: [
      "Product catalogue and inventory",
      "Local and international payment gateways",
      "Order management and tracking",
      "Customer accounts",
      "Mobile-first checkout",
      "SEO-ready product pages",
    ],
    deliverables: [],
    tech: ["Next.js", "Node.js", "MongoDB", "PayHere", "Stripe"],
    useCases: [],
    keywords: ["e-commerce website development Sri Lanka", "online store development"],
  },
  {
    slug: "erp-pos-systems",
    href: "/solutions/erp-pos-systems",
    title: "ERP and POS Systems",
    short: "ERP & POS",
    icon: "boxes",
    accent: "navy",
    summary:
      "Connected sales, inventory, purchasing and reporting — one system instead of disconnected spreadsheets.",
    intro: "",
    capabilities: [
      "Point of sale and billing",
      "Inventory and stock control",
      "Purchasing and suppliers",
      "Multi-branch reporting",
    ],
    deliverables: [],
    tech: ["Next.js", "Node.js", "PostgreSQL"],
    useCases: [],
    keywords: ["ERP system Sri Lanka", "POS system Sri Lanka"],
  },
  {
    slug: "industrial-automation",
    title: "Industrial Automation",
    short: "Automation",
    icon: "factory",
    accent: "green",
    summary:
      "PLC, SCADA and machine-control engineering that improves reliability and visibility on the factory floor.",
    intro:
      "Our engineers combine control-system experience with software development, so automation projects connect cleanly to the dashboards and reports your managers rely on.",
    capabilities: [
      "PLC programming and modification",
      "SCADA and HMI development",
      "Machine and process automation",
      "Production data collection",
      "Alarm and downtime monitoring",
      "Integration with business systems",
    ],
    deliverables: [
      "Site survey and requirement study",
      "Control logic and HMI design",
      "Panel and wiring documentation",
      "Commissioning support",
      "Operator handover",
    ],
    tech: ["PLC", "SCADA", "HMI", "Modbus", "MQTT", "Node-RED"],
    useCases: [
      "Automating a manual or semi-automatic process",
      "Collecting machine data for production reports",
      "Adding remote visibility to existing equipment",
    ],
    keywords: ["industrial automation Sri Lanka", "PLC programming Sri Lanka", "SCADA Sri Lanka"],
  },
  {
    slug: "iot-home-automation",
    title: "IoT and Embedded Systems",
    short: "IoT & Embedded",
    icon: "cpu",
    accent: "cyan",
    summary:
      "Connected sensors, controllers and dashboards for remote monitoring, alerts and smart control.",
    intro:
      "We design IoT systems end to end — the device, the connectivity and the dashboard — so data from the field arrives where decisions are made.",
    capabilities: [
      "Sensor and controller integration",
      "ESP32 and microcontroller firmware",
      "MQTT and cloud data pipelines",
      "Real-time monitoring dashboards",
      "Threshold alerts and notifications",
      "Smart home and building automation",
    ],
    deliverables: [
      "Device selection and prototyping",
      "Firmware development",
      "Cloud backend and dashboard",
      "Field installation support",
      "Documentation and training",
    ],
    tech: ["ESP32", "Arduino", "MQTT", "Node.js", "InfluxDB", "Grafana"],
    useCases: [
      "Monitoring temperature, energy or equipment status remotely",
      "Receiving alerts before a fault becomes downtime",
      "Automating lighting, access or climate control",
    ],
    keywords: ["IoT solutions Sri Lanka", "embedded systems Sri Lanka", "home automation Sri Lanka"],
  },
  {
    slug: "cloud-solutions",
    title: "Cloud and DevOps Solutions",
    short: "Cloud & DevOps",
    icon: "cloud",
    accent: "blue",
    summary:
      "Reliable hosting, automated deployment and monitoring so your applications stay available and secure.",
    intro:
      "We set up the infrastructure behind your applications — hosting, deployment pipelines, backups and monitoring — and keep it maintainable.",
    capabilities: [
      "Cloud hosting setup and migration",
      "CI/CD deployment pipelines",
      "Containerisation with Docker",
      "Backups and disaster recovery",
      "Monitoring and logging",
      "Security hardening",
    ],
    deliverables: [
      "Infrastructure assessment",
      "Environment and pipeline setup",
      "Backup and recovery plan",
      "Monitoring configuration",
      "Runbook documentation",
    ],
    tech: ["Vercel", "AWS", "Docker", "GitHub Actions", "Linux", "Nginx"],
    useCases: [
      "Moving an application from a single server to managed hosting",
      "Automating deployments to remove manual errors",
      "Adding backups and monitoring to an existing system",
    ],
    keywords: ["cloud solutions Sri Lanka", "DevOps services Sri Lanka"],
  },
  {
    slug: "it-consulting",
    title: "IT Consulting",
    short: "IT Consulting",
    icon: "compass",
    accent: "navy",
    summary:
      "Independent technical advice to plan systems, choose technology and reduce project risk.",
    intro:
      "Before you invest in a system, it helps to know what you actually need. We review your processes and existing technology and give practical, vendor-neutral recommendations.",
    capabilities: [
      "Technology and digital-transformation planning",
      "System and security reviews",
      "Software selection support",
      "Process analysis and automation opportunities",
      "Project scoping and estimation",
      "Technical due diligence",
    ],
    deliverables: [
      "Current-state assessment",
      "Recommendations report",
      "Implementation roadmap",
      "Budget and effort estimates",
    ],
    tech: ["Process mapping", "Architecture review", "Security review"],
    useCases: [
      "Planning a first business system",
      "Getting a second opinion on a proposed solution",
      "Prioritising which processes to automate first",
    ],
    keywords: ["IT consulting Sri Lanka", "technology consulting Sri Lanka"],
  },
  {
    slug: "ai-solutions",
    title: "AI Solutions",
    short: "AI Solutions",
    icon: "sparkles",
    accent: "cyan",
    summary:
      "Practical AI features inside your business software: assistants, document handling and smarter search.",
    intro:
      "AI is most useful when it is built into the tools your team already uses and checked against your own data. We add focused AI features to new and existing systems, with clear limits on what the model can see and do.",
    capabilities: [
      "AI assistants and chat built into your app",
      "Document and form data extraction",
      "Search across your own documents",
      "Content drafting and translation workflows",
      "Integration with hosted or local AI models",
      "Usage limits, logging and human review",
    ],
    deliverables: [
      "Use-case review and feasibility check",
      "Prototype tested on your sample data",
      "Production integration with access control",
      "Cost and privacy notes for each model choice",
    ],
    tech: ["Large language models", "Python", "Node.js", "Vector search", "REST APIs"],
    useCases: [
      "Answering staff questions from internal manuals",
      "Reading invoices or forms into a database",
      "Helping customers find the right product or tour",
    ],
    keywords: ["AI solutions Sri Lanka", "AI integration", "AI chatbot development Sri Lanka"],
  },
  {
    slug: "network-monitoring",
    title: "Network Monitoring and Documentation",
    short: "Network Monitoring",
    icon: "network",
    accent: "blue",
    summary:
      "See your factory or office network in one place: devices, cabling, racks, floor plans and traffic.",
    intro:
      "When a link goes down, the first question is where it is and what depends on it. We document your network on real floor plans and rack layouts and set up monitoring, so your team can find faults faster.",
    capabilities: [
      "Network and device inventory",
      "Floor plan, cabling and rack documentation",
      "IP address and VLAN planning",
      "Interface and traffic monitoring",
      "Industrial network segmentation reviews",
      "CCTV and Wi-Fi coverage planning",
    ],
    deliverables: [
      "Site survey and device inventory",
      "Documented floor plans and rack layouts",
      "Monitoring setup and alert rules",
      "Handover guide for your IT team",
    ],
    tech: ["Network Vision Enterprise", "SNMP", "Go", "React"],
    useCases: [
      "Documenting a factory network that grew without drawings",
      "Planning cabling and racks for a new building",
      "Finding which devices a failed switch affects",
    ],
    keywords: ["network monitoring Sri Lanka", "network documentation", "industrial network Sri Lanka"],
  },
  {
    slug: "learning-management-systems",
    href: "/solutions/learning-management-systems",
    title: "Learning Management Systems",
    short: "LMS",
    icon: "graduation",
    accent: "green",
    summary:
      "Online learning platforms for institutes and companies: courses, classes, attendance and payments.",
    capabilities: [
      "Course catalogue and enrolment",
      "Live, recorded and physical classes",
      "QR attendance and results",
      "Invoices and payments",
    ],
    tech: ["Next.js", "NestJS", "PostgreSQL"],
  },
];

export function serviceHref(s) {
  return s.href || `/services/${s.slug}`;
}

/** Services that are rendered by the generic /services/[slug] page. */
export const detailServices = services.filter((s) => !s.href);

export function getService(slug) {
  return detailServices.find((s) => s.slug === slug);
}

export const serviceOptions = [
  ...services.map((s) => s.title),
  "Industrial IoT Monitoring",
  "Enterprise Business Solutions",
  "Other / Not sure yet",
];
