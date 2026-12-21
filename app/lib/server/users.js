import "server-only";
import { db } from "./db";

/** Roles and permissions straight from the database (admins can change role permissions). */
export async function loadAuthUser(id) {
  const u = await db.user.findUnique({
    where: { id },
    include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
  });
  if (!u) return null;
  const roles = u.roles.map((r) => r.role.key);
  const permissions = [...new Set(u.roles.flatMap((r) => r.role.permissions.map((p) => p.permission.key)))];
  return { id: u.id, name: u.name, email: u.email, image: u.image, status: u.status, deletedAt: u.deletedAt, sessionVersion: u.sessionVersion, roles, permissions };
}

export async function assignRole(userId, key, tx = db) {
  const role = await tx.role.findUnique({ where: { key } });
  if (!role) throw new Error(`Role ${key} is not seeded. Run npm run db:seed.`);
  await tx.userRole.upsert({ where: { userId_roleId: { userId, roleId: role.id } }, create: { userId, roleId: role.id }, update: {} });
}

/** Every self-registered account is a CUSTOMER with a linked customer record. */
export async function ensureCustomerProfile(userId) {
  const user = await db.user.findUnique({ where: { id: userId } });
  await db.$transaction(async (tx) => {
    await assignRole(userId, "CUSTOMER", tx);
    const existing = await tx.customer.findUnique({ where: { userId } });
    if (!existing) {
      // Link a customer record created earlier by staff for the same email, if unclaimed.
      const unclaimed = await tx.customer.findFirst({ where: { email: user.email, userId: null, deletedAt: null } });
      if (unclaimed) await tx.customer.update({ where: { id: unclaimed.id }, data: { userId } });
      else await tx.customer.create({ data: { userId, contactName: user.name || user.email.split("@")[0], email: user.email } });
    }
  });
}
