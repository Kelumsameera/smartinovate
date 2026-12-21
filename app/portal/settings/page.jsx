import { SettingsPage } from "@/app/components/app/AccountPages";
import { portalContext } from "@/app/lib/server/portal";
export const metadata = { title: "Settings" };
export default async function Page() { const { user } = await portalContext("/portal/settings"); return <SettingsPage user={user} area="portal" />; }
