import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { redact, isSensitive, guardForCloud } from "../../app/lib/ai/privacy.js";
import { runChain, _resetCooldowns, isCoolingDown, FREE_CLOUD } from "../../app/lib/ai/router.js";
import { gemini, groq, ollama, ProviderError } from "../../app/lib/ai/providers.js";
import { matchFaq, faqAnswer, isSinhala, systemPrompt, FAQ } from "../../app/lib/ai/knowledge.js";

beforeEach(() => _resetCooldowns());

const res = (status, body, headers = {}) => ({ status, ok: status >= 200 && status < 300, headers: new Headers(headers), json: async () => body });
const geminiOk = (text = "Hello from Gemini") => res(200, { candidates: [{ content: { parts: [{ text }] } }], usageMetadata: { promptTokenCount: 12, candidatesTokenCount: 5 } });
const groqOk = (text = "Hello from Groq") => res(200, { choices: [{ message: { content: text } }], usage: { prompt_tokens: 10, completion_tokens: 4 } });
const providers = [{ name: "gemini", model: "g", apiKey: "k1" }, { name: "groq", model: "q", apiKey: "k2" }];
const ask = { system: "sys", messages: [{ role: "user", content: "hi" }] };

/* ---------- privacy ---------- */

test("personal data is redacted before leaving the server", () => {
  const { text, redactions } = redact("Mail me at jane.doe@example.com or call +94 77 123 4567");
  assert.ok(!text.includes("jane.doe"));
  assert.ok(!text.includes("123 4567"));
  assert.deepEqual(redactions.map((r) => r.kind).sort(), ["email", "phone"]);
});

test("prices, years and quantities are not mistaken for phone numbers", () => {
  assert.equal(redact("Budget 250000 LKR for 2026, 3 users").redactions.length, 0);
});

test("confidential content is never allowed to cloud providers", () => {
  for (const q of [
    "my password is hunter2",
    "card 4111 1111 1111 1111 exp 12/29",
    "Why is INV-2026-0003 unpaid?",
    "my NIC is 199012345678",
    "here is the key AIzaSyA1234567890abcdefghij",
    "මගේ මුරපදය වෙනස් කරන්නේ කොහොමද",
    "what is my outstanding balance",
  ]) {
    assert.equal(guardForCloud(q).allowed, false, q);
  }
});

test("ordinary public questions pass, with contact details redacted", () => {
  const g = guardForCloud("Do you build POS systems? I'm at owner@shop.lk");
  assert.equal(g.allowed, true);
  assert.equal(g.redacted, true);
  assert.match(g.text, /\[email\]/);
  assert.equal(isSensitive("Do you build mobile apps?"), false);
});

/* ---------- provider adapters ---------- */

test("gemini adapter sends the key in a header and parses tokens", async () => {
  let seen;
  const out = await gemini({ apiKey: "secret", model: "m", system: "s", messages: [{ role: "user", content: "q" }], fetchImpl: async (url, init) => { seen = { url, init }; return geminiOk(); } });
  assert.equal(out.text, "Hello from Gemini");
  assert.equal(out.inputTokens, 12);
  assert.equal(seen.init.headers["x-goog-api-key"], "secret");
  assert.ok(!seen.url.includes("secret"), "key must not be in the URL");
});

test("429 becomes a quota error with retry-after", async () => {
  await assert.rejects(
    groq({ apiKey: "k", model: "m", system: "s", messages: [], fetchImpl: async () => res(429, {}, { "retry-after": "20" }) }),
    (e) => e instanceof ProviderError && e.kind === "quota" && e.retryAfter === 20
  );
});

test("missing key or base URL is a config error, without a network call", async () => {
  let called = false;
  const f = async () => { called = true; return groqOk(); };
  await assert.rejects(gemini({ model: "m", system: "", messages: [], fetchImpl: f }), (e) => e.kind === "config");
  await assert.rejects(ollama({ model: "m", system: "", messages: [], fetchImpl: f }), (e) => e.kind === "config");
  assert.equal(called, false);
});

/* ---------- failover ---------- */

test("uses the primary provider when it works", async () => {
  const r = await runChain(providers, { ...ask, fetchImpl: async (url) => (url.includes("googleapis") ? geminiOk() : groqOk()) });
  assert.equal(r.provider, "gemini");
});

test("fails over to Groq when Gemini's quota is exhausted, then skips Gemini while cooling down", async () => {
  const calls = [];
  const fetchImpl = async (url) => { calls.push(url.includes("googleapis") ? "gemini" : "groq"); return url.includes("googleapis") ? res(429, {}) : groqOk(); };
  const attempts = [];
  const first = await runChain(providers, { ...ask, fetchImpl, onAttempt: (a) => attempts.push(a) });
  assert.equal(first.provider, "groq");
  assert.deepEqual(attempts.map((a) => `${a.provider}:${a.outcome}`), ["gemini:quota", "groq:ok"]);
  assert.equal(isCoolingDown("gemini"), true);
  calls.length = 0;
  const second = await runChain(providers, { ...ask, fetchImpl });
  assert.equal(second.provider, "groq");
  assert.deepEqual(calls, ["groq"], "Gemini is not called again during its cooldown");
});

test("fails over on network errors and server errors", async () => {
  const r = await runChain(providers, { ...ask, fetchImpl: async (url) => { if (url.includes("googleapis")) throw new TypeError("fetch failed"); return groqOk(); } });
  assert.equal(r.provider, "groq");
  _resetCooldowns();
  const r2 = await runChain(providers, { ...ask, fetchImpl: async (url) => (url.includes("googleapis") ? res(503, {}) : groqOk()) });
  assert.equal(r2.provider, "groq");
});

test("reports failure when every provider is down", async () => {
  const r = await runChain(providers, { ...ask, fetchImpl: async () => res(500, {}) });
  assert.equal(r.ok, false);
  assert.equal(r.errors.length, 2);
});

test("only free cloud providers exist for the public assistant", () => {
  assert.deepEqual(FREE_CLOUD, ["gemini", "groq"]);
});

/* ---------- knowledge and language ---------- */

test("Sinhala is detected and gets Sinhala FAQ answers", () => {
  assert.equal(isSinhala("ඔබ ඉන්නේ කොහෙද?"), true);
  assert.equal(isSinhala("Where are you?"), false);
  const m = matchFaq("ඔබේ ලිපිනය කොහෙද");
  assert.equal(m.entry.id, "location");
  assert.ok(isSinhala(faqAnswer(m.entry, "si")));
});

test("every FAQ entry has both languages and no invented prices", () => {
  for (const f of FAQ) {
    assert.ok(f.en && f.si, f.id);
    assert.ok(!/(rs\.?|lkr|\$)\s?\d/i.test(f.en + f.si), `${f.id} must not quote prices`);
  }
});

test("system prompt forbids invented facts and private data", () => {
  const p = systemPrompt("si");
  assert.match(p, /Never invent prices/);
  assert.match(p, /Sinhala/);
  assert.ok(!/invoice\s+#?\d/i.test(p));
});

test("FAQ scores: one generic keyword is weaker than two", () => {
  assert.equal(matchFaq("Can you integrate a payment gateway into a Shopify store?").score, 0.75);
  assert.ok(matchFaq("what is your phone number and email").score >= 1);
});

test("Gemini's 400 API_KEY_INVALID is a config error", async () => {
  const bad = { status: 400, ok: false, headers: new Headers(), json: async () => ({ error: { status: "INVALID_ARGUMENT", details: [{ reason: "API_KEY_INVALID" }] } }) };
  await assert.rejects(gemini({ apiKey: "x", model: "m", system: "", messages: [], fetchImpl: async () => bad }), (e) => e.kind === "config");
});
