import "server-only";
import { randomUUID } from "node:crypto";
import { validateInquiry } from "../inquiry.js";
import { serviceOptions } from "../services.js";
import { solutions } from "../solutions.js";
import { deliverInquiry, deliveryConfigured } from "./delivery.js";
import { rateLimit, clientIp } from "./rateLimit.js";
import { persistInquiry } from "./inquiryStore.js";

const MAX_BODY_BYTES = 16 * 1024;
const MIN_FILL_MS = 3000; // humans take longer than this to complete the form

const allowedServices = [...new Set([...serviceOptions, ...solutions.map((s) => s.title)])];

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
  });
}

function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser clients; other checks still apply
  try {
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * POST /api/inquiry
 * 200 { ok: true, id, delivered: [...] }             at least one channel accepted it
 * 422 { ok: false, code: "VALIDATION", errors }      invalid input
 * 429 { ok: false, code: "RATE_LIMITED" }             too many attempts
 * 502 { ok: false, code: "DELIVERY_FAILED" }          configured channels all failed
 * 503 { ok: false, code: "DELIVERY_UNAVAILABLE" }     no channel configured
 */
export async function handleInquiry(request, { deliver = deliverInquiry, configured = deliveryConfigured, persist = persistInquiry } = {}) {
  if (!sameOrigin(request)) return json({ ok: false, code: "FORBIDDEN", message: "Invalid request origin." }, 403);

  const type = request.headers.get("content-type") || "";
  if (!type.includes("application/json")) {
    return json({ ok: false, code: "UNSUPPORTED", message: "Send the form as JSON." }, 415);
  }

  const limit = rateLimit(`inquiry:${clientIp(request)}`);
  if (!limit.ok) {
    return json(
      { ok: false, code: "RATE_LIMITED", message: "Too many submissions. Please wait a few minutes or contact us on WhatsApp." },
      429,
      { "Retry-After": String(limit.retryAfter) }
    );
  }

  let raw;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return json({ ok: false, code: "TOO_LARGE", message: "The message is too long." }, 413);
    raw = JSON.parse(text);
  } catch {
    return json({ ok: false, code: "BAD_REQUEST", message: "The request could not be read." }, 400);
  }

  // Spam traps: hidden honeypot field and an implausibly fast submission.
  // Respond as if accepted so bots get no signal, but deliver nothing.
  const startedAt = Number(raw?.startedAt);
  if (raw?.website || (startedAt && Date.now() - startedAt < MIN_FILL_MS)) {
    return json({ ok: true, id: randomUUID(), delivered: [] });
  }

  const { data, errors } = validateInquiry(raw, { allowedServices });
  if (Object.keys(errors).length) {
    return json({ ok: false, code: "VALIDATION", message: "Please correct the highlighted fields.", errors }, 422);
  }

  const channels = configured();
  if (!channels.email && !channels.whatsapp) {
    console.warn("[inquiry] no delivery channel configured");
    return json(
      { ok: false, code: "DELIVERY_UNAVAILABLE", message: "Online form delivery is not available right now. Please send your inquiry on WhatsApp instead." },
      503
    );
  }

  const meta = { id: randomUUID(), receivedAt: new Date().toISOString() };
  const results = await deliver(data, meta);
  const delivered = results.filter((r) => r.status === "sent").map((r) => r.channel);

  // Log outcome only — never personal data.
  console.info("[inquiry]", JSON.stringify({ id: meta.id, service: data.service, results }));

  if (!delivered.length) {
    return json(
      { ok: false, code: "DELIVERY_FAILED", message: "We couldn't deliver your inquiry. Please try again or contact us on WhatsApp." },
      502
    );
  }
  // Also record the lead in the CRM (no-op without a database).
  await persist(data, meta, delivered);
  return json({ ok: true, id: meta.id, delivered });
}
