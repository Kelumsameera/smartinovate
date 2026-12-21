import "server-only";
import { db } from "./db";

/** Append-only audit entry. `meta` must never contain secrets or passwords. */
export async function audit(actorId, action, entity, entityId, meta, tx = db) {
  try {
    await tx.auditLog.create({ data: { actorId: actorId || null, action, entity, entityId: entityId || null, meta: meta ?? undefined } });
  } catch (e) {
    console.error("[audit] failed", action, e.code || e.message);
  }
}
