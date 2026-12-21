import { PageHero } from "@/app/components/ui/Section";
import { pageMetadata } from "@/app/lib/seo";
import { publishedPage } from "@/app/lib/server/content";

export const metadata = pageMetadata({ title: "Terms and Conditions", description: "Terms for using the SmartInnovate website, customer portal and services.", path: "/terms" });
export const revalidate = 300;

// Default text is shown until a published "terms" page exists in the CMS.
export default async function Terms() {
  const cms = await publishedPage("terms");
  return (
    <>
      <PageHero eyebrow="Legal" title="Terms and Conditions" />
      <section className="container-site pb-24">
        <article className="prose-site mx-auto max-w-3xl">
          {cms ? <div dangerouslySetInnerHTML={{ __html: cms.html }} /> : (
            <>
              <p>These terms apply to the SmartInnovate website and customer portal. Project work is also governed by the quotation or agreement you accept for that project; where they differ, the signed agreement prevails.</p>
              <h2>Your account</h2>
              <p>Keep your sign-in details private and tell us promptly if you think your account has been used without permission. We may suspend accounts that are used to misuse the service or to access information belonging to others.</p>
              <h2>Quotations and invoices</h2>
              <p>Quotations are valid until the expiry date shown. Accepting a quotation in the portal records your acceptance with a time stamp. Invoices are payable by the due date shown; payment records are confirmed by our finance team.</p>
              <h2>Your content and files</h2>
              <p>Files you upload stay yours. We use them only to deliver your project and support requests, and only people working on your project can open them.</p>
              <h2>Reviews</h2>
              <p>Reviews must describe your own genuine experience with a completed project. We publish positive and negative reviews alike and remove only content that is unlawful, abusive, off-topic or shares private information.</p>
              <h2>Contact</h2>
              <p>Questions about these terms can be sent through our contact page.</p>
            </>
          )}
        </article>
      </section>
    </>
  );
}
