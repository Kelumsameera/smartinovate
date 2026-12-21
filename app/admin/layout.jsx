import AppShell from "@/app/components/app/AppShell";
import AccountMenu from "@/app/components/AccountMenu";
import NotificationBell from "@/app/components/app/NotificationBell";
import { requirePage } from "@/app/lib/server/session";
import { db } from "@/app/lib/server/db";
import { canAny } from "@/app/lib/platform/rbac";

export const metadata = { title: { default: "Admin", template: "%s | SmartInnovate admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// Each module lists the permissions that unlock it. The server filters this list per user,
// and every page checks its own permission again.
const MODULES = [
  { title: "Overview", items: [
    { href: "/admin", label: "Dashboard", icon: "LayoutDashboard", perms: ["admin.access"] },
    { href: "/admin/activity", label: "Activities", icon: "Activity", perms: ["dashboard.view", "audit.read"] },
  ] },
  { title: "Business", items: [
    { href: "/admin/leads", label: "Leads and inquiries", icon: "Inbox", perms: ["leads.read"] },
    { href: "/admin/customers", label: "Customers", icon: "Building2", perms: ["customers.read"] },
    { href: "/admin/quotations", label: "Quotations", icon: "FileText", perms: ["finance.read"] },
    { href: "/admin/invoices", label: "Invoices", icon: "Receipt", perms: ["finance.read"] },
    { href: "/admin/payments", label: "Payments", icon: "Wallet", perms: ["finance.read"] },
  ] },
  { title: "Project operations", items: [
    { href: "/admin/projects", label: "Projects", icon: "FolderKanban", perms: ["projects.read.all", "projects.read.assigned"] },
    { href: "/admin/tasks", label: "Tasks", icon: "ListChecks", perms: ["projects.read.all", "projects.read.assigned", "tasks.update.assigned"] },
    { href: "/admin/milestones", label: "Milestones", icon: "Flag", perms: ["projects.read.all", "projects.read.assigned"] },
    { href: "/admin/employees", label: "Employees", icon: "Users", perms: ["team.read"] },
    { href: "/admin/teams", label: "Teams", icon: "Network", perms: ["team.read"] },
  ] },
  { title: "Website", items: [
    { href: "/admin/website", label: "Homepage and site", icon: "Home", perms: ["content.write"] },
    { href: "/admin/content", label: "Pages", icon: "Files", perms: ["content.write"] },
    { href: "/admin/blog", label: "Blog", icon: "Newspaper", perms: ["content.write"] },
    { href: "/admin/portfolio", label: "Services and portfolio", icon: "LayoutGrid", perms: ["content.write"] },
    { href: "/admin/reviews", label: "Reviews", icon: "Star", perms: ["reviews.moderate"] },
    { href: "/admin/media", label: "Media library", icon: "Image", perms: ["content.write"] },
    { href: "/admin/seo", label: "SEO", icon: "Search", perms: ["content.write"] },
  ] },
  { title: "Support", items: [
    { href: "/admin/tickets", label: "Tickets", icon: "LifeBuoy", perms: ["tickets.read.all", "tickets.read.assigned"] },
    { href: "/admin/notifications", label: "Notifications", icon: "Bell", perms: ["admin.access"] },
  ] },
  { title: "Administration", items: [
    { href: "/admin/users", label: "Users", icon: "UserCog", perms: ["users.manage"] },
    { href: "/admin/roles", label: "Roles and permissions", icon: "ShieldCheck", perms: ["roles.manage"] },
    { href: "/admin/integrations", label: "Integrations", icon: "Plug", perms: ["settings.manage"] },
    { href: "/admin/ai", label: "AI assistant", icon: "Sparkles", perms: ["settings.manage"] },
    { href: "/admin/settings", label: "System settings", icon: "Settings", perms: ["settings.manage"] },
    { href: "/admin/audit", label: "Audit logs", icon: "ScrollText", perms: ["audit.read"] },
  ] },
];

export default async function AdminLayout({ children }) {
  const user = await requirePage("admin.access", "/admin");
  const sections = MODULES.map((s) => ({ title: s.title, items: s.items.filter((i) => canAny(user, i.perms)).map(({ perms: _p, ...i }) => i) })).filter((s) => s.items.length);
  const unread = await db.notification.count({ where: { userId: user.id, readAt: null } });
  const search = (
    <form action="/admin/search" method="get" role="search" className="max-w-md">
      <label htmlFor="global-q" className="sr-only">Search the admin panel</label>
      <input id="global-q" name="q" placeholder="Search customers, projects, invoices…" className="h-10 w-full rounded-full border border-black/10 bg-white/70 px-4 text-sm outline-none focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/15 dark:border-white/10 dark:bg-white/5" />
    </form>
  );
  return (
    <AppShell area="admin" sections={sections} topbar={search} user={<><NotificationBell href="/admin/notifications" count={unread} /><AccountMenu /></>}>
      {children}
    </AppShell>
  );
}
