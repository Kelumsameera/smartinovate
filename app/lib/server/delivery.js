import "server-only";

/**
 * Inquiry delivery channels. Secrets are read from server-side environment
 * variables only and are never sent to the browser.
 *
 * Email:    Resend HTTP API   (RESEND_API_KEY, INQUIRY_EMAIL_TO, INQUIRY_EMAIL_FROM)
 * WhatsApp: Meta Cloud API    (WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_RECIPIENT,
 *                              WHATSAPP_TEMPLATE, WHATSAPP_TEMPLATE_LANG)
 */

const TIMEOUT_MS = 10_000;

function escapeHtml(s = "") {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/* ---------------- Email (Resend) ---------------- */

function emailConfig() {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.INQUIRY_EMAIL_TO;
  const from = process.env.INQUIRY_EMAIL_FROM || process.env.MAIL_FROM;
  return key && to && from ? { key, to: to.split(",").map((x) => x.trim()).filter(Boolean), from } : null;
}

async function sendEmail(d, meta) {
  const cfg = emailConfig();
  if (!cfg) return { channel: "email", status: "unconfigured" };

  const rows = [
    ["Name", d.name], ["Email", d.email], ["Phone", d.phone || "—"], ["Company", d.company || "—"],
    ["Service", d.service], ["Budget", d.budget || "—"], ["Timeline", d.timeline || "—"],
  ];
  const html = `
    <h2 style="font-family:Arial,sans-serif;color:#071D49">New website inquiry</h2>
    <table style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">
      ${rows.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#5b6a82">${k}</td><td style="padding:6px 0"><strong>${escapeHtml(v)}</strong></td></tr>`).join("")}
    </table>
    <h3 style="font-family:Arial,sans-serif;color:#071D49">Project description</h3>
    <p style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap">${escapeHtml(d.description)}</p>
    <p style="font-family:Arial,sans-serif;font-size:12px;color:#5b6a82">Reference ${meta.id} · consent to processing given · ${meta.receivedAt}</p>`;
  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n") + `\n\n${d.description}\n\nReference ${meta.id}`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: cfg.from,
        to: cfg.to,
        reply_to: d.email,
        subject: `New inquiry: ${d.service} — ${d.name}`.slice(0, 150),
        html,
        text,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return { channel: "email", status: "failed", httpStatus: res.status };
    return { channel: "email", status: "sent" };
  } catch (err) {
    return { channel: "email", status: "failed", error: err?.name || "error" };
  }
}

/* ---------------- WhatsApp Cloud API ---------------- */

function whatsappConfig() {
  const token = process.env.WHATSAPP_TOKEN;
  // Phone number ID of the existing WhatsApp Business sender (not a secret).
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || "984721394721423";
  const to = process.env.WHATSAPP_RECIPIENT || "94767785300";
  const template = process.env.WHATSAPP_TEMPLATE || "new_lead_alert";
  const lang = process.env.WHATSAPP_TEMPLATE_LANG || "en";
  const version = process.env.WHATSAPP_API_VERSION || "v22.0";
  return token ? { token, phoneNumberId, to, template, lang, version } : null;
}

/** Template parameters may not contain new lines, tabs or more than 4 spaces in a row. */
function tplText(s, max = 900) {
  return String(s || "—").replace(/[\r\n\t]+/g, " | ").replace(/ {4,}/g, "   ").slice(0, max) || "—";
}

async function sendWhatsApp(d) {
  const cfg = whatsappConfig();
  if (!cfg) return { channel: "whatsapp", status: "unconfigured" };

  // The approved "new_lead_alert" template takes 4 parameters: name, email, service, message.
  const details = [
    d.phone && `Phone: ${d.phone}`,
    d.company && `Company: ${d.company}`,
    d.budget && `Budget: ${d.budget}`,
    d.timeline && `Timeline: ${d.timeline}`,
    d.description,
  ].filter(Boolean).join(" | ");

  try {
    const res = await fetch(`https://graph.facebook.com/${cfg.version}/${cfg.phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: cfg.to,
        type: "template",
        template: {
          name: cfg.template,
          language: { code: cfg.lang },
          components: [
            {
              type: "body",
              parameters: [
                { type: "text", text: tplText(d.name, 100) },
                { type: "text", text: tplText(d.email, 254) },
                { type: "text", text: tplText(d.service, 80) },
                { type: "text", text: tplText(details) },
              ],
            },
          ],
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    let body = null;
    try { body = await res.json(); } catch {}
    // Success requires a 2xx status AND a returned message id.
    if (!res.ok || body?.error || !body?.messages?.[0]?.id) {
      return { channel: "whatsapp", status: "failed", httpStatus: res.status, errorCode: body?.error?.code };
    }
    return { channel: "whatsapp", status: "sent" };
  } catch (err) {
    return { channel: "whatsapp", status: "failed", error: err?.name || "error" };
  }
}

export function deliveryConfigured() {
  return { email: !!emailConfig(), whatsapp: !!whatsappConfig() };
}

export async function deliverInquiry(data, meta) {
  return Promise.all([sendEmail(data, meta), sendWhatsApp(data)]);
}
