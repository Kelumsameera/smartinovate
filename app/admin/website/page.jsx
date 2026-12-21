import { requirePage } from "@/app/lib/server/session";
import { siteSetting } from "@/app/lib/server/content";
import { PageHeader, Panel, Field } from "@/app/components/app/ui";
import ActionForm from "@/app/components/app/ActionForm";
import { saveSettingAction } from "@/app/lib/server/actions/admin";
import { site } from "@/app/lib/site";

export const metadata = { title: "Website" };

export default async function Website() {
  await requirePage("content.write", "/admin/website");
  const hero = (await siteSetting("home.hero", null)) || {};
  return (
    <>
      <PageHeader title="Website" description="Editable homepage text. Leave a field empty to use the built-in default." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Website" }]} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Homepage hero">
          <ActionForm action={saveSettingAction} submit="Save hero">
            <input type="hidden" name="key" value="home.hero" />
            <Field label="Eyebrow" name="v_eyebrow" defaultValue={hero.eyebrow} maxLength={80} hint="Default: Intelligent Innovation Solutions" />
            <Field label="Headline" name="v_title" defaultValue={hero.title} maxLength={120} hint="Default: Building Intelligent Digital Solutions for Modern Businesses" />
            <Field label="Introduction" name="v_subtitle" rows={3} defaultValue={hero.subtitle} maxLength={300} />
          </ActionForm>
        </Panel>
        <Panel title="Contact details and social links">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Email</dt><dd>{site.email}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Phone</dt><dd>{site.phone.display}</dd></div>
          </dl>
          <p className="mt-4 text-xs text-slate-500">Contact details, social links and structured data are set in <code>app/lib/site.js</code> so they stay consistent across SEO metadata, the footer and the WhatsApp button. Changing them needs a code change and a deploy.</p>
        </Panel>
      </div>
    </>
  );
}
