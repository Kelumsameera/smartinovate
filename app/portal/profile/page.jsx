import { ProfilePage } from "@/app/components/app/AccountPages";
import { portalContext } from "@/app/lib/server/portal";
export const metadata = { title: "Profile" };
export default async function Page() { const { user } = await portalContext("/portal/profile"); return <ProfilePage user={user} area="portal" />; }
