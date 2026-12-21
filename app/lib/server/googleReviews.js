import "server-only";
import { db } from "./db";

/**
 * Google reviews through the Places API (New), Place Details.
 * Requires GOOGLE_PLACES_API_KEY (server-only, restrict it to the Places API) and GOOGLE_PLACE_ID.
 * Google returns at most five reviews, chosen by Google. Content is fetched per request and not
 * stored, in line with Google Maps Platform caching terms. Attribution is returned with each review.
 */
export function googleReviewsConfigured() {
  return Boolean(process.env.GOOGLE_PLACES_API_KEY && process.env.GOOGLE_PLACE_ID);
}

export async function googleReviewsEnabled() {
  if (!googleReviewsConfigured()) return false;
  try {
    const s = await db.integrationSetting.findUnique({ where: { key: "google_reviews" } });
    return s ? s.enabled : true;
  } catch {
    return true;
  }
}

export function writeReviewUrl() {
  const id = process.env.GOOGLE_PLACE_ID;
  return id ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(id)}` : null;
}

/** Returns { status: "ok", ... } | { status: "unconfigured" } | { status: "error" }. Never throws. */
export async function fetchGoogleReviews({ fetchImpl = fetch } = {}) {
  if (!(await googleReviewsEnabled())) return { status: "unconfigured" };
  try {
    const res = await fetchImpl(`https://places.googleapis.com/v1/places/${encodeURIComponent(process.env.GOOGLE_PLACE_ID)}`, {
      headers: { "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY, "X-Goog-FieldMask": "displayName,rating,userRatingCount,googleMapsUri,reviews" },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.warn("[google-reviews] HTTP", res.status);
      return { status: "error" };
    }
    const p = await res.json();
    return {
      status: "ok",
      name: p.displayName?.text || null,
      rating: typeof p.rating === "number" ? p.rating : null,
      count: typeof p.userRatingCount === "number" ? p.userRatingCount : null,
      mapsUrl: p.googleMapsUri || null,
      writeUrl: writeReviewUrl(),
      reviews: (p.reviews || []).map((r) => ({
        id: r.name,
        rating: r.rating,
        text: r.text?.text || r.originalText?.text || "",
        published: r.publishTime || null,
        relative: r.relativePublishTimeDescription || null,
        author: r.authorAttribution?.displayName || "Google user",
        authorUrl: r.authorAttribution?.uri || null,
        authorPhoto: r.authorAttribution?.photoUri || null,
        reviewUrl: r.googleMapsUri || null,
      })),
    };
  } catch (e) {
    console.warn("[google-reviews] failed:", e.name);
    return { status: "error" };
  }
}
