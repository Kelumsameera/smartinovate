import "server-only";

/** Reads page, search and sort from searchParams. `sortable` maps a public key to a Prisma field. */
export function listParams(sp, sortable = {}, def = "createdAt") {
  const page = Math.max(1, Math.min(1000, Number(sp?.page) || 1));
  const take = 20;
  const q = typeof sp?.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const by = sortable[sp?.sort] ? sp.sort : null;
  const dir = sp?.dir === "asc" ? "asc" : "desc";
  const field = by ? sortable[by] : def;
  return { page, take, skip: (page - 1) * take, q, sort: { by, dir }, orderBy: { [field]: by ? dir : "desc" } };
}

export const pages = (total, take = 20) => Math.max(1, Math.ceil(total / take));

/** Keeps current filters when building pagination and sort links. */
export function keep(sp, keys) {
  const out = {};
  for (const k of keys) if (sp?.[k]) out[k] = String(sp[k]);
  return out;
}

export const contains = (q) => ({ contains: q, mode: "insensitive" });
