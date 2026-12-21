// Every screenshot referenced by app/lib/projects.js exists in the asset manifest,
// and every manifest entry has its optimized WebP and AVIF files in public/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const manifest = JSON.parse(readFileSync("app/lib/project-assets.json", "utf8"));
const source = readFileSync("app/lib/projects.js", "utf8");

test("shot() references resolve to built assets", () => {
  const refs = [...source.matchAll(/shot\("([\w-]+)", "([\w-]+)"/g)].map((m) => [m[1], m[2]]);
  assert.ok(refs.length >= 10, "expected project screenshots");
  for (const [slug, name] of refs) assert.ok(manifest[slug]?.[name], `${slug}/${name} missing from manifest`);
});

test("optimized WebP and AVIF exist for every width", () => {
  for (const [slug, shots] of Object.entries(manifest))
    for (const [name, { widths }] of Object.entries(shots))
      for (const w of widths)
        for (const ext of ["webp", "avif"])
          assert.ok(existsSync(`public/projects/${slug}/${name}-${w}.${ext}`), `${slug}/${name}-${w}.${ext}`);
});

test("originals are kept outside public/", () => {
  for (const [slug, shots] of Object.entries(manifest))
    for (const name of Object.keys(shots))
      assert.ok(existsSync(`assets/projects/${slug}/original/${name}.png`), `${slug}/${name} original`);
});

test("published projects carry a delivery status", () => {
  const published = [...source.matchAll(/^\s+published: true,/gm)].length;
  const statuses = [...source.matchAll(/status: "(completed|prototype|development)"/g)].length;
  assert.equal(statuses, published);
});
