import "server-only";
import { db } from "./db";

/** Public, first-party reviews: PUBLISHED only, never mixed with Google reviews. */
export const publicReviewSelect = {
  id: true, rating: true, title: true, body: true, reply: true, repliedAt: true, createdAt: true, featured: true,
  customer: { select: { contactName: true, companyName: true } },
  project: { select: { name: true } },
};

export async function reviewSummary() {
  if (!process.env.DATABASE_URL) return { count: 0, average: null, dist: [] };
  try {
    const [agg, dist] = await Promise.all([
      db.review.aggregate({ where: { status: "PUBLISHED" }, _avg: { rating: true }, _count: true }),
      db.review.groupBy({ by: ["rating"], where: { status: "PUBLISHED" }, _count: true }),
    ]);
    return { count: agg._count, average: agg._avg.rating, dist: [5, 4, 3, 2, 1].map((n) => ({ rating: n, count: dist.find((d) => d.rating === n)?._count || 0 })) };
  } catch {
    return { count: 0, average: null, dist: [] };
  }
}

export async function featuredReviews(take = 3) {
  if (!process.env.DATABASE_URL) return [];
  return db.review.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ featured: "desc" }, { createdAt: "desc" }], take, select: publicReviewSelect }).catch(() => []);
}

/** Public display name: first name and last initial, so customers are not fully identified. */
export function reviewerName(c) {
  const parts = String(c.contactName || "Customer").trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts.at(-1)[0]}.` : parts[0];
}
