// Builds optimized project screenshots: assets/projects/<slug>/original/* -> public/projects/<slug>/<name>-<w>.{webp,avif}
// Originals stay in assets/ (not served). Run: node scripts/build-project-assets.mjs
import sharp from "sharp";
import { readdirSync, mkdirSync, existsSync, writeFileSync } from "node:fs";
import { join, parse } from "node:path";

const SRC = "assets/projects", OUT = "public/projects";
const manifest = {};
for (const slug of readdirSync(SRC)) {
  const dir = join(SRC, slug, "original");
  if (!existsSync(dir)) continue;
  mkdirSync(join(OUT, slug), { recursive: true });
  for (const file of readdirSync(dir)) {
    const { name } = parse(file);
    const img = sharp(join(dir, file));
    const { width, height } = await img.metadata();
    const widths = [...new Set([Math.min(width, 1600), Math.min(width, 800)])];
    for (const w of widths) {
      const base = join(OUT, slug, `${name}-${w}`);
      await sharp(join(dir, file)).resize(w).webp({ quality: 80 }).toFile(base + ".webp");
      await sharp(join(dir, file)).resize(w).avif({ quality: 55 }).toFile(base + ".avif");
    }
    (manifest[slug] ??= {})[name] = { width, height, widths };
  }
}
writeFileSync("app/lib/project-assets.json", JSON.stringify(manifest, null, 2) + "\n");
console.log(JSON.stringify(manifest));
