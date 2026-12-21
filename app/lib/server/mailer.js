import "server-only";

// Transactional email through Resend. Returns the provider's real outcome; never pretends to send.
export function mailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && (process.env.MAIL_FROM || process.env.INQUIRY_EMAIL_FROM));
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Branded HTML email shell. `paragraphs` are plain text and get escaped. */
export function brandedEmail({ heading, paragraphs = [], action }) {
  const body = paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#374151">${esc(p)}</p>`).join("");
  const btn = action
    ? `<p style="margin:24px 0"><a href="${esc(action.url)}" style="display:inline-block;background:#0878D1;color:#fff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:999px">${esc(action.label)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#f3f6fa;font-family:Inter,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
  <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:20px;overflow:hidden">
  <tr><td style="height:6px;background:linear-gradient(90deg,#0878D1,#00BFE7,#00B86B,#70D600)"></td></tr>
  <tr><td style="padding:28px 32px 8px;font-weight:800;font-size:18px;color:#111827">Smart<span style="color:#00B86B">Innovate</span></td></tr>
  <tr><td style="padding:8px 32px 28px"><h1 style="margin:0 0 16px;font-size:22px;color:#111827">${esc(heading)}</h1>${body}${btn}</td></tr>
  <tr><td style="padding:16px 32px;background:#f9fafb;font-size:12px;color:#6b7280">SmartInnovate — Intelligent Innovation Solutions</td></tr>
  </table></td></tr></table></body></html>`;
}

export async function sendMail({ to, subject, html, text }) {
  if (!mailConfigured()) return { status: "unconfigured" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM || process.env.INQUIRY_EMAIL_FROM, to: [to], subject, html, text }),
      signal: AbortSignal.timeout(10000),
    });
    if (res.ok) return { status: "sent", id: (await res.json().catch(() => ({}))).id };
    // Resend's error text (e.g. unverified domain, test-sender recipient limit) — never contains the key.
    const msg = (await res.json().catch(() => ({}))).message || "";
    console.error(`[mail] Resend ${res.status}: ${msg}`);
    return { status: "failed", error: `HTTP ${res.status}${msg ? `: ${msg.slice(0, 160)}` : ""}` };
  } catch (e) {
    return { status: "failed", error: e.name === "TimeoutError" ? "timeout" : "network" };
  }
}
