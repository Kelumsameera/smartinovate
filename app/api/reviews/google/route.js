import { fetchGoogleReviews } from "@/app/lib/server/googleReviews";
import { rateLimit, clientIp } from "@/app/lib/server/rateLimit";

export const dynamic = "force-dynamic";

export async function GET(request) {
  if (!rateLimit(`greviews:${clientIp(request)}`, { limit: 30, windowMs: 60000 }).ok) return Response.json({ status: "error" }, { status: 429 });
  const data = await fetchGoogleReviews();
  return Response.json(data, { headers: { "Cache-Control": "no-store" } });
}
