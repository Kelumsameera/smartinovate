import "server-only";
import { redirect, notFound } from "next/navigation";
import { auth } from "@/auth";
import { can } from "../platform/rbac";
import { db } from "./db";

export async function currentUser() {
  const session = await auth();
  return session?.user?.id ? session.user : null;
}

/** For pages: sends anonymous users to login and hides pages from users without permission. */
export async function requirePage(permission, next = "/") {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (permission && ![].concat(permission).some((p) => can(user, p))) notFound();
  return user;
}

export class Forbidden extends Error { constructor(m = "You do not have permission to do that.") { super(m); this.code = "FORBIDDEN"; } }

/** For server actions and route handlers. */
export async function requireAction(permission) {
  const user = await currentUser();
  if (!user) throw new Forbidden("Please sign in again.");
  if (permission && ![].concat(permission).some((p) => can(user, p))) throw new Forbidden();
  return user;
}

export async function customerFor(user) {
  if (!user) return null;
  return db.customer.findUnique({ where: { userId: user.id } });
}

export async function employeeFor(user) {
  if (!user) return null;
  return db.employee.findUnique({ where: { userId: user.id } });
}

/** Project visibility for staff: all, or only those they are a member of. */
export async function staffProjectFilter(user) {
  if (can(user, "projects.read.all")) return {};
  const emp = await employeeFor(user);
  if (!emp || !can(user, "projects.read.assigned")) return { id: "__none__" };
  return { members: { some: { employeeId: emp.id } } };
}
