import "server-only";

export function validSender(value) {
  const from = value?.trim();
  if (!from || /[\r\n]/.test(from)) return false;
  const address = (from.match(/<([^<>]+)>$/)?.[1] || from).trim();
  if (!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(address)) return false;
  const domain = address.slice(address.lastIndexOf("@") + 1).toLowerCase();
  // Shared Vercel deployment hostnames cannot be verified as Resend sender domains.
  return domain !== "vercel.app" && !domain.endsWith(".vercel.app");
}

/** Redacted outcome only; no provider message, address, key or email content in logs. */
export async function sendResend({ key, from, to, subject, html, text, reply_to }) {
  if (!key?.trim() || !validSender(from) || !Array.isArray(to) || !to.length) return { status: "unconfigured" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key.trim()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: from.trim(), to, subject, html, text, ...(reply_to ? { reply_to } : {}) }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return { status: "failed", httpStatus: res.status, error: `HTTP ${res.status}` };
    const body = await res.json().catch(() => null);
    return typeof body?.id === "string" && body.id.length ? { status: "sent" } : { status: "failed", error: "missing_provider_message_id" };
  } catch (e) {
    return { status: "failed", error: e?.name === "TimeoutError" ? "timeout" : "network" };
  }
}
