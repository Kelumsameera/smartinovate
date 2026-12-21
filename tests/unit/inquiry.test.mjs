import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { validateInquiry, inquiryToText } from "../../app/lib/inquiry.js";
import { handleInquiry } from "../../app/lib/server/inquiryHandler.js";
import { _resetRateLimit } from "../../app/lib/server/rateLimit.js";

const valid = {
  name: "Test Client",
  email: "client@example.com",
  phone: "+94 77 123 4567",
  company: "Example Ltd",
  service: "Website Development",
  description: "We need a new company website with an inquiry form.",
  budget: "Not sure yet",
  timeline: "1–3 months",
  consent: true,
};

function req(body, { headers = {}, ip = "203.0.113.1" } = {}) {
  return new Request("http://localhost:3000/api/inquiry", {
    method: "POST",
    headers: { "content-type": "application/json", host: "localhost:3000", "x-forwarded-for": ip, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const sentBoth = async () => [{ channel: "email", status: "sent" }, { channel: "whatsapp", status: "sent" }];
const bothConfigured = () => ({ email: true, whatsapp: true });

beforeEach(() => _resetRateLimit());

/* ---------- validation ---------- */

test("valid inquiry passes validation", () => {
  const { errors } = validateInquiry(valid);
  assert.deepEqual(errors, {});
});

test("required fields are reported", () => {
  const { errors } = validateInquiry({});
  for (const f of ["name", "email", "service", "description", "consent"]) assert.ok(errors[f], `expected error for ${f}`);
  assert.equal(errors.phone, undefined, "phone is optional");
});

test("invalid email, phone and short description are rejected", () => {
  const { errors } = validateInquiry({ ...valid, email: "not-an-email", phone: "abc", description: "too short" });
  assert.ok(errors.email);
  assert.ok(errors.phone);
  assert.ok(errors.description);
});

test("unknown budget and timeline values are rejected", () => {
  const { errors } = validateInquiry({ ...valid, budget: "1 billion", timeline: "yesterday" });
  assert.ok(errors.budget);
  assert.ok(errors.timeline);
});

test("legacy `message` field maps to description", () => {
  const { data, errors } = validateInquiry({ ...valid, description: undefined, message: "A long enough legacy message body." });
  assert.equal(errors.description, undefined);
  assert.equal(data.description, "A long enough legacy message body.");
});

test("control characters are stripped", () => {
  const { data } = validateInquiry({ ...valid, name: "Test\u0000 Client\u0007" });
  assert.equal(data.name, "Test Client");
});

test("WhatsApp fallback text contains the details but skips empty optional fields", () => {
  const text = inquiryToText({ ...valid, company: "", budget: "" });
  assert.match(text, /Name: Test Client/);
  assert.doesNotMatch(text, /Company:/);
  assert.doesNotMatch(text, /Budget:/);
});

/* ---------- API handler ---------- */

test("returns 200 only when a channel delivered", async () => {
  const res = await handleInquiry(req(valid), { deliver: sentBoth, configured: bothConfigured });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.deepEqual(body.delivered, ["email", "whatsapp"]);
});

test("returns 503 when no delivery channel is configured", async () => {
  let called = false;
  const res = await handleInquiry(req(valid), {
    deliver: async () => { called = true; return []; },
    configured: () => ({ email: false, whatsapp: false }),
  });
  assert.equal(res.status, 503);
  assert.equal((await res.json()).code, "DELIVERY_UNAVAILABLE");
  assert.equal(called, false);
});

test("returns 502 when every configured channel fails", async () => {
  const res = await handleInquiry(req(valid), {
    deliver: async () => [{ channel: "email", status: "failed" }, { channel: "whatsapp", status: "failed", httpStatus: 401 }],
    configured: bothConfigured,
  });
  assert.equal(res.status, 502);
  assert.equal((await res.json()).code, "DELIVERY_FAILED");
});

test("partial success still counts as accepted", async () => {
  const res = await handleInquiry(req(valid), {
    deliver: async () => [{ channel: "email", status: "sent" }, { channel: "whatsapp", status: "failed" }],
    configured: bothConfigured,
  });
  assert.equal(res.status, 200);
  assert.deepEqual((await res.json()).delivered, ["email"]);
});

test("returns 422 with field errors for invalid input", async () => {
  const res = await handleInquiry(req({ ...valid, email: "bad" }), { deliver: sentBoth, configured: bothConfigured });
  assert.equal(res.status, 422);
  const body = await res.json();
  assert.equal(body.code, "VALIDATION");
  assert.ok(body.errors.email);
});

test("rejects services that are not on the list", async () => {
  const res = await handleInquiry(req({ ...valid, service: "<script>" }), { deliver: sentBoth, configured: bothConfigured });
  assert.equal(res.status, 422);
});

test("rejects malformed JSON and non-JSON content", async () => {
  assert.equal((await handleInquiry(req("{oops"), { deliver: sentBoth, configured: bothConfigured })).status, 400);
  const form = new Request("http://localhost:3000/api/inquiry", { method: "POST", headers: { "content-type": "text/plain", host: "localhost:3000" }, body: "x" });
  assert.equal((await handleInquiry(form, { deliver: sentBoth, configured: bothConfigured })).status, 415);
});

test("rejects cross-origin browser submissions", async () => {
  const res = await handleInquiry(req(valid, { headers: { origin: "https://evil.example" } }), { deliver: sentBoth, configured: bothConfigured });
  assert.equal(res.status, 403);
});

test("honeypot and too-fast submissions are silently dropped", async () => {
  let calls = 0;
  const deliver = async () => { calls++; return [{ channel: "email", status: "sent" }]; };
  const r1 = await handleInquiry(req({ ...valid, website: "http://spam" }), { deliver, configured: bothConfigured });
  const r2 = await handleInquiry(req({ ...valid, startedAt: Date.now() }), { deliver, configured: bothConfigured, }, );
  assert.equal(r1.status, 200);
  assert.equal(r2.status, 200);
  assert.equal(calls, 0);
});

test("rate limits repeated submissions from one IP", async () => {
  const statuses = [];
  for (let i = 0; i < 7; i++) {
    const res = await handleInquiry(req(valid, { ip: "198.51.100.9" }), { deliver: sentBoth, configured: bothConfigured });
    statuses.push(res.status);
  }
  assert.deepEqual(statuses.slice(0, 5), [200, 200, 200, 200, 200]);
  assert.equal(statuses[5], 429);
});
