// Seeds roles and permissions (always) and, with --demo, fictional development data.
// Demo data uses example.test addresses and invented names; it is never for production.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { ROLES, PERMISSIONS, ROLE_PERMISSIONS } from "../app/lib/platform/rbac.js";

const db = new PrismaClient();
const demo = process.argv.includes("--demo");

async function syncRbac() {
  for (const [key, description] of Object.entries(PERMISSIONS)) {
    await db.permission.upsert({ where: { key }, create: { key, description }, update: { description } });
  }
  for (const key of ROLES) {
    const role = await db.role.upsert({ where: { key }, create: { key, name: key.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) }, update: {} });
    const existing = await db.rolePermission.count({ where: { roleId: role.id } });
    // Defaults are applied once; later changes made in the admin panel are kept.
    if (existing === 0) {
      const perms = await db.permission.findMany({ where: { key: { in: ROLE_PERMISSIONS[key] } } });
      await db.rolePermission.createMany({ data: perms.map((p) => ({ roleId: role.id, permissionId: p.id })), skipDuplicates: true });
    }
  }
  console.log(`RBAC: ${ROLES.length} roles, ${Object.keys(PERMISSIONS).length} permissions`);
}

async function user(email, name, roles, password) {
  const u = await db.user.upsert({
    where: { email },
    create: { email, name, emailVerified: new Date(), passwordHash: await bcrypt.hash(password, 12) },
    update: { passwordHash: await bcrypt.hash(password, 12), emailVerified: new Date(), status: "ACTIVE", sessionVersion: { increment: 1 } },
  });
  for (const key of roles) {
    const role = await db.role.findUnique({ where: { key } });
    await db.userRole.upsert({ where: { userId_roleId: { userId: u.id, roleId: role.id } }, create: { userId: u.id, roleId: role.id }, update: {} });
  }
  return u;
}

async function seedDemo() {
  const password = process.env.SEED_DEMO_PASSWORD;
  if (!password || password.length < 12) throw new Error("Set SEED_DEMO_PASSWORD (12+ chars) in .env.local to seed demo accounts.");
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed demo data in production.");

  const staff = [
    ["demo-admin@example.test", "Demo Super Admin", "SUPER_ADMIN", "Administration"],
    ["demo-pm@example.test", "Demo Project Manager", "PROJECT_MANAGER", "Delivery"],
    ["demo-dev@example.test", "Demo Developer", "DEVELOPER", "Engineering"],
    ["demo-finance@example.test", "Demo Finance Manager", "FINANCE_MANAGER", "Finance"],
    ["demo-support@example.test", "Demo Support Agent", "SUPPORT_AGENT", "Support"],
    ["demo-content@example.test", "Demo Content Manager", "CONTENT_MANAGER", "Marketing"],
  ];
  const emp = {};
  for (const [email, name, role, dept] of staff) {
    const u = await user(email, name, [role], password);
    emp[role] = await db.employee.upsert({ where: { userId: u.id }, create: { userId: u.id, jobTitle: name.replace("Demo ", ""), department: dept }, update: {} });
  }
  const cu = await user("demo-customer@example.test", "Demo Customer", ["CUSTOMER"], password);
  const other = await user("demo-customer2@example.test", "Second Demo Customer", ["CUSTOMER"], password);
  const customer = await db.customer.upsert({ where: { userId: cu.id }, create: { userId: cu.id, companyName: "Demo Manufacturing (Pvt) Ltd", contactName: "Demo Customer", email: cu.email }, update: {} });
  await db.customer.upsert({ where: { userId: other.id }, create: { userId: other.id, companyName: "Second Demo Company", contactName: "Second Demo Customer", email: other.email }, update: {} });

  const existing = await db.project.findUnique({ where: { code: "PRJ-DEMO-001" } });
  if (!existing) {
    const p = await db.project.create({
      data: {
        code: "PRJ-DEMO-001", name: "Demo Inventory Portal", description: "Fictional demo project used for local development and testing.",
        category: "Web Application", status: "DEVELOPMENT", progress: 45, customerId: customer.id, budget: "450000.00",
        startDate: new Date(Date.now() - 30 * 864e5), dueDate: new Date(Date.now() + 45 * 864e5),
        members: { create: [{ employeeId: emp.PROJECT_MANAGER.id, role: "PROJECT_MANAGER" }, { employeeId: emp.DEVELOPER.id, role: "DEVELOPER" }] },
        milestones: { create: [{ title: "Requirements signed off", status: "DONE", sort: 1 }, { title: "Design approved", status: "DONE", sort: 2 }, { title: "Beta release", status: "IN_PROGRESS", sort: 3 }, { title: "Go live", sort: 4 }] },
        tasks: { create: [{ title: "Stock movement API", status: "IN_PROGRESS", assigneeId: emp.DEVELOPER.id }, { title: "Barcode scanning screen", status: "TODO", assigneeId: emp.DEVELOPER.id }, { title: "Login and roles", status: "DONE", assigneeId: emp.DEVELOPER.id }] },
        updates: { create: [{ authorId: emp.PROJECT_MANAGER.userId, body: "Design approved. Development of stock movements has started.", customerVisible: true }, { authorId: emp.PROJECT_MANAGER.userId, body: "Internal: check hosting quota before beta.", customerVisible: false }] },
      },
    });
    console.log("Demo project", p.code);
  }
  console.log("Demo accounts seeded (password from SEED_DEMO_PASSWORD).");
}

await syncRbac();
if (demo) await seedDemo();
await db.$disconnect();
