import "server-only";

/** Sequential, unique document numbers per prefix and year, e.g. QUO-2026-0007. Call inside a transaction. */
export async function nextNumber(tx, prefix) {
  const key = `${prefix}-${new Date().getFullYear()}`;
  const c = await tx.counter.upsert({ where: { key }, create: { key, value: 1 }, update: { value: { increment: 1 } } });
  return `${key}-${String(c.value).padStart(4, "0")}`;
}
