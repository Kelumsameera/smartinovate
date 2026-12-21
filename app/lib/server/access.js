import "server-only";
import { db } from "./db";
import { can } from "../platform/rbac";

/**
 * Decides whether `user` may download a private document. Customers need ownership of the
 * related project, ticket or request AND a customer-visible, non-internal document.
 * Staff need the matching read permission or membership/assignment.
 */
export async function canReadDocument(user, doc) {
  if (!user) return false;
  const [customer, employee] = await Promise.all([
    db.customer.findUnique({ where: { userId: user.id }, select: { id: true } }),
    db.employee.findUnique({ where: { userId: user.id }, select: { id: true } }),
  ]);

  if (can(user, "admin.access")) {
    if (doc.projectId) {
      if (can(user, "projects.read.all")) return true;
      if (employee && (await db.projectMember.findUnique({ where: { projectId_employeeId: { projectId: doc.projectId, employeeId: employee.id } } }))) return true;
    }
    if (doc.ticketId) {
      if (can(user, "tickets.read.all")) return true;
      if (employee && (await db.supportTicket.count({ where: { id: doc.ticketId, assigneeId: employee.id } }))) return true;
    }
    if (doc.requestId && can(user, "leads.read")) return true;
  }

  if (customer && can(user, "portal.access") && doc.customerVisible && doc.kind !== "INTERNAL") {
    if (doc.projectId && (await db.project.count({ where: { id: doc.projectId, customerId: customer.id, deletedAt: null } }))) return true;
    if (doc.ticketId && (await db.supportTicket.count({ where: { id: doc.ticketId, customerId: customer.id } }))) return true;
    if (doc.requestId && (await db.projectRequest.count({ where: { id: doc.requestId, customerId: customer.id } }))) return true;
  }
  return false;
}

/** Finance documents: the owning customer, or staff with finance.read. */
export async function canReadFinance(user, customerId) {
  if (!user) return false;
  if (can(user, "finance.read")) return true;
  if (!can(user, "portal.access")) return false;
  const c = await db.customer.findUnique({ where: { userId: user.id }, select: { id: true } });
  return c?.id === customerId;
}
