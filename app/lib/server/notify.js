import "server-only";
import { configuredBaseUrl } from "./baseUrl";
import { after } from "next/server";
import { db } from "./db";
import { brandedEmail, mailConfigured, sendMail } from "./mailer";

// Which staff permission receives which event.
const STAFF_EVENT_PERMISSION = {
  "customer.registered": "customers.read",
  "inquiry.new": "leads.read",
  "project.requested": "leads.read",
  "quotation.decided": "finance.read",
  "ticket.new": "tickets.reply",
  "ticket.reply": "tickets.reply",
  "review.new": "reviews.moderate",
};

export { NOTIFICATION_EVENTS } from "./notify-events";

async function createFor(userIds, event, title, body, link) {
  const ids = [...new Set(userIds.filter(Boolean))];
  if (!ids.length) return;
  const prefs = await db.notificationPreference.findMany({ where: { userId: { in: ids }, event } });
  for (const userId of ids) {
    const pref = prefs.find((p) => p.userId === userId);
    const deliveries = [];
    if (pref?.email ?? true) deliveries.push({ channel: "EMAIL" });
    if (pref?.whatsapp) deliveries.push({ channel: "WHATSAPP" });
    await db.notification.create({ data: { userId, event, title, body, link, deliveries: { create: deliveries } } });
  }
  try { after(() => processOutbox(20)); } catch { /* outside a request: the cron endpoint will pick it up */ }
}

async function staffWith(permission) {
  const users = await db.user.findMany({
    where: { status: "ACTIVE", deletedAt: null, roles: { some: { role: { permissions: { some: { permission: { key: permission } } } } } } },
    select: { id: true },
  });
  return users.map((u) => u.id);
}

export const notify = {
  user: (userId, event, title, body, link) => createFor([userId], event, title, body, link),
  async customer(customerId, event, title, body, link) {
    const c = await db.customer.findUnique({ where: { id: customerId }, select: { userId: true } });
    if (c?.userId) await createFor([c.userId], event, title, body, link);
  },
  async staff(event, title, body, link) {
    const perm = STAFF_EVENT_PERMISSION[event];
    if (perm) await createFor(await staffWith(perm), event, title, body, link);
  },
  async employees(employeeIds, event, title, body, link) {
    const rows = await db.employee.findMany({ where: { id: { in: employeeIds } }, select: { userId: true } });
    await createFor(rows.map((r) => r.userId), event, title, body, link);
  },
};

const BACKOFF_MIN = [1, 5, 30, 120, 720];

async function sendWhatsApp(to, text) {
  const token = process.env.WHATSAPP_TOKEN, tpl = process.env.WHATSAPP_NOTIFY_TEMPLATE;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !tpl || !phoneId || !to) return { status: "unconfigured" };
  const res = await fetch(`https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION || "v22.0"}/${phoneId}/messages`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "template", template: { name: tpl, language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" }, components: [{ type: "body", parameters: [{ type: "text", text: text.slice(0, 900) }] }] } }),
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  return res?.ok ? { status: "sent" } : { status: "failed", error: res ? `HTTP ${res.status}` : "network" };
}

/** Sends queued deliveries. Status is only SENT when the provider accepted the message. */
export async function processOutbox(limit = 50) {
  const due = await db.notificationDelivery.findMany({
    where: { status: "QUEUED", nextAttemptAt: { lte: new Date() } },
    include: { notification: { include: { user: { include: { employee: true, customer: true } } } } },
    take: limit, orderBy: { nextAttemptAt: "asc" },
  });
  const base = configuredBaseUrl();
  let sent = 0;
  for (const d of due) {
    const n = d.notification;
    let res;
    if (d.channel === "EMAIL") {
      if (!mailConfigured()) res = { status: "unconfigured" };
      else res = await sendMail({ to: n.user.email, subject: n.title, html: brandedEmail({ heading: n.title, paragraphs: [n.body], action: n.link && base ? { url: base + n.link, label: "Open SmartInnovate" } : undefined }), text: `${n.body}\n${n.link && base ? base + n.link : ""}` });
    } else {
      const phone = (n.user.customer?.phone || n.user.employee?.phone || "").replace(/\D/g, "");
      res = await sendWhatsApp(phone, `${n.title}: ${n.body}`);
    }
    if (res.status === "sent") { sent++; await db.notificationDelivery.update({ where: { id: d.id }, data: { status: "SENT", sentAt: new Date(), attempts: { increment: 1 }, lastError: null } }); }
    else if (res.status === "unconfigured") await db.notificationDelivery.update({ where: { id: d.id }, data: { status: "SKIPPED", lastError: "Channel not configured" } });
    else {
      const attempts = d.attempts + 1;
      const final = attempts >= BACKOFF_MIN.length;
      await db.notificationDelivery.update({ where: { id: d.id }, data: { attempts, lastError: res.error, status: final ? "FAILED" : "QUEUED", nextAttemptAt: new Date(Date.now() + BACKOFF_MIN[Math.min(attempts, BACKOFF_MIN.length - 1)] * 60000) } });
    }
  }
  return { processed: due.length, sent };
}
