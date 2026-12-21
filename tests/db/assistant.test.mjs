import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db } from "../../app/lib/server/db.js";
import { askAssistant, subjectFor } from "../../app/lib/server/assistant.js";
import { _resetCooldowns } from "../../app/lib/ai/router.js";

const tag = randomUUID().slice(0, 8);
const ip = (n) => `203.0.113.${n}-${tag}`; // documentation range, unique per run
let saved;

const geminiOk = (text) => ({ status: 200, ok: true, headers: new Headers(), json: async () => ({ candidates: [{ content: { parts: [{ text }] } }], usageMetadata: { promptTokenCount: 50, candidatesTokenCount: 20 } }) });
const groqOk = (text) => ({ status: 200, ok: true, headers: new Headers(), json: async () => ({ choices: [{ message: { content: text } }], usage: { prompt_tokens: 40, completion_tokens: 15 } }) });
const quota = () => ({ status: 429, ok: false, headers: new Headers(), json: async () => ({}) });

/** Records every outgoing request body so tests can prove what left the server. */
function recorder(handler) {
  const sent = [];
  const fetchImpl = async (url, init) => { sent.push({ url, body: String(init?.body || "") }); return handler(url); };
  return { sent, fetchImpl };
}

async function settings(cfg) {
  await db.integrationSetting.upsert({ where: { key: "ai_assistant" }, create: { key: "ai_assistant", enabled: true, config: cfg }, update: { config: cfg } });
}

before(async () => {
  saved = await db.integrationSetting.findUnique({ where: { key: "ai_assistant" } });
  process.env.GEMINI_API_KEY = "test-gemini";
  process.env.GROQ_API_KEY = "test-groq";
});

beforeEach(async () => {
  _resetCooldowns();
  await db.aiCache.deleteMany({});
  await settings({ enabled: true, freeTierConfirmed: true, order: ["gemini", "groq"], globalDaily: 1000, userDaily: 3, guestDaily: 2, cacheDays: 7 });
});

after(async () => {
  await db.aiUsage.deleteMany({ where: { subject: { in: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => subjectFor(null, ip(n))) } } });
  await db.aiCache.deleteMany({});
  if (saved) await db.integrationSetting.update({ where: { key: "ai_assistant" }, data: { enabled: saved.enabled, config: saved.config } });
  else await db.integrationSetting.deleteMany({ where: { key: "ai_assistant" } });
  await db.$disconnect();
});

test("cloud AI stays off until the owner confirms free-tier keys", async () => {
  await settings({ enabled: true, freeTierConfirmed: false });
  const { sent, fetchImpl } = recorder(() => geminiOk("should not happen"));
  const r = await askAssistant({ message: "Can you integrate a payment gateway into a Shopify store?", ip: ip(1), fetchImpl });
  assert.equal(sent.length, 0);
  assert.ok(["faq", "offline"].includes(r.source));
});

test("answers with Gemini and caches the public answer", async () => {
  const { sent, fetchImpl } = recorder(() => geminiOk("Yes, we build Shopify integrations."));
  const q = "Can you integrate a payment gateway into a Shopify store?";
  const a = await askAssistant({ message: q, ip: ip(2), fetchImpl });
  assert.equal(a.source, "ai");
  const b = await askAssistant({ message: q.toUpperCase() + "!!", ip: ip(2), fetchImpl });
  assert.equal(b.source, "cache");
  assert.equal(sent.length, 1, "second identical question is served from cache");
  const usage = await db.aiUsage.findFirst({ where: { subject: subjectFor(null, ip(2)), provider: "gemini" } });
  assert.equal(usage.inputTokens, 50);
  assert.equal(usage.outputTokens, 20);
});

test("switches to Groq when Gemini's quota is exhausted and logs the error", async () => {
  const { sent, fetchImpl } = recorder((url) => (url.includes("googleapis") ? quota() : groqOk("Groq answer")));
  const r = await askAssistant({ message: "Do you develop Flutter apps for tablets?", ip: ip(3), fetchImpl });
  assert.equal(r.source, "ai");
  assert.equal(r.answer, "Groq answer");
  assert.equal(sent.length, 2);
  const rows = await db.aiUsage.findMany({ where: { subject: subjectFor(null, ip(3)) }, orderBy: { createdAt: "asc" } });
  assert.deepEqual(rows.map((r) => `${r.provider}:${r.outcome}`), ["gemini:quota", "groq:ok"]);
});

test("falls back to the local FAQ and WhatsApp when every provider fails", async () => {
  const { fetchImpl } = recorder(() => ({ status: 503, ok: false, headers: new Headers(), json: async () => ({}) }));
  const faq = await askAssistant({ message: "how much does a website cost", history: [{ role: "user", content: "hi" }], ip: ip(4), fetchImpl });
  assert.equal(faq.source, "faq");
  _resetCooldowns();
  const off = await askAssistant({ message: "Tell me about quantum computing roadmaps", ip: ip(4), fetchImpl });
  assert.equal(off.source, "offline");
  assert.match(off.answer, /WhatsApp/);
});

test("confidential questions never reach a provider", async () => {
  const { sent, fetchImpl } = recorder(() => geminiOk("x"));
  for (const message of ["Why is INV-2026-0042 still unpaid?", "my password is Secret123", "card 4111 1111 1111 1111"]) {
    const r = await askAssistant({ message, ip: ip(5), fetchImpl });
    assert.equal(r.source, "privacy");
  }
  assert.equal(sent.length, 0);
});

test("contact details in a question and in history are redacted before sending", async () => {
  const { sent, fetchImpl } = recorder(() => geminiOk("ok"));
  await askAssistant({
    message: "Can you call me back about an ERP? I'm on 077 123 4567",
    history: [{ role: "user", content: "I'm Nimal, nimal@example.lk" }, { role: "assistant", content: "Hello!" }, { role: "user", content: "my password is abc12345" }],
    ip: ip(6),
    fetchImpl,
  });
  const body = sent[0].body;
  assert.ok(!body.includes("nimal@example.lk"));
  assert.ok(!body.includes("123 4567"));
  assert.ok(!body.includes("abc12345"), "sensitive history messages are dropped");
  assert.ok(!body.includes("test-gemini"), "API key is not in the body");
});

test("per-visitor daily limit stops AI calls and offers WhatsApp", async () => {
  const { sent, fetchImpl } = recorder(() => geminiOk("answer"));
  const out = [];
  for (const n of [1, 2, 3]) out.push(await askAssistant({ message: `Unique question number ${n} about Kubernetes hosting?`, ip: ip(7), fetchImpl }));
  assert.deepEqual(out.map((o) => o.source), ["ai", "ai", "limit"]);
  assert.equal(sent.length, 2);
  assert.match(out[2].answer, /WhatsApp/);
});

test("global daily limit applies to everyone", async () => {
  const day = new Date().toISOString().slice(0, 10);
  const used = await db.aiUsage.count({ where: { day, provider: { in: ["gemini", "groq"] } } });
  await settings({ enabled: true, freeTierConfirmed: true, order: ["gemini"], globalDaily: used, userDaily: 50, guestDaily: 50 });
  const { sent, fetchImpl } = recorder(() => geminiOk("answer"));
  const r = await askAssistant({ message: "Do you offer penetration testing for factories?", ip: ip(8), fetchImpl });
  assert.equal(r.source, "limit");
  assert.equal(sent.length, 0);
});

test("Sinhala questions get Sinhala instructions", async () => {
  const { sent, fetchImpl } = recorder(() => geminiOk("ඔව්"));
  const r = await askAssistant({ message: "ඔබලා Flutter යෙදුම් හදනවද කියලා දැනගන්න කැමතියි?", ip: ip(1), fetchImpl });
  assert.equal(r.lang, "si");
  assert.match(sent[0].body, /Reply in Sinhala/);
});
