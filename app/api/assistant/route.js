import { askAssistant } from "@/app/lib/server/assistant";
import { rateLimit, clientIp } from "@/app/lib/server/rateLimit";
import { currentUser } from "@/app/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (origin && new URL(origin).host !== host) return json({ ok: false, message: "Invalid origin." }, 403);

  const ip = clientIp(request);
  // Burst limit (per instance); daily limits are enforced in askAssistant.
  if (!rateLimit(`ai:${ip}`, { limit: 8, windowMs: 60_000 }).ok) {
    return json({ ok: false, code: "RATE_LIMITED", message: "Too many messages. Please wait a minute." }, 429);
  }
  let body;
  try {
    const text = await request.text();
    if (text.length > 12_000) return json({ ok: false, message: "Message too long." }, 413);
    body = JSON.parse(text);
  } catch {
    return json({ ok: false, message: "Bad request." }, 400);
  }
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message) return json({ ok: false, message: "Please type a question." }, 422);
  const history = Array.isArray(body.history) ? body.history.slice(-6) : [];

  const user = await currentUser().catch(() => null);
  const out = await askAssistant({ message, history, userId: user?.id || null, ip });
  return json({ ok: true, answer: out.answer, source: out.source, lang: out.lang });
}
