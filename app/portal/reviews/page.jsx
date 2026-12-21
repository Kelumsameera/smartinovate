import { db } from "@/app/lib/server/db";
import { portalContext } from "@/app/lib/server/portal";
import { PageHeader, Panel, Pill, Field, Empty, fmtDate } from "@/app/components/app/ui";
import ActionForm, { ConfirmButton } from "@/app/components/app/ActionForm";
import StarInput, { Stars } from "@/app/components/app/StarInput";
import { saveReviewAction, deleteReviewAction } from "@/app/lib/server/actions/portal";

export const metadata = { title: "Reviews" };

export default async function Reviews() {
  const { customer } = await portalContext("/portal/reviews");
  const [projects, reviews] = await Promise.all([
    db.project.findMany({ where: { customerId: customer.id, status: "COMPLETED", deletedAt: null }, select: { id: true, name: true } }),
    db.review.findMany({ where: { customerId: customer.id }, include: { project: { select: { name: true } } }, orderBy: { createdAt: "desc" } }),
  ]);
  const reviewed = new Set(reviews.map((r) => r.projectId));
  const open = projects.filter((p) => !reviewed.has(p.id));
  return (
    <>
      <PageHeader title="Reviews" description="Share your honest experience of a completed project. Every review is checked before it is published, whatever its rating." crumbs={[{ label: "Portal", href: "/portal" }, { label: "Reviews" }]} />
      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Panel title="Write a review">
          {open.length ? (
            <ActionForm action={saveReviewAction} submit="Submit review" reset event="review_submit">
              <Field label="Completed project" name="projectId" required options={open.map((p) => ({ value: p.id, label: p.name }))} />
              <StarInput />
              <Field label="Title" name="title" maxLength={120} />
              <Field label="Your review" name="body" required rows={5} maxLength={3000} hint="At least 20 characters." />
            </ActionForm>
          ) : <Empty title="Nothing to review right now" text="You can review a project once it is completed. Projects you have already reviewed can be edited on the right." />}
        </Panel>
        <Panel title="Your reviews">
          {reviews.length ? (
            <ul className="space-y-5">
              {reviews.map((r) => (
                <li key={r.id} className="rounded-2xl border border-black/5 p-4 dark:border-white/10">
                  <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{r.project.name}</p><Pill status={r.status} /></div>
                  <div className="mt-1 flex items-center gap-2"><Stars value={r.rating} /><span className="text-xs text-slate-500">{fmtDate(r.updatedAt)}</span></div>
                  {r.title && <p className="mt-2 font-medium">{r.title}</p>}
                  <p className="mt-1 text-sm whitespace-pre-line text-slate-600 dark:text-slate-300">{r.body}</p>
                  {r.reply && <p className="mt-3 rounded-xl bg-black/[0.03] p-3 text-sm"><span className="font-semibold">SmartInnovate replied:</span> {r.reply}</p>}
                  {r.status !== "REMOVED" && (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-sm font-semibold text-brand-blue">Edit review</summary>
                      <div className="mt-3">
                        <ActionForm action={saveReviewAction} submit="Save changes">
                          <input type="hidden" name="projectId" value={r.projectId} />
                          <StarInput defaultValue={r.rating} />
                          <Field label="Title" name="title" defaultValue={r.title} maxLength={120} />
                          <Field label="Your review" name="body" defaultValue={r.body} required rows={4} maxLength={3000} />
                        </ActionForm>
                      </div>
                    </details>
                  )}
                  <form action={deleteReviewAction} className="mt-2"><input type="hidden" name="id" value={r.id} /><ConfirmButton message="Delete this review permanently?" className="text-sm font-semibold text-red-600 hover:underline">Delete review</ConfirmButton></form>
                </li>
              ))}
            </ul>
          ) : <Empty title="No reviews yet" />}
        </Panel>
      </div>
    </>
  );
}
