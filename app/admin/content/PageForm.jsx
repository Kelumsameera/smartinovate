import { Field } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import MarkdownEditor from "@/app/components/app/MarkdownEditor";
import { savePageAction } from "@/app/lib/server/actions/admin";

export default function PageForm({ page }) {
  const p = page || {};
  return (
    <ActionForm action={savePageAction} submit="Save">
      {page && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" name="title" defaultValue={p.title} required maxLength={160} />
        <Field label="Slug" name="slug" defaultValue={p.slug} required pattern="[a-z0-9]+(-[a-z0-9]+)*" hint="Lowercase letters, numbers and hyphens, e.g. terms" />
      </div>
      <MarkdownEditor defaultValue={p.body || ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="SEO title" name="seoTitle" defaultValue={p.seoTitle} maxLength={70} hint="Up to 70 characters" />
        <Field label="SEO description" name="seoDescription" defaultValue={p.seoDescription} maxLength={170} hint="Up to 170 characters" />
      </div>
      <Field label="Status" name="status" defaultValue={p.status || "DRAFT"} options={[{ value: "DRAFT", label: "Draft (not public)" }, { value: "PUBLISHED", label: "Published" }]} />
    </ActionForm>
  );
}
