import { timingSafeEqual } from "node:crypto";
import { processOutbox } from "@/app/lib/server/notify";

export const dynamic = "force-dynamic";

// Called by a scheduler (e.g. Vercel Schedules) with: Authorization: Bearer $CRON_SECRET
export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  const got = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  if (!secret || got.length !== secret.length || !timingSafeEqual(Buffer.from(got), Buffer.from(secret))) {
    return Response.json({ ok: false }, { status: 401 });
  }
  return Response.json({ ok: true, ...(await processOutbox(100)) });
}
