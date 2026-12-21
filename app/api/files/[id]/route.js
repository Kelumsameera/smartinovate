import { db } from "@/app/lib/server/db";
import { currentUser } from "@/app/lib/server/session";
import { canReadDocument } from "@/app/lib/server/access";
import { readStored } from "@/app/lib/server/storage";
import { audit } from "@/app/lib/server/audit";

export const dynamic = "force-dynamic";

export async function GET(_req, { params }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) return new Response("Not found", { status: 404 });
  const doc = await db.document.findUnique({ where: { id: String(id).slice(0, 40) } });
  // 404 for both "missing" and "not allowed", so ids cannot be probed.
  if (!doc || !(await canReadDocument(user, doc))) return new Response("Not found", { status: 404 });
  const buf = await readStored("private", doc.key);
  if (!buf) return new Response("Not found", { status: 404 });
  await audit(user.id, "document.download", "Document", doc.id);
  return new Response(buf, {
    headers: {
      "Content-Type": doc.mime,
      "Content-Length": String(buf.length),
      "Content-Disposition": `attachment; filename="${doc.filename.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
