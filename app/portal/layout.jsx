import AppShell from "@/app/components/app/AppShell";
import AccountMenu from "@/app/components/AccountMenu";
import NotificationBell from "@/app/components/app/NotificationBell";
import { redirect, notFound } from "next/navigation";
import { requirePage } from "@/app/lib/server/session";
import { can } from "@/app/lib/platform/rbac";
import { db } from "@/app/lib/server/db";

export const metadata = { title: { default: "Customer portal", template: "%s | SmartInnovate portal" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const sections = [
  { title: "Overview", items: [{ href: "/portal", label: "Dashboard", icon: "LayoutDashboard" }, { href: "/portal/notifications", label: "Notifications", icon: "Bell" }] },
  { title: "Projects", items: [{ href: "/portal/projects", label: "My projects", icon: "FolderKanban" }, { href: "/portal/requests", label: "Project requests", icon: "FilePlus2" }] },
  { title: "Billing", items: [{ href: "/portal/quotations", label: "Quotations", icon: "FileText" }, { href: "/portal/invoices", label: "Invoices", icon: "Receipt" }] },
  { title: "Help", items: [{ href: "/portal/tickets", label: "Support", icon: "LifeBuoy" }, { href: "/portal/reviews", label: "Reviews", icon: "Star" }] },
  { title: "Account", items: [{ href: "/portal/profile", label: "Profile", icon: "User" }, { href: "/portal/settings", label: "Settings", icon: "Settings" }] },
];

export default async function PortalLayout({ children }) {
  const user = await requirePage(null, "/portal");
  if (!can(user, "portal.access")) {
    // Staff have no customer portal; send them to their own workspace.
    if (can(user, "admin.access")) redirect("/admin");
    notFound();
  }
  const unread = await db.notification.count({ where: { userId: user.id, readAt: null } });
  return (
    <AppShell area="portal" sections={sections} topbar={<p className="truncate text-sm font-medium text-slate-500">Customer portal</p>} user={<><NotificationBell href="/portal/notifications" count={unread} /><AccountMenu /></>}>
      {children}
    </AppShell>
  );
}
