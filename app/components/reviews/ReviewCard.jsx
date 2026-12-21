import { BadgeCheck, Star } from "lucide-react";
import { reviewerName } from "@/app/lib/server/reviews";

export function StarRow({ value, label = true }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={label ? `${value} out of 5 stars` : undefined}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} aria-hidden="true" className={`size-4 ${n <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />)}
    </span>
  );
}

export default function ReviewCard({ r }) {
  return (
    <figure className="card flex h-full flex-col p-6">
      <div className="flex items-center justify-between gap-2"><StarRow value={r.rating} /><time className="text-xs text-ink-muted" dateTime={r.createdAt.toISOString()}>{r.createdAt.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}</time></div>
      {r.title && <p className="mt-3 font-bold">{r.title}</p>}
      <blockquote className="mt-2 flex-1 leading-relaxed whitespace-pre-line text-ink-soft">{r.body}</blockquote>
      {r.reply && <div className="mt-4 rounded-2xl bg-surface p-3 text-sm"><p className="font-semibold">Reply from SmartInnovate</p><p className="mt-1 text-ink-soft">{r.reply}</p></div>}
      <figcaption className="mt-5 text-sm">
        <span className="font-bold">{reviewerName(r.customer)}</span>{r.customer.companyName ? `, ${r.customer.companyName}` : ""}
        <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-brand-emerald-dark"><BadgeCheck aria-hidden="true" className="size-4" />Verified customer · {r.project.name}</span>
      </figcaption>
    </figure>
  );
}
