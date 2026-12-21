import NotificationsPage from "@/app/components/app/NotificationsPage";
import { requirePage } from "@/app/lib/server/session";

export const metadata = { title: "Notifications" };

export default async function Page({ searchParams }) {
  const user = await requirePage("admin.access", "/admin/notifications");
  const page = Math.max(1, Number((await searchParams).page) || 1);
  return <NotificationsPage user={user} area="admin" page={page} />;
}
