import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import { join, resolve } from "node:path";

/**
 * File storage. The local driver keeps files outside /public:
 *   STORAGE_DIR/private/<key>  customer documents (streamed after an authorization check)
 *   STORAGE_DIR/public/<key>   website media (served by /media/<key>)
 * On serverless hosting, point STORAGE_DIR at a mounted volume or replace these four
 * functions with an S3-compatible / Vercel Blob driver (see docs/ARCHITECTURE.md).
 */
const ROOT = resolve(process.env.STORAGE_DIR || "storage");

// Neon Object Storage (S3-compatible) is used when its env vars are present; otherwise local disk.
// Objects live in the private "uploads" bucket under <visibility>/<key>; reads go through the app.
export const BUCKET = process.env.STORAGE_BUCKET || "uploads";
const s3Enabled = () => Boolean(process.env.AWS_ENDPOINT_URL_S3 && process.env.AWS_ACCESS_KEY_ID);
let s3;
async function s3c() {
  const m = await import("@aws-sdk/client-s3");
  s3 ||= new m.S3Client({ forcePathStyle: true }); // Neon requires path-style addressing
  return { s3, m };
}
async function putObject(visibility, key, body, mime) {
  if (!s3Enabled()) {
    const path = join(ROOT, visibility, key);
    await mkdir(join(path, ".."), { recursive: true });
    return writeFile(path, body, { flag: "wx" });
  }
  const { s3, m } = await s3c();
  await s3.send(new m.PutObjectCommand({ Bucket: BUCKET, Key: `${visibility}/${key}`, Body: body, ContentType: mime }));
}
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

// Allowed types are detected from the file's first bytes, not from its name or the browser's claim.
const SIGNATURES = [
  { mime: "image/png", ext: "png", test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { mime: "image/jpeg", ext: "jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/webp", ext: "webp", test: (b) => b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP" },
  { mime: "application/pdf", ext: "pdf", test: (b) => b.toString("ascii", 0, 5) === "%PDF-" },
  { mime: "application/zip", ext: "zip", test: (b) => b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04 },
];
const IMAGE = new Set(["image/png", "image/jpeg", "image/webp"]);

export class UploadError extends Error {}

export function sniff(buf) {
  return SIGNATURES.find((s) => s.test(buf)) || null;
}

const cleanName = (n) => String(n || "file").replace(/[^\w.\- ()]/g, "_").slice(-120);

/** Validates and stores an uploaded File. `imagesOnly` restricts to PNG/JPEG/WebP. */
export async function storeUpload(file, { visibility = "private", imagesOnly = false } = {}) {
  if (!file || typeof file.arrayBuffer !== "function" || file.size === 0) return null;
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError(`"${cleanName(file.name)}" is larger than 10 MB.`);
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type || (imagesOnly && !IMAGE.has(type.mime))) throw new UploadError(`"${cleanName(file.name)}" is not an allowed file type (${imagesOnly ? "PNG, JPEG or WebP" : "PDF, PNG, JPEG, WebP or ZIP"}).`);

  let out = buf, mime = type.mime, ext = type.ext, width = null, height = null;
  if (IMAGE.has(mime)) {
    // Re-encode images: strips metadata (GPS, camera) and any trailing payload.
    const sharp = (await import("sharp")).default;
    const img = sharp(buf, { limitInputPixels: 40_000_000 }).rotate();
    const meta = await img.metadata();
    if (visibility === "public") { out = await img.resize({ width: 2000, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer(); mime = "image/webp"; ext = "webp"; }
    else out = await img.toFormat(type.ext === "jpg" ? "jpeg" : type.ext).toBuffer();
    width = meta.width || null; height = meta.height || null;
  }
  const key = `${new Date().toISOString().slice(0, 7)}/${randomBytes(16).toString("hex")}.${ext}`;
  await putObject(visibility, key, out, mime);
  return { key, mime, size: out.length, width, height, filename: cleanName(file.name).replace(/\.[^.]+$/, "") + "." + ext };
}

function safePath(visibility, key) {
  if (!/^\d{4}-\d{2}\/[a-f0-9]{32}\.[a-z]{3,4}$/.test(key)) return null;
  return join(ROOT, visibility, key);
}

export async function readStored(visibility, key) {
  const p = safePath(visibility, key);
  if (!p) return null;
  if (s3Enabled()) {
    try {
      const { s3, m } = await s3c();
      const r = await s3.send(new m.GetObjectCommand({ Bucket: BUCKET, Key: `${visibility}/${key}` }));
      return Buffer.from(await r.Body.transformToByteArray());
    } catch { return null; }
  }
  try { return await readFile(p); } catch { return null; }
}

export async function deleteStored(visibility, key) {
  const p = safePath(visibility, key);
  if (!p) return;
  if (s3Enabled()) {
    const { s3, m } = await s3c();
    await s3.send(new m.DeleteObjectCommand({ Bucket: BUCKET, Key: `${visibility}/${key}` })).catch(() => {});
  } else await unlink(p).catch(() => {});
}

/** Collects File entries from a form field, ignoring empty inputs. */
export function filesFrom(form, name = "files", max = 5) {
  const files = form.getAll(name).filter((f) => f && typeof f === "object" && f.size > 0);
  if (files.length > max) throw new UploadError(`Attach at most ${max} files.`);
  return files;
}
