import { Mail, Phone, MapPin, ExternalLink } from "lucide-react";
import { FaWhatsapp, FaFacebookF } from "react-icons/fa";
import { PageHero } from "@/app/components/ui/Section";
import InquiryForm from "@/app/components/InquiryForm";
import TrackedLink from "@/app/components/TrackedLink";
import { site, whatsappLink } from "@/app/lib/site";
import { pageMetadata, JsonLd, breadcrumbSchema } from "@/app/lib/seo";

export const metadata = pageMetadata({
  title: "Contact Us",
  description:
    "Contact SmartInnovate in Panadura, Sri Lanka for software, website, mobile app, IoT and industrial automation projects. Call, WhatsApp or send an inquiry.",
  path: "/contact",
  keywords: ["contact software company Sri Lanka", "web development Panadura", "SmartInnovate contact"],
});

const crumbs = [{ name: "Home", href: "/" }, { name: "Contact", href: "/contact" }];

export default function ContactPage() {
  const channels = [
    { icon: <Phone aria-hidden="true" className="size-5" />, label: "Call us", value: site.phone.display, href: site.phone.href, event: "phone_click" },
    { icon: <FaWhatsapp aria-hidden="true" className="size-5" />, label: "WhatsApp", value: site.whatsapp.display, href: whatsappLink("Hello SmartInnovate, I'd like to discuss a project."), event: "whatsapp_click" },
    { icon: <Mail aria-hidden="true" className="size-5" />, label: "Email", value: site.email, href: `mailto:${site.email}`, event: "email_click" },
    { icon: <FaFacebookF aria-hidden="true" className="size-5" />, label: "Facebook", value: "SmartInnovate Page", href: site.social.facebook, event: "social_click" },
  ];
  return (
    <>
      <JsonLd data={breadcrumbSchema(crumbs)} />
      <PageHero
        breadcrumbs={crumbs}
        eyebrow="Contact"
        title="Let’s talk about your project"
        intro="Reach us by phone, WhatsApp or email, or send the form below. We work with clients across Sri Lanka and internationally."
      />

      <section className="section bg-surface">
        <div className="container-site grid gap-10 lg:grid-cols-[1fr_1.5fr]">
          <div className="space-y-6">
            <ul className="grid gap-3">
              {channels.map((c) => (
                <li key={c.label}>
                  <TrackedLink
                    href={c.href}
                    event={c.event}
                    params={{ location: "contact_page", method: c.label.toLowerCase() }}
                    className="card card-hover flex items-center gap-4 p-5"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-brand-blue ring-1 ring-line">{c.icon}</span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold tracking-wider text-ink-muted uppercase">{c.label}</span>
                      <span className="block truncate font-semibold text-ink">{c.value}</span>
                    </span>
                  </TrackedLink>
                </li>
              ))}
            </ul>

            <div className="card overflow-hidden">
              <div className="flex gap-4 p-5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-brand-blue ring-1 ring-line">
                  <MapPin aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Office</p>
                  <address className="font-semibold not-italic">{site.address.full}</address>
                  <a href={site.address.mapsLink} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-brand-blue hover:underline">
                    Open in Google Maps <ExternalLink aria-hidden="true" className="size-3.5" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </div>
              </div>
              <iframe
                title="Map showing SmartInnovate office in Panadura"
                src={site.address.mapsEmbed}
                className="h-64 w-full border-t border-line"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          <div className="card p-6 sm:p-10">
            <h2 className="text-2xl font-bold">Send us a message</h2>
            <p className="mt-2 mb-8 text-ink-muted">We’ll reply by email. Add your phone number if you’d prefer a call or WhatsApp.</p>
            <InquiryForm formId="contact" />
          </div>
        </div>
      </section>
    </>
  );
}
