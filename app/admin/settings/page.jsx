import Link from "next/link";
import { SettingsPage } from "@/app/components/app/AccountPages";
import { requirePage } from "@/app/lib/server/session";
import { can } from "@/app/lib/platform/rbac";
import { Panel } from "@/app/components/app/ui";

export const metadata = { title: "Settings" };

export default async function Page() {
  const user = await requirePage("admin.access", "/admin/settings");
  return (
    <>
      <SettingsPage user={user} area="admin" />
      {can(user, "settings.manage") && (
        <Panel title="System settings" className="mt-6">
          <ul className="space-y-2 text-sm">
            <li><Link className="font-semibold text-brand-blue" href="/admin/integrations">Integrations</Link>: email, Google sign-in, Google reviews, WhatsApp, analytics and payment status.</li>
            <li><Link className="font-semibold text-brand-blue" href="/admin/roles">Roles and permissions</Link>: who can do what.</li>
            <li><Link className="font-semibold text-brand-blue" href="/admin/website">Site settings</Link>: contact details, social links, banner and homepage hero.</li>
            <li>Production domain: <code>{process.env.NEXT_PUBLIC_SITE_URL || "https://smartinovate.com (default)"}</code>. Set <code>NEXT_PUBLIC_SITE_URL</code> once the owner confirms the domain.</li>
          </ul>
        </Panel>
      )}
    </>
  );
}
