import { readStored } from "@/app/lib/server/storage";

// Public website media uploaded through the admin media library.
export async function GET(_req, { params }) {
  const key = (await params).key.join("/");
  const buf = await readStored("public", key);
  if (!buf) return new Response("Not found", { status: 404 });
  const type = key.endsWith(".webp") ? "image/webp" : key.endsWith(".png") ? "image/png" : key.endsWith(".jpg") ? "image/jpeg" : key.endsWith(".pdf") ? "application/pdf" : "application/octet-stream";
  return new Response(buf, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
}
