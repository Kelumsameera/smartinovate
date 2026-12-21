import { Field } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import MarkdownEditor from "@/app/components/app/MarkdownEditor";
import { saveBlogAction } from "@/app/lib/server/actions/admin";

export default function BlogForm({ post, media }) {
  const p = post || {};
  return (
    <ActionForm action={saveBlogAction} submit="Save post">
      {post && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" name="title" defaultValue={p.title} required maxLength={160} />
        <Field label="Slug" name="slug" defaultValue={p.slug} required pattern="[a-z0-9]+(-[a-z0-9]+)*" />
      </div>
      <Field label="Excerpt (also the meta description)" name="excerpt" rows={2} defaultValue={p.excerpt} maxLength={300} />
      <Field label="Cover image" name="coverKey" defaultValue={p.coverKey || ""} options={[{ value: "", label: "None" }, ...media.map((m) => ({ value: m.key, label: m.alt || m.filename }))]} hint="Upload images in the Media library first." />
      <MarkdownEditor defaultValue={p.body || ""} />
      <Field label="Status" name="status" defaultValue={p.status || "DRAFT"} options={[{ value: "DRAFT", label: "Draft (not public)" }, { value: "PUBLISHED", label: "Published" }]} />
    </ActionForm>
  );
}
