import { SITE_URL } from "./lib/site";
import { detailServices } from "./lib/services";
import { solutions } from "./lib/solutions";
import { publishedProjects } from "./lib/projects";
import { db } from "./lib/server/db";

export const revalidate = 3600;

// Published CMS pages and blog posts are added when the database is reachable.
async function dynamicEntries(entry) {
  if (!process.env.DATABASE_URL) return [];
  try {
    const [pages, posts] = await Promise.all([
      db.contentPage.findMany({ where: { status: "PUBLISHED", slug: { notIn: ["privacy", "terms"] } }, select: { slug: true, updatedAt: true } }),
      db.blogPost.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    ]);
    return [
      ...(posts.length ? [entry("/blog", 0.6, "weekly")] : []),
      ...posts.map((p) => ({ ...entry(`/blog/${p.slug}`, 0.6), lastModified: p.updatedAt })),
      ...pages.map((p) => ({ ...entry(`/pages/${p.slug}`, 0.4), lastModified: p.updatedAt })),
    ];
  } catch {
    return [];
  }
}

export default async function sitemap() {
  const now = new Date();
  const entry = (path, priority, changeFrequency = "monthly") => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  });
  return [
    entry("", 1, "weekly"),
    entry("/services", 0.9),
    ...detailServices.map((s) => entry(`/services/${s.slug}`, 0.8)),
    entry("/ecommerce", 0.8),
    entry("/solutions", 0.8),
    ...solutions.map((s) => entry(`/solutions/${s.slug}`, 0.8)),
    entry("/projects", 0.8, "weekly"),
    ...publishedProjects.map((p) => entry(`/projects/${p.slug}`, 0.7)),
    entry("/about", 0.6),
    entry("/contact", 0.7),
    entry("/get-started", 0.7),
    entry("/privacy", 0.2, "yearly"),
    entry("/terms", 0.2, "yearly"),
    entry("/reviews", 0.5, "weekly"),
    ...(await dynamicEntries(entry)),
  ];
}
