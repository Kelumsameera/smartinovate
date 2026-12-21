import { PageHero } from "@/app/components/ui/Section";
import { site } from "@/app/lib/site";
import { pageMetadata } from "@/app/lib/seo";

export const metadata = pageMetadata({
  title: "Privacy Policy",
  description: "How SmartInnovate collects, uses and protects information submitted through this website.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <>
      <PageHero
        breadcrumbs={[{ name: "Home", href: "/" }, { name: "Privacy Policy", href: "/privacy" }]}
        eyebrow="Legal"
        title="Privacy Policy"
        intro="This page explains what information we collect through this website and how we use it."
      />
      <section className="section">
        <div className="container-site prose-site max-w-3xl space-y-8 text-[1.05rem]">
          <div>
            <h2 className="mb-3 text-2xl font-bold">Information you send us</h2>
            <p>
              When you submit an inquiry we receive the details you enter — such as your name, email address, phone
              number, company, the service you are interested in and your project description. We use this
              information only to respond to your inquiry and to discuss and deliver the services you request.
            </p>
            <p>
              Inquiries are delivered to our team by email and/or WhatsApp Business. We do not sell your information
              or share it with third parties for their own marketing.
            </p>
          </div>
          <div>
            <h2 className="mb-3 text-2xl font-bold">Analytics and cookies</h2>
            <p>
              With your consent, we use Google Tag Manager and Google Analytics to understand how visitors use the
              site — for example which pages are viewed and which buttons are clicked. Analytics and advertising
              storage is disabled until you accept it in the cookie banner. We never send form contents such as
              names, emails or phone numbers to analytics tools.
            </p>
            <p>You can change your choice at any time by clearing this site’s data in your browser.</p>
          </div>
          <div>
            <h2 className="mb-3 text-2xl font-bold">Retention and your rights</h2>
            <p>
              We keep inquiry information for as long as needed to respond and, if you become a client, for the
              duration of our business relationship and any legal record-keeping requirements. You may ask us to
              access, correct or delete your information.
            </p>
          </div>
          <div>
            <h2 className="mb-3 text-2xl font-bold">Contact</h2>
            <p>
              For privacy questions contact {site.name} at <a className="font-semibold text-brand-blue underline" href={`mailto:${site.email}`}>{site.email}</a>{" "}
              or {site.phone.display}, {site.address.full}.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
