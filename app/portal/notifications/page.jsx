import NotificationsPage from "@/app/components/app/NotificationsPage";
import { portalContext } from "@/app/lib/server/portal";

export const metadata = { title: "Notifications" };

export default async function Page({ searchParams }) {
  const { user } = await portalContext("/portal/notifications");
  const page = Math.max(1, Number((await searchParams).page) || 1);
  return <NotificationsPage user={user} area="portal" page={page} />;
}
