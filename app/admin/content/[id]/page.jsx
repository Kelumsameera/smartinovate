import { notFound } from "next/navigation";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { PageHeader, Panel, Pill, fmtDateTime } from "@/app/components/app/ui";
import { ConfirmButton } from "@/app/components/app/ActionForm";
import PageForm from "../PageForm";
import { restoreRevisionAction } from "@/app/lib/server/actions/admin";

export const metadata = { title: "Edit page" };
const KNOWN = { privacy: "/privacy", terms: "/terms" };

export default async function EditPage({ params }) {
  await requirePage("content.write", "/admin/content");
  const { id } = await params;
  const page = await db.contentPage.findUnique({ where: { id }, include: { revisions: { orderBy: { createdAt: "desc" }, take: 20 } } });
  if (!page) notFound();
  const authors = await db.user.findMany({ where: { id: { in: [...new Set(page.revisions.map((r) => r.authorId))] } }, select: { id: true, name: true } });
  const url = KNOWN[page.slug] || `/pages/${page.slug}`;
  return (
    <>
      <PageHeader title={page.title} crumbs={[{ label: "Admin", href: "/admin" }, { label: "Pages", href: "/admin/content" }, { label: page.title }]}
        actions={<><Pill status={page.status} /><a href={page.status === "PUBLISHED" ? url : `/pages/${page.slug}?preview=1`} target="_blank" rel="noopener" className="btn btn-sm btn-secondary">{page.status === "PUBLISHED" ? "View live" : "Preview draft"}</a></>} />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel><PageForm page={page} /></Panel>
        <Panel title="Revision history">
          <ul className="space-y-2 text-sm">
            {page.revisions.map((r, i) => (
              <li key={r.id} className="flex items-center justify-between gap-2">
                <span>{fmtDateTime(r.createdAt)} · {authors.find((a) => a.id === r.authorId)?.name || "Staff"}{i === 0 ? " (current)" : ""}</span>
                {i > 0 && <form action={restoreRevisionAction}><input type="hidden" name="id" value={r.id} /><ConfirmButton message="Restore this revision as a draft?" className="text-xs font-semibold text-brand-blue">Restore</ConfirmButton></form>}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
