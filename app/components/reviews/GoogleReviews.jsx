import { fetchGoogleReviews } from "@/app/lib/server/googleReviews";
import { StarRow } from "./ReviewCard";

/** Google reviews with the attribution Google requires. Renders nothing when not configured. */
export default async function GoogleReviews({ limit = 5 }) {
  const g = await fetchGoogleReviews();
  if (g.status !== "ok" || !g.reviews.length) return null;
  return (
    <div className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold">Reviews on Google</h3>
          {g.rating != null && <p className="mt-1 flex items-center gap-2 text-sm text-ink-soft"><StarRow value={g.rating} />{g.rating.toFixed(1)} from {g.count} Google reviews</p>}
        </div>
        <div className="flex gap-2">
          {g.mapsUrl && <a href={g.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-secondary">See all on Google</a>}
          {g.writeUrl && <a href={g.writeUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-secondary">Write a Google review</a>}
        </div>
      </div>
      <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {g.reviews.slice(0, limit).map((r) => (
          <li key={r.id} className="card p-5 text-sm">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {r.authorPhoto && <img src={r.authorPhoto} alt="" width={32} height={32} className="size-8 rounded-full" referrerPolicy="no-referrer" />}
              <div><p className="font-semibold">{r.authorUrl ? <a href={r.authorUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">{r.author}</a> : r.author}</p><p className="text-xs text-ink-muted">{r.relative}</p></div>
            </div>
            <div className="mt-2"><StarRow value={r.rating} /></div>
            <p className="mt-2 line-clamp-6 text-ink-soft">{r.text}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-ink-muted">Reviews from Google. Selected and ordered by Google.</p>
    </div>
  );
}
