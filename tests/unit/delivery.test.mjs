import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { deliverInquiry, deliveryConfigured } from "../../app/lib/server/delivery.js";

const data = {
  name: "Test Client", email: "client@example.com", phone: "", company: "", service: "Website Development",
  description: "Line one\nLine two\twith tab", budget: "", timeline: "", consent: true,
};
const meta = { id: "test-id", receivedAt: "2026-12-21T00:00:00.000Z" };
const realFetch = globalThis.fetch;
const ENV_KEYS = ["RESEND_API_KEY", "INQUIRY_EMAIL_TO", "INQUIRY_EMAIL_FROM", "MAIL_FROM", "WHATSAPP_TOKEN"];

afterEach(() => {
  globalThis.fetch = realFetch;
  for (const k of ENV_KEYS) delete process.env[k];
});

test("reports channels as unconfigured without env vars", async () => {
  assert.deepEqual(deliveryConfigured(), { email: false, whatsapp: false });
  const results = await deliverInquiry(data, meta);
  assert.deepEqual(results.map((r) => r.status), ["unconfigured", "unconfigured"]);
});

test("WhatsApp is only 'sent' when the API returns 2xx with a message id", async () => {
  process.env.WHATSAPP_TOKEN = "test-token";
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ messages: [{ id: "wamid.1" }] }), { status: 200 });
  };
  const [, wa] = await deliverInquiry(data, meta);
  assert.equal(wa.status, "sent");
  const params = calls[0].body.template.components[0].parameters.map((p) => p.text);
  assert.equal(params.length, 4);
  assert.ok(params.every((p) => !/[\n\t]/.test(p)), "template params must not contain newlines or tabs");
});

test("WhatsApp upstream error is reported as failed (old code reported success)", async () => {
  process.env.WHATSAPP_TOKEN = "expired";
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ error: { code: 190, message: "token expired" } }), { status: 401 });
  const [, wa] = await deliverInquiry(data, meta);
  assert.equal(wa.status, "failed");
  assert.equal(wa.httpStatus, 401);
});

test("email via Resend: success and failure", async () => {
  process.env.RESEND_API_KEY = "re_test";
  process.env.INQUIRY_EMAIL_TO = "team@example.com";
  process.env.INQUIRY_EMAIL_FROM = "Website <web@example.com>";
  let sent;
  globalThis.fetch = async (url, init) => {
    sent = JSON.parse(init.body);
    return new Response(JSON.stringify({ id: "1" }), { status: 200 });
  };
  const [email] = await deliverInquiry({ ...data, name: "<b>x</b>" }, meta);
  assert.equal(email.status, "sent");
  assert.equal(sent.reply_to, "client@example.com");
  assert.doesNotMatch(sent.html, /<b>x<\/b>/, "user input must be HTML-escaped");

  globalThis.fetch = async () => new Response("{}", { status: 500 });
  const [failed] = await deliverInquiry(data, meta);
  assert.equal(failed.status, "failed");
});

test("network errors and timeouts are caught", async () => {
  process.env.WHATSAPP_TOKEN = "t";
  globalThis.fetch = async () => { throw Object.assign(new Error("timeout"), { name: "TimeoutError" }); };
  const [, wa] = await deliverInquiry(data, meta);
  assert.equal(wa.status, "failed");
  assert.equal(wa.error, "TimeoutError");
});


test("email provider success without a message ID is not reported as sent", async () => {
  process.env.RESEND_API_KEY = "re_test";
  process.env.INQUIRY_EMAIL_TO = "team@example.com";
  process.env.MAIL_FROM = "Website <web@example.com>";
  globalThis.fetch = async () => new Response("{}", { status: 200 });
  const [email] = await deliverInquiry(data, meta);
  assert.equal(email.status, "failed");
  assert.equal(email.error, "missing_provider_message_id");
});

test("shared Vercel sender or empty recipient list is not configured", async () => {
  process.env.RESEND_API_KEY = "re_test";
  process.env.INQUIRY_EMAIL_TO = "team@example.com";
  process.env.INQUIRY_EMAIL_FROM = "Website <web@project.vercel.app>";
  assert.equal(deliveryConfigured().email, false);
  process.env.INQUIRY_EMAIL_FROM = "web@example.com";
  process.env.INQUIRY_EMAIL_TO = " , , ";
  assert.equal(deliveryConfigured().email, false);
});
