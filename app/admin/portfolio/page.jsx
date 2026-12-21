import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { publishedProjects } from "@/app/lib/projects";
import { PageHeader, Panel, Pill, Field, Empty } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import { savePortfolioAction } from "@/app/lib/server/actions/admin";

export const metadata = { title: "Portfolio" };

function PortfolioForm({ p = {}, media }) {
  return (
    <ActionForm action={savePortfolioAction} submit="Save" reset={!p.id} className="space-y-3">
      {p.id && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title" name="title" defaultValue={p.title} required />
        <Field label="Slug" name="slug" defaultValue={p.slug} required pattern="[a-z0-9]+(-[a-z0-9]+)*" />
      </div>
      <Field label="Summary" name="summary" rows={2} defaultValue={p.summary} required maxLength={400} />
      <Field label="Details (Markdown)" name="body" rows={5} defaultValue={p.body} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Image" name="imageKey" defaultValue={p.imageKey || ""} options={[{ value: "", label: "None" }, ...media.map((m) => ({ value: m.key, label: m.alt || m.filename }))]} />
        <Field label="Status" name="status" defaultValue={p.status || "DRAFT"} options={["DRAFT", "PUBLISHED"]} />
        <Field label="Order" name="sort" type="number" min={0} defaultValue={p.sort ?? 0} />
      </div>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="authorized" className="mt-0.5 size-4 accent-brand-blue" />SmartInnovate owns this project or has the client’s permission to show it. Images are real screenshots or photos, and no confidential customer, employee or network details are visible.</label>
    </ActionForm>
  );
}

export default async function Portfolio() {
  await requirePage("content.write", "/admin/portfolio");
  const [rows, media] = await Promise.all([db.portfolioProject.findMany({ orderBy: [{ sort: "asc" }, { updatedAt: "desc" }] }), db.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 100 })]);
  return (
    <>
      <PageHeader title="Portfolio" description="Additional portfolio entries. Published entries appear on /projects after the case studies." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Portfolio" }]} />
      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <div className="space-y-6">
          <Panel title="Add an entry"><PortfolioForm media={media} /></Panel>
          <Panel title={`Case studies in code (${publishedProjects.length})`}>
            <p className="mb-3 text-sm text-slate-500">These detailed case studies, with their real screenshots, are maintained in <code>app/lib/projects.js</code>.</p>
            <ul className="space-y-1 text-sm">{publishedProjects.map((p) => <li key={p.slug}><a className="text-brand-blue" href={`/projects/${p.slug}`} target="_blank" rel="noopener">{p.title}</a></li>)}</ul>
          </Panel>
        </div>
        <Panel title="Database entries">
          {rows.length ? <ul className="space-y-4">{rows.map((p) => <li key={p.id}><details><summary className="flex cursor-pointer items-center gap-2 font-semibold">{p.title} <Pill status={p.status} /></summary><div className="mt-3"><PortfolioForm p={p} media={media} /></div></details></li>)}</ul> : <Empty title="No entries yet" />}
        </Panel>
      </div>
    </>
  );
}
