import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { PageHeader, Panel, Field, Empty, fmtDate } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import { uploadMediaAction } from "@/app/lib/server/actions/admin";

export const metadata = { title: "Media library" };

export default async function Media() {
  await requirePage("content.write", "/admin/media");
  const rows = await db.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 120 });
  return (
    <>
      <PageHeader title="Media library" description="Public website images. Uploads are checked by content, stripped of metadata and converted to WebP. Customer documents are stored separately and are never public." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Media" }]} />
      <div className="grid gap-6 xl:grid-cols-[22rem_1fr]">
        <Panel title="Upload images">
          <ActionForm action={uploadMediaAction} submit="Upload" reset multipart>
            <Field label="Images" name="files" type="file" multiple accept="image/png,image/jpeg,image/webp" required hint="PNG, JPEG or WebP, up to 10 MB each" />
            <Field label="Alternative text" name="alt" maxLength={200} hint="Describe the image for screen-reader users" />
          </ActionForm>
        </Panel>
        <Panel title={`${rows.length} images`}>
          {rows.length ? (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {rows.map((m) => (
                <li key={m.id} className="overflow-hidden rounded-2xl border border-black/5 dark:border-white/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/media/${m.key}`} alt={m.alt || ""} loading="lazy" className="aspect-[4/3] w-full bg-black/5 object-cover" width={m.width || undefined} height={m.height || undefined} />
                  <div className="p-2.5 text-xs">
                    <p className="truncate font-medium" title={m.filename}>{m.alt || m.filename}</p>
                    <p className="text-slate-500">{m.width}×{m.height} · {Math.round(m.size / 1024)} KB · {fmtDate(m.createdAt)}</p>
                    <input readOnly value={`/media/${m.key}`} aria-label="Image URL" className="mt-1 w-full rounded bg-black/5 px-1.5 py-1 font-mono text-[0.7rem] dark:bg-white/10" />
                  </div>
                </li>
              ))}
            </ul>
          ) : <Empty title="No images yet" />}
        </Panel>
      </div>
    </>
  );
}
