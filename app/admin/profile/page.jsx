import { ProfilePage } from "@/app/components/app/AccountPages";
import { requirePage } from "@/app/lib/server/session";
export const metadata = { title: "Profile" };
export default async function Page() { const user = await requirePage("admin.access", "/admin/profile"); return <ProfilePage user={user} area="admin" />; }
