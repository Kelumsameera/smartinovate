import { SITE_URL } from "./lib/site";
import { detailServices } from "./lib/services";
import { solutions } from "./lib/solutions";
import { publishedProjects } from "./lib/projects";

export default function sitemap() {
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
  ];
}
