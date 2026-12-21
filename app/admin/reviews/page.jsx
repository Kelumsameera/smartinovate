import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { listParams, pages, keep, contains } from "@/app/lib/server/list";
import { fetchGoogleReviews, googleReviewsConfigured } from "@/app/lib/server/googleReviews";
import { PageHeader, Panel, Pill, Field, Empty, Pagination, Filters, Stat, fmtDate, fmtDateTime } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import { Stars } from "@/app/components/app/StarInput";
import { moderateReviewAction, inviteReviewsAction } from "@/app/lib/server/actions/admin";
import { Star, Clock, Flag, CheckCircle2 } from "lucide-react";

export const metadata = { title: "Reviews" };
const STATUSES = ["PENDING", "PUBLISHED", "REJECTED", "REPORTED", "REMOVED"];

// Very simple spam signals, shown to moderators as hints only. They never auto-remove a review.
function spamHints(text) {
  const hints = [];
  if (/(https?:\/\/|www\.)/i.test(text)) hints.push("contains a link");
  if (/(.)\1{6,}/.test(text)) hints.push("repeated characters");
  if (text.length > 30 && text === text.toUpperCase()) hints.push("all capitals");
  return hints;
}

export default async function Reviews({ searchParams }) {
  await requirePage("reviews.moderate", "/admin/reviews");
  const sp = await searchParams;
  const { page, take, skip, q } = listParams(sp, {});
  const status = STATUSES.includes(sp.status) ? sp.status : sp.status === "all" ? undefined : "PENDING";
  const where = { ...(status ? { status } : {}), ...(sp.rating ? { rating: Number(sp.rating) } : {}), ...(q ? { OR: [{ body: contains(q) }, { title: contains(q) }, { customer: { contactName: contains(q) } }] } : {}) };
  const [rows, total, counts, avg, dist, invitable, google] = await Promise.all([
    db.review.findMany({ where, orderBy: { createdAt: "desc" }, take, skip, include: { customer: true, project: { select: { name: true } }, moderation: { orderBy: { createdAt: "desc" } } } }),
    db.review.count({ where }),
    db.review.groupBy({ by: ["status"], _count: true }),
    db.review.aggregate({ where: { status: "PUBLISHED" }, _avg: { rating: true }, _count: true }),
    db.review.groupBy({ by: ["rating"], where: { status: "PUBLISHED" }, _count: true }),
    db.project.count({ where: { status: "COMPLETED", deletedAt: null, reviews: { none: {} }, customer: { userId: { not: null } } } }),
    fetchGoogleReviews(),
  ]);
  const c = (s) => counts.find((x) => x.status === s)?._count || 0;
  const kept = keep(sp, ["q", "status", "rating"]);
  const actorIds = [...new Set(rows.flatMap((r) => r.moderation.map((m) => m.actorId)))];
  const actors = await db.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, name: true } });
  const who = (id) => actors.find((a) => a.id === id)?.name || "User";

  return (
    <>
      <PageHeader title="Reviews" description="Website reviews come from verified customers of completed projects. Google reviews are shown separately and never mixed into the website rating." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Reviews" }]}
        actions={<form action={inviteReviewsAction}><button className="btn btn-sm btn-secondary" disabled={!invitable}>Invite {invitable} eligible customer{invitable === 1 ? "" : "s"}</button></form>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Website rating" value={avg._count ? `${avg._avg.rating.toFixed(1)} / 5` : "No reviews"} hint={`${avg._count} published`} icon={Star} tone="amber" />
        <Stat label="Pending moderation" value={c("PENDING")} icon={Clock} tone="violet" href="/admin/reviews?status=PENDING" />
        <Stat label="Reported" value={c("REPORTED")} icon={Flag} tone="red" href="/admin/reviews?status=REPORTED" />
        <Stat label="Published" value={c("PUBLISHED")} icon={CheckCircle2} tone="green" href="/admin/reviews?status=PUBLISHED" />
      </div>
      {avg._count > 0 && (
        <Panel title="Rating distribution (published website reviews)" className="mt-6">
          <ul className="space-y-1.5">{[5, 4, 3, 2, 1].map((n) => { const k = dist.find((d) => d.rating === n)?._count || 0; return <li key={n} className="flex items-center gap-3 text-sm"><span className="w-10">{n} ★</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-black/5 dark:bg-white/10"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${(k / avg._count) * 100}%` }} /></span><span className="w-8 text-right tabular-nums">{k}</span></li>; })}</ul>
        </Panel>
      )}
      <Panel pad={false} className="mt-6">
        <Filters q={q} selects={[{ name: "status", label: "Status", value: sp.status || "PENDING", options: [...STATUSES, { value: "all", label: "All statuses" }] }, { name: "rating", label: "Rating", value: sp.rating, options: ["5", "4", "3", "2", "1"].map((v) => ({ value: v, label: `${v} stars` })) }]} />
        {rows.length ? (
          <ul className="divide-y divide-black/5 dark:divide-white/5">
            {rows.map((r) => {
              const hints = spamHints(`${r.title || ""} ${r.body}`);
              return (
                <li key={r.id} className="grid gap-5 p-5 lg:grid-cols-[1.3fr_1fr]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2"><Stars value={r.rating} /><Pill status={r.status} />{r.featured && <Pill tone="violet">Featured</Pill>}{hints.length > 0 && <Pill tone="red">Check: {hints.join(", ")}</Pill>}</div>
                    <p className="mt-2 text-sm"><span className="font-semibold">{r.customer.contactName}</span>{r.customer.companyName ? `, ${r.customer.companyName}` : ""} · {r.project.name} · {fmtDate(r.createdAt)}</p>
                    {r.title && <p className="mt-2 font-semibold">{r.title}</p>}
                    <p className="mt-1 text-sm whitespace-pre-line text-slate-600 dark:text-slate-300">{r.body}</p>
                    {r.moderation.length > 0 && (
                      <details className="mt-3 text-xs text-slate-500"><summary className="cursor-pointer">Moderation history ({r.moderation.length})</summary>
                        <ul className="mt-2 space-y-1">{r.moderation.map((m) => <li key={m.id}>{fmtDateTime(m.createdAt)}: {who(m.actorId)} · {m.from.toLowerCase()} → {m.to.toLowerCase()}{m.reason ? ` (${m.reason})` : ""}</li>)}</ul>
                      </details>
                    )}
                  </div>
                  <ActionForm action={moderateReviewAction} submit="Save" submitClass="btn btn-sm btn-primary" className="space-y-2">
                    <input type="hidden" name="id" value={r.id} />
                    <Field label="Status" name="status" defaultValue={r.status} options={STATUSES} />
                    <Field label="Reason (required to reject or remove)" name="reason" maxLength={500} />
                    <Field label="Public reply" name="reply" rows={2} defaultValue={r.reply} maxLength={2000} />
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="featured" defaultChecked={r.featured} className="size-4 accent-brand-blue" />Feature on the homepage (published reviews only)</label>
                  </ActionForm>
                </li>
              );
            })}
          </ul>
        ) : <Empty title="No reviews in this view" />}
        <Pagination page={page} pages={pages(total, take)} query={kept} />
      </Panel>
      <Panel title="Google reviews" className="mt-6">
        {google.status === "ok" ? (
          <>
            <p className="text-sm">{google.name}: <span className="font-semibold">{google.rating ?? "—"} ★</span> from {google.count ?? 0} Google reviews. Google shows up to five reviews through its API. {google.mapsUrl && <a className="font-semibold text-brand-blue" href={google.mapsUrl} target="_blank" rel="noopener noreferrer">Open on Google</a>}</p>
            <ul className="mt-4 space-y-3">{google.reviews.map((g) => <li key={g.id} className="rounded-2xl border border-black/5 p-4 text-sm dark:border-white/10"><div className="flex items-center gap-2"><Stars value={g.rating} /><span className="font-semibold">{g.author}</span><span className="text-xs text-slate-500">{g.relative}</span></div><p className="mt-1 text-slate-600 dark:text-slate-300">{g.text}</p></li>)}</ul>
            <p className="mt-3 text-xs text-slate-500">Reply to Google reviews in Google Business Profile. Google reviews cannot be moderated here.</p>
          </>
        ) : google.status === "error" ? <p className="text-sm text-red-600">Google reviews could not be loaded right now. Check the API key and Place ID in Integrations.</p>
          : <p className="text-sm text-slate-500">Not configured. {googleReviewsConfigured() ? "Turned off in Integrations." : <>Set <code>GOOGLE_PLACES_API_KEY</code> and <code>GOOGLE_PLACE_ID</code> (see <Link className="text-brand-blue" href="/admin/integrations">Integrations</Link>).</>}</p>}
      </Panel>
    </>
  );
}
