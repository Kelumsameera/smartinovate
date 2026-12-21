import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { featuredReviews, reviewSummary } from "@/app/lib/server/reviews";
import ReviewCard, { StarRow } from "./ReviewCard";
import GoogleReviews from "./GoogleReviews";
import { SectionHeader } from "../ui/Section";

/** Homepage reviews. Hidden entirely until there is at least one published review. */
export default async function ReviewsSection() {
  const [summary, items] = await Promise.all([reviewSummary(), featuredReviews(3)]);
  const google = <GoogleReviews limit={3} />;
  if (!summary.count) return <section className="container-site empty:hidden">{google}</section>;
  return (
    <section className="section" aria-labelledby="reviews-heading">
      <div className="container-site">
        <SectionHeader eyebrow="Reviews" id="reviews-heading" title="What verified customers say" align="center" />
        <p className="mt-4 flex items-center justify-center gap-2 text-ink-soft"><StarRow value={summary.average} />{summary.average.toFixed(1)} out of 5 from {summary.count} verified review{summary.count === 1 ? "" : "s"}</p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">{items.map((r) => <ReviewCard key={r.id} r={r} />)}</div>
        <div className="mt-8 text-center"><Link href="/reviews" className="btn btn-secondary">Read all reviews <ArrowRight aria-hidden="true" className="size-4" /></Link></div>
        {google}
      </div>
    </section>
  );
}
