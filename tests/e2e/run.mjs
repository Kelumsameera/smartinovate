/**
 * End-to-end HTTP checks against a running build.
 *   npm run build && npx next start -p 3100
 *   BASE_URL=http://localhost:3100 npm run test:e2e
 *
 * Checks every sitemap URL for: 200 status, one <h1>, unique <title> and
 * description, canonical URL, Open Graph image, JSON-LD validity, internal
 * links and image sources that resolve, redirects and API behaviour.
 */
const BASE = (process.env.BASE_URL || "http://localhost:3100").replace(/\/$/, "");
let failures = 0;
const fail = (msg) => { failures++; console.log(`  ✖ ${msg}`); };
const pass = (msg) => console.log(`  ✓ ${msg}`);

const attr = (tag, name) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1];
const all = (html, re) => [...html.matchAll(re)].map((m) => m[0]);

async function get(path, init) {
  return fetch(path.startsWith("http") ? path : BASE + path, { redirect: "manual", ...init });
}

console.log(`E2E against ${BASE}\n`);

/* ---------- robots + sitemap ---------- */
console.log("robots.txt / sitemap.xml");
const robots = await (await get("/robots.txt")).text();
/Sitemap: .*\/sitemap\.xml/.test(robots) ? pass("robots.txt references sitemap") : fail("robots.txt missing sitemap");
const sm = await (await get("/sitemap.xml")).text();
const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const siteOrigin = new URL(urls[0]).origin;
urls.length >= 20 ? pass(`sitemap lists ${urls.length} URLs`) : fail(`sitemap lists only ${urls.length} URLs`);
const paths = urls.map((u) => new URL(u).pathname);

/* ---------- pages ---------- */
console.log("\nPages");
const titles = new Map();
const descs = new Map();
const links = new Set();
const images = new Set();
for (const p of paths) {
  const res = await get(p);
  if (res.status !== 200) { fail(`${p} → ${res.status}`); continue; }
  const html = await res.text();
  const problems = [];
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) problems.push(`${h1} <h1>`);
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
  if (!title) problems.push("no title");
  else if (/\|\s*SmartInnovate\s*\|\s*SmartInnovate/i.test(title)) problems.push("duplicate title suffix");
  if (titles.has(title)) problems.push(`title duplicates ${titles.get(title)}`);
  titles.set(title, p);
  const desc = attr(html.match(/<meta name="description"[^>]*>/)?.[0] || "", "content");
  if (!desc || desc.length < 50) problems.push("missing/short description");
  if (descs.has(desc)) problems.push(`description duplicates ${descs.get(desc)}`);
  descs.set(desc, p);
  const canonical = attr(html.match(/<link rel="canonical"[^>]*>/)?.[0] || "", "href");
  const expected = siteOrigin + (p === "/" ? "" : p);
  if (canonical !== expected && canonical !== expected + "/") problems.push(`canonical ${canonical} ≠ ${expected}`);
  if (!/<meta property="og:image"/.test(html)) problems.push("no og:image");
  if (/smartinovate\.com/.test(html) && /smartinnovate\.com\b(?!@)/.test(html.replace(/info@smartinnovate\.com/g, ""))) problems.push("mixed domains");
  for (const s of all(html, /<script type="application\/ld\+json">[\s\S]*?<\/script>/g)) {
    try { JSON.parse(s.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, "")); } catch { problems.push("invalid JSON-LD"); }
  }
  for (const a of all(html, /<a [^>]*href="[^"]+"/g)) {
    const href = attr(a, "href");
    if (href.startsWith("/") && !href.startsWith("//")) links.add(href.split("#")[0]);
    if (/linkedin\.com\/?"|github\.com\/?"/.test(a)) problems.push("generic social link");
  }
  for (const img of all(html, /<img [^>]*>/g)) {
    const src = attr(img, "src");
    if (!attr(img, "alt") && !/alt=""/.test(img)) problems.push(`img without alt: ${src}`);
    if (src && src.startsWith("/")) images.add(src.replace(/&amp;/g, "&"));
  }
  if (/94704685300/.test(html)) problems.push("old WhatsApp number");
  problems.length ? fail(`${p}: ${problems.join("; ")}`) : pass(`${p} — ${title}`);
}

/* ---------- internal links + images ---------- */
console.log("\nInternal links");
for (const l of links) {
  if (!l) continue;
  const res = await get(l);
  if (![200, 307, 308].includes(res.status)) fail(`link ${l} → ${res.status}`);
}
pass(`${links.size} unique internal links checked`);

console.log("\nImages");
for (const src of images) {
  const res = await get(src);
  if (res.status !== 200) fail(`image ${src} → ${res.status}`);
}
pass(`${images.size} image URLs checked`);
const og = await get("/opengraph-image");
og.status === 200 && og.headers.get("content-type")?.includes("image/png") ? pass("OG image renders") : fail(`OG image ${og.status}`);

/* ---------- redirects + 404 ---------- */
console.log("\nRedirects");
for (const [from, to] of [["/services/ecommerce-solutions", "/ecommerce"], ["/services/mobile-apps", "/services/mobile-app-development"], ["/portfolio", "/projects"]]) {
  const res = await get(from);
  res.status === 308 && res.headers.get("location")?.endsWith(to) ? pass(`${from} → ${to}`) : fail(`${from} gave ${res.status} ${res.headers.get("location")}`);
}
(await get("/this-page-does-not-exist")).status === 404 ? pass("unknown page returns 404") : fail("unknown page did not 404");

/* ---------- API ---------- */
console.log("\nInquiry API");
const okBody = {
  name: "E2E Test", email: "e2e@example.com", service: "Website Development",
  description: "Automated end-to-end test submission, please ignore.", consent: true, startedAt: Date.now() - 10_000,
};
const post = (body, headers = {}) =>
  get("/api/inquiry", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });

let r = await post({ ...okBody, email: "nope" });
r.status === 422 && (await r.json()).errors?.email ? pass("invalid input → 422 with field errors") : fail(`invalid input → ${r.status}`);
r = await post(okBody, { origin: "https://evil.example" });
r.status === 403 ? pass("cross-origin → 403") : fail(`cross-origin → ${r.status}`);
r = await post(okBody);
const body = await r.json();
if (r.status === 503 && body.code === "DELIVERY_UNAVAILABLE") pass("no delivery configured → honest 503 (not fake success)");
else if (r.status === 200 && body.delivered?.length) pass(`delivered via ${body.delivered.join(", ")}`);
else fail(`valid submission → ${r.status} ${JSON.stringify(body)}`);
for (const legacy of ["/api/contact", "/api/whatsapp"]) {
  const lr = await get(legacy, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "x" }) });
  lr.status === 422 ? pass(`${legacy} uses validated pipeline`) : fail(`${legacy} → ${lr.status}`);
}

console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
