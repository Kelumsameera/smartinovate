import { CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { PageHero } from "@/app/components/ui/Section";
import InquiryForm from "@/app/components/InquiryForm";
import TrackedLink from "@/app/components/TrackedLink";
import { site, whatsappLink } from "@/app/lib/site";
import { pageMetadata, JsonLd, breadcrumbSchema } from "@/app/lib/seo";

export const metadata = pageMetadata({
  title: "Request a Quote",
  description:
    "Tell SmartInnovate about your software, website, mobile app, ERP, IoT or automation project and receive a tailored proposal.",
  path: "/get-started",
});

const crumbs = [{ name: "Home", href: "/" }, { name: "Request a Quote", href: "/get-started" }];

const next = [
  "We review your requirements and may ask a few clarifying questions.",
  "We arrange a short call or meeting to understand your goals.",
  "You receive a proposal with scope, timeline and cost.",
];

export default async function GetStartedPage({ searchParams }) {
  const sp = await searchParams;
  const service = typeof sp?.service === "string" ? sp.service.slice(0, 80) : "";
  return (
    <>
      <JsonLd data={breadcrumbSchema(crumbs)} />
      <PageHero
        breadcrumbs={crumbs}
        eyebrow="Request a quote"
        title="Tell us about your project"
        intro="Share a few details and our engineers will get back to you with questions, ideas and a clear proposal."
      />

      <section className="section bg-surface">
        <div className="container-site grid gap-10 lg:grid-cols-[1.6fr_1fr]">
          <div className="card p-6 sm:p-10">
            <h2 className="text-2xl font-bold">Project inquiry</h2>
            <p className="mt-2 mb-8 text-ink-muted">The more context you share, the more useful our first reply will be.</p>
            <InquiryForm defaultService={service} formId="get_started" />
          </div>

          <aside className="space-y-6">
            <div className="card p-6">
              <h2 className="text-lg font-bold">What happens next</h2>
              <ol className="mt-5 space-y-4">
                {next.map((n, i) => (
                  <li key={n} className="flex gap-3 text-sm text-ink-soft">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">{i + 1}</span>
                    {n}
                  </li>
                ))}
              </ol>
            </div>
            <div className="card space-y-4 p-6 text-sm text-ink-soft">
              <p className="flex gap-3"><ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-brand-blue" /> Your details are used only to respond to this inquiry.</p>
              <p className="flex gap-3"><CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-brand-emerald" /> No obligation — ask questions before you commit.</p>
              <p className="flex gap-3"><Clock aria-hidden="true" className="size-5 shrink-0 text-brand-blue" /> Prefer to talk now? Call {site.phone.display}.</p>
            </div>
            <div className="rounded-2xl bg-navy-900 p-6 text-white">
              <h2 className="text-lg font-bold text-white">Prefer WhatsApp?</h2>
              <p className="mt-2 text-sm text-slate-300">Send us a message and we’ll continue the conversation there.</p>
              <TrackedLink
                href={whatsappLink("Hello SmartInnovate, I'd like a quote for a project.")}
                event="whatsapp_click"
                params={{ location: "get_started_aside" }}
                className="btn btn-whatsapp mt-5 w-full"
              >
                <FaWhatsapp aria-hidden="true" className="size-5" /> Chat on WhatsApp
              </TrackedLink>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
