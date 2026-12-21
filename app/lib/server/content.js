import "server-only";
import { db } from "./db";
import { renderMarkdown } from "../markdown";

/** Published CMS page by slug, or null (also null if the database is unreachable). */
export async function publishedPage(slug) {
  if (!process.env.DATABASE_URL) return null;
  try {
    const p = await db.contentPage.findFirst({ where: { slug, status: "PUBLISHED" } });
    return p ? { ...p, html: renderMarkdown(p.body) } : null;
  } catch {
    return null;
  }
}

export async function siteSetting(key, fallback) {
  if (!process.env.DATABASE_URL) return fallback;
  try {
    const s = await db.siteSetting.findUnique({ where: { key } });
    return s ? s.value : fallback;
  } catch {
    return fallback;
  }
}
