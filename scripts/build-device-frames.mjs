// Composites real phone screenshots into a licensed device frame.
//
//   node scripts/build-device-frames.mjs <path-to-frame.png>
//
// Frame: Mobile FIRST free "Standard" mockup (https://www.webmobilefirst.com/en/mockups/),
// licensed for commercial use without attribution. The licence forbids redistributing the
// frame file itself, so the frame is NOT stored in this repository; only the finished
// composites (screenshot + frame) are written to public/.
import sharp from "sharp";
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { join, parse } from "node:path";

const FRAME = process.argv[2];
if (!FRAME || !existsSync(FRAME)) {
  console.error("Usage: node scripts/build-device-frames.mjs <path-to-apple-iphone-15-pro-2023.png>");
  process.exit(1);
}

// Phone screenshots to frame: [project slug, screenshot name].
const PHONE_SHOTS = [
  ["learning-management-system", "mobile-home"],
  ["gate-pass-management-system", "mobile-dashboard"],
];

// Find the transparent screen opening by scanning out from the centre.
const { data, info } = await sharp(FRAME).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const alpha = (x, y) => data[(y * info.width + x) * 4 + 3];
const cx = info.width >> 1, cy = info.height >> 1;
if (alpha(cx, cy) > 10) throw new Error("Frame has no transparent screen at its centre.");
let left = cx, right = cx, top = cy, bottom = cy;
while (left > 0 && alpha(left - 1, cy) <= 10) left--;
while (right < info.width - 1 && alpha(right + 1, cy) <= 10) right++;
// Measure height away from the centre column, which a camera notch/island would cut short.
const col = left + Math.round((right - left) * 0.2);
top = bottom = cy;
while (top > 0 && alpha(col, top - 1) <= 10) top--;
while (bottom < info.height - 1 && alpha(col, bottom + 1) <= 10) bottom++;
const screen = { left, top, width: right - left + 1, height: bottom - top + 1 };
console.log("screen opening", screen);

const manifest = {};
for (const [slug, name] of PHONE_SHOTS) {
  const dir = join("assets/projects", slug, "original");
  const file = readdirSync(dir).find((f) => parse(f).name === name);
  if (!file) throw new Error(`Missing original ${slug}/${name}`);
  // Leave a status-bar strip (as on a real phone) so the camera island does not cover the app,
  // filled with the screenshot's own top-left colour.
  const bar = Math.round(screen.height * 0.06);
  const { data: px } = await sharp(join(dir, file)).extract({ left: 0, top: 0, width: 1, height: 1 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const shot = await sharp(join(dir, file)).resize(screen.width, screen.height - bar, { fit: "cover", position: "top" }).toBuffer();
  const composite = await sharp({ create: { width: info.width, height: info.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([
      { input: { create: { width: screen.width, height: bar, channels: 3, background: { r: px[0], g: px[1], b: px[2] } } }, left: screen.left, top: screen.top },
      { input: shot, left: screen.left, top: screen.top + bar },
      { input: FRAME, left: 0, top: 0 },
    ])
    .png()
    .toBuffer();
  const base = join("public/projects", slug, `${name}-framed-${info.width}`);
  await sharp(composite).webp({ quality: 85 }).toFile(base + ".webp");
  await sharp(composite).avif({ quality: 60 }).toFile(base + ".avif");
  (manifest[slug] ??= {})[name] = { width: info.width, height: info.height };
  console.log("framed", slug, name);
}
writeFileSync("app/lib/device-frames.json", JSON.stringify(manifest, null, 2) + "\n");
