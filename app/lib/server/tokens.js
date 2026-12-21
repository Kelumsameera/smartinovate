import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { db } from "./db";

const hash = (t) => createHash("sha256").update(t).digest("hex");

/** Issues a single-use token; only its hash is stored. */
export async function issueToken(userId, purpose, ttlMinutes) {
  const token = randomBytes(32).toString("base64url");
  await db.authToken.deleteMany({ where: { userId, purpose, usedAt: null } });
  await db.authToken.create({ data: { userId, purpose, tokenHash: hash(token), expires: new Date(Date.now() + ttlMinutes * 60000) } });
  return token;
}

/** Consumes a token atomically; returns the userId or null. */
export async function consumeToken(token, purpose) {
  if (!token || typeof token !== "string" || token.length > 100) return null;
  const row = await db.authToken.findUnique({ where: { tokenHash: hash(token) } });
  if (!row || row.purpose !== purpose || row.usedAt || row.expires < new Date()) return null;
  const { count } = await db.authToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  return count === 1 ? row.userId : null;
}
