import Link from "next/link";
import { CheckCircle2, ArrowRight, ChevronDown } from "lucide-react";
import { PageHero, SectionHeader } from "@/app/components/ui/Section";
import { BrowserFrame } from "@/app/components/ui/Mockups";
import { IconTile } from "@/app/components/ui/Icon";
import { CTABand } from "@/app/components/blocks";
import Reveal from "@/app/components/Reveal";
import TrackedLink from "@/app/components/TrackedLink";
import ViewEvent from "@/app/components/ViewEvent";
import { pageMetadata, JsonLd, serviceSchema, breadcrumbSchema } from "@/app/lib/seo";

const path = "/ecommerce";

export const metadata = pageMetadata({
  title: "E-commerce Website Development in Sri Lanka",
  description:
    "SmartInnovate builds secure, mobile-first e-commerce websites with product management, local and international payments and order tracking for Sri Lankan businesses.",
  path,
  keywords: ["e-commerce website development Sri Lanka", "online store development Sri Lanka", "PayHere integration", "custom e-commerce"],
});

const crumbs = [
  { name: "Home", href: "/" },
  { name: "Services", href: "/services" },
  { name: "E-commerce Solutions", href: path },
];

const features = [
  { icon: "boxes", title: "Product & inventory management", text: "Categories, variants, stock levels and bulk updates from a simple admin panel." },
  { icon: "shield", title: "Secure payments", text: "Local gateways such as PayHere, plus card and international options." },
  { icon: "smartphone", title: "Mobile-first checkout", text: "Fast pages and a short checkout designed for phone shoppers." },
  { icon: "search", title: "SEO-ready product pages", text: "Clean URLs, structured data and metadata so products can be found." },
  { icon: "clipboard", title: "Orders & delivery tracking", text: "Order statuses, customer notifications and delivery records." },
  { icon: "activity", title: "Analytics", text: "Sales reports and conversion tracking to see what works." },
];

const industries = [
  "Fashion & apparel", "Electronics & computers", "Beauty & cosmetics", "Grocery", "Healthcare & pharmacy",
  "Jewellery", "Furniture", "Auto parts", "Sports & fitness", "Stationery",
];

const faqs = [
  {
    q: "How much does an e-commerce website cost?",
    a: "Cost depends on the number of products, payment and delivery integrations, and any custom features. After a short discussion we provide a fixed quotation with a clear scope.",
  },
  {
    q: "Which platform should I use?",
    a: "Hosted platforms such as Shopify suit a quick launch, WooCommerce suits WordPress users, and a custom build suits businesses that need their own workflows or integrations. We recommend the option that fits your budget and plans.",
  },
  {
    q: "Can customers pay with local cards and online banking?",
    a: "Yes. We integrate Sri Lankan payment gateways such as PayHere, and international options where your business qualifies.",
  },
  {
    q: "Do you help after the store goes live?",
    a: "Yes. We offer maintenance, updates and support plans, agreed in writing before launch.",
  },
];

export default function EcommercePage() {
  return (
    <>
      <JsonLd data={serviceSchema({ name: "E-commerce Website Development", description: metadata.description, path })} />
      <JsonLd data={breadcrumbSchema(crumbs)} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
      <ViewEvent event="view_service" params={{ service: "ecommerce-solutions" }} />

      <PageHero
        breadcrumbs={crumbs}
        eyebrow="E-commerce Solutions"
        title="Online stores built to sell"
        intro="Secure, fast and mobile-first e-commerce websites for businesses in Sri Lanka and beyond — with the admin tools your team needs to run them."
        aside={
          <BrowserFrame
            src="/projects/ecommerce.png"
            alt="Computer store e-commerce platform built by SmartInnovate"
            url="https://i-computers-frontend-chi.vercel.app"
            fit="contain"
            priority
            sizes="(min-width: 1024px) 480px, 100vw"
          />
        }
      >
        <TrackedLink href="/get-started?service=E-commerce%20Solutions" event="quote_start" params={{ location: "ecommerce_hero" }} className="btn btn-primary">
          Request a Quote
        </TrackedLink>
        <Link href="/projects/ecommerce-platform" className="btn btn-ghost-light">View case study</Link>
      </PageHero>

      <section className="section" aria-labelledby="features">
        <div className="container-site">
          <SectionHeader id="features" eyebrow="Features" title="Everything you need to sell online" />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <Reveal key={f.title} delay={(i % 3) * 70} className="card p-6">
                <IconTile name={f.icon} accent={i % 2 ? "green" : "blue"} />
                <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
                <p className="mt-2 text-[0.95rem] text-ink-muted">{f.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-surface" aria-labelledby="industries">
        <div className="container-site grid gap-10 lg:grid-cols-2 lg:items-center">
          <SectionHeader
            id="industries"
            eyebrow="Industries"
            title="Stores for many kinds of business"
            intro="Whether you sell a handful of premium products or thousands of items, we shape the catalogue, checkout and delivery flow around your customers."
          />
          <ul className="grid grid-cols-2 gap-3">
            {industries.map((ind) => (
              <li key={ind} className="flex items-center gap-2.5 rounded-2xl border border-black/5 bg-white/70 backdrop-blur-xl px-4 py-3 text-sm font-medium text-ink-soft">
                <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-brand-emerald" /> {ind}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="faq">
        <div className="container-site max-w-4xl">
          <SectionHeader id="faq" eyebrow="FAQ" title="Frequently asked questions" align="center" />
          <div className="mt-10 divide-y divide-line rounded-2xl border border-line bg-white">
            {faqs.map((f) => (
              <details key={f.q} className="group p-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-brand-blue transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-8 text-center">
            <Link href="/services/web-development" className="inline-flex items-center gap-1.5 font-semibold text-brand-blue hover:underline">
              Need a website without a store? See Website Development <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </p>
        </div>
      </section>

      <CTABand location="ecommerce_cta" title="Ready to launch your online store?" />
    </>
  );
}
