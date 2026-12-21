// Role → permission map. Pure data so it can be unit-tested and seeded into the database.
// The server checks permissions (never role names alone) before every protected read or write.
export const ROLES = ["SUPER_ADMIN", "ADMIN", "PROJECT_MANAGER", "DEVELOPER", "FINANCE_MANAGER", "SUPPORT_AGENT", "CONTENT_MANAGER", "CUSTOMER"];
export const STAFF_ROLES = ROLES.filter((r) => r !== "CUSTOMER");

export const PERMISSIONS = {
  "admin.access": "Open the admin panel",
  "dashboard.view": "View business dashboard and reports",
  "leads.read": "View leads and inquiries",
  "leads.write": "Create, assign, update and convert leads",
  "customers.read": "View customers",
  "customers.write": "Create and edit customers",
  "projects.read.all": "View every project",
  "projects.read.assigned": "View projects the user is a member of",
  "projects.write": "Create projects and edit any project",
  "projects.manage.assigned": "Manage milestones, tasks, members and updates on assigned projects",
  "tasks.update.assigned": "Update tasks assigned to the user",
  "finance.read": "View quotations, invoices and payments",
  "finance.write": "Create quotations and invoices, record payments",
  "tickets.read.all": "View every support ticket",
  "tickets.read.assigned": "View tickets assigned to the user",
  "tickets.reply": "Reply to and update support tickets",
  "content.write": "Manage website content, media and SEO",
  "reviews.moderate": "Moderate and reply to reviews",
  "team.read": "View employees and teams",
  "team.write": "Manage employees and teams",
  "users.manage": "Manage user accounts, suspension and sessions",
  "roles.manage": "Assign roles and permissions",
  "settings.manage": "System settings and integrations",
  "audit.read": "Read the audit log",
  "portal.access": "Use the customer portal",
};

const ALL = Object.keys(PERMISSIONS);
const staffBase = ["admin.access"];

export const ROLE_PERMISSIONS = {
  SUPER_ADMIN: ALL.filter((p) => p !== "portal.access"),
  ADMIN: [...staffBase, "dashboard.view", "leads.read", "leads.write", "customers.read", "customers.write", "projects.read.all", "projects.write", "projects.manage.assigned", "finance.read", "tickets.read.all", "tickets.reply", "content.write", "reviews.moderate", "team.read", "team.write"],
  PROJECT_MANAGER: [...staffBase, "projects.read.assigned", "projects.manage.assigned", "tasks.update.assigned", "team.read", "customers.read"],
  DEVELOPER: [...staffBase, "projects.read.assigned", "tasks.update.assigned"],
  FINANCE_MANAGER: [...staffBase, "dashboard.view", "finance.read", "finance.write", "customers.read"],
  SUPPORT_AGENT: [...staffBase, "tickets.read.assigned", "tickets.reply", "customers.read"],
  CONTENT_MANAGER: [...staffBase, "content.write", "reviews.moderate"],
  CUSTOMER: ["portal.access"],
};

export function permissionsFor(roles = []) {
  const set = new Set();
  for (const r of roles) for (const p of ROLE_PERMISSIONS[r] || []) set.add(p);
  return [...set];
}

export function can(user, permission) {
  return Boolean(user?.permissions?.includes(permission));
}

export function canAny(user, list) {
  return list.some((p) => can(user, p));
}

/** Where a signed-in user should land, decided from server-side permissions. */
export function homeFor(user) {
  if (can(user, "admin.access")) return "/admin";
  if (can(user, "portal.access")) return "/portal";
  return "/";
}
