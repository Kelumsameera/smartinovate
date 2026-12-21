import Link from "next/link";
import { PageHero } from "@/app/components/ui/Section";
import { pageMetadata } from "@/app/lib/seo";
import { db } from "@/app/lib/server/db";
import { publicReviewSelect, reviewSummary } from "@/app/lib/server/reviews";
import ReviewCard, { StarRow } from "@/app/components/reviews/ReviewCard";
import GoogleReviews from "@/app/components/reviews/GoogleReviews";

export const metadata = pageMetadata({ title: "Customer reviews", description: "Reviews from verified SmartInnovate customers about projects we delivered.", path: "/reviews" });
export const dynamic = "force-dynamic";
const PER = 12;

export default async function Reviews({ searchParams }) {
  const sp = await searchParams;
  const rating = [1, 2, 3, 4, 5].includes(Number(sp.rating)) ? Number(sp.rating) : null;
  const sort = sp.sort === "rating" ? "rating" : "newest";
  const page = Math.max(1, Number(sp.page) || 1);
  const where = { status: "PUBLISHED", ...(rating ? { rating } : {}) };
  const [summary, rows, total] = await Promise.all([
    reviewSummary(),
    db.review.findMany({ where, select: publicReviewSelect, orderBy: sort === "rating" ? [{ rating: "desc" }, { createdAt: "desc" }] : { createdAt: "desc" }, take: PER, skip: (page - 1) * PER }).catch(() => []),
    db.review.count({ where }).catch(() => 0),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER));
  const q = (o) => { const p = new URLSearchParams({ ...(rating ? { rating } : {}), ...(sort !== "newest" ? { sort } : {}), ...o }); for (const [k, v] of [...p]) if (!v) p.delete(k); const s = p.toString(); return s ? `/reviews?${s}` : "/reviews"; };
  return (
    <>
      <PageHero breadcrumbs={[{ name: "Home", href: "/" }, { name: "Reviews", href: "/reviews" }]} eyebrow="Reviews" title="Customer reviews" intro="Every review here was written by a signed-in customer about a project we completed for them. We publish positive and critical reviews alike; moderation only removes spam, abuse or private information." />
      <section className="section">
        <div className="container-site">
          {summary.count > 0 ? (
            <div className="grid gap-10 lg:grid-cols-[18rem_1fr]">
              <aside>
                <div className="card p-6">
                  <p className="text-4xl font-extrabold">{summary.average.toFixed(1)}</p>
                  <StarRow value={summary.average} />
                  <p className="mt-1 text-sm text-ink-muted">{summary.count} verified review{summary.count === 1 ? "" : "s"}</p>
                  <ul className="mt-5 space-y-1.5">
                    {summary.dist.map((d) => (
                      <li key={d.rating}>
                        <Link href={q({ rating: rating === d.rating ? "" : String(d.rating), page: "" })} aria-current={rating === d.rating ? "true" : undefined} className={`flex items-center gap-2 rounded-lg px-1.5 py-1 text-sm hover:bg-surface ${rating === d.rating ? "bg-surface font-semibold" : ""}`}>
                          <span className="w-12">{d.rating} star</span>
                          <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${(d.count / summary.count) * 100}%` }} /></span>
                          <span className="w-6 text-right tabular-nums">{d.count}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </aside>
              <div>
                <nav aria-label="Sort reviews" className="mb-5 flex gap-2 text-sm">
                  <Link href={q({ sort: "", page: "" })} className={`btn btn-sm ${sort === "newest" ? "btn-primary" : "btn-secondary"}`}>Newest</Link>
                  <Link href={q({ sort: "rating", page: "" })} className={`btn btn-sm ${sort === "rating" ? "btn-primary" : "btn-secondary"}`}>Highest rated</Link>
                  {rating && <Link href={q({ rating: "", page: "" })} className="btn btn-sm btn-secondary">Clear filter</Link>}
                </nav>
                {rows.length ? <div className="grid gap-6 md:grid-cols-2">{rows.map((r) => <ReviewCard key={r.id} r={r} />)}</div> : <p className="text-ink-soft">No reviews match this filter.</p>}
                {pages > 1 && (
                  <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-3 text-sm">
                    {page > 1 && <Link className="btn btn-sm btn-secondary" href={q({ page: String(page - 1) })}>Previous</Link>}
                    <span>Page {page} of {pages}</span>
                    {page < pages && <Link className="btn btn-sm btn-secondary" href={q({ page: String(page + 1) })}>Next</Link>}
                  </nav>
                )}
              </div>
            </div>
          ) : <p className="text-ink-soft">No published reviews yet. Customers can review a completed project from their <Link className="font-semibold text-brand-blue" href="/portal/reviews">customer portal</Link>.</p>}
          <GoogleReviews />
        </div>
      </section>
    </>
  );
}
