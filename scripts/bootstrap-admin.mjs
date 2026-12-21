// First Super Admin bootstrap. The person must first create an account (Google or email) and verify it.
// Usage: npm run admin:bootstrap -- owner@yourdomain.com
// Refuses if a SUPER_ADMIN already exists (use the admin panel to add more).
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const email = (process.argv[2] || "").toLowerCase().trim();
if (!email) { console.error("Usage: npm run admin:bootstrap -- <email>"); process.exit(1); }

const role = await db.role.findUnique({ where: { key: "SUPER_ADMIN" } });
if (!role) { console.error("Roles are not seeded. Run: npm run db:seed"); process.exit(1); }
const existing = await db.userRole.count({ where: { roleId: role.id } });
if (existing > 0) { console.error("A Super Admin already exists. Add further admins from Admin > Users."); process.exit(1); }
const user = await db.user.findUnique({ where: { email } });
if (!user) { console.error("No account with that email. Sign up on the website first, then run this again."); process.exit(1); }
if (!user.emailVerified) { console.error("Verify the email address first."); process.exit(1); }

await db.$transaction([
  db.userRole.create({ data: { userId: user.id, roleId: role.id } }),
  db.employee.upsert({ where: { userId: user.id }, create: { userId: user.id, jobTitle: "Owner", department: "Administration" }, update: {} }),
  db.user.update({ where: { id: user.id }, data: { sessionVersion: { increment: 1 } } }),
  db.auditLog.create({ data: { actorId: null, action: "admin.bootstrap", entity: "User", entityId: user.id, meta: { via: "cli" } } }),
]);
console.log(`${email} is now SUPER_ADMIN. Sign in again to load the new role.`);
await db.$disconnect();
