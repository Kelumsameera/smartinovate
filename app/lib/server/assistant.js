import "server-only";
import { createHash } from "node:crypto";
import { db } from "./db";
import { runChain, FREE_CLOUD, isCoolingDown } from "../ai/router.js";
import { guardForCloud } from "../ai/privacy.js";
import { systemPrompt, matchFaq, faqAnswer, isSinhala, SENSITIVE_REPLY, OFFLINE_REPLY, LIMIT_REPLY } from "../ai/knowledge.js";

/* ------------------------------ Settings ------------------------------ */

export const AI_DEFAULTS = {
  enabled: true,
  // Order of free cloud providers for the public assistant.
  order: ["gemini", "groq"],
  geminiModel: process.env.GEMINI_MODEL || "gemini-flash-lite-latest",
  groqModel: process.env.GROQ_MODEL || "llama-3.1-8b-instant",
  ollamaModel: process.env.OLLAMA_MODEL || "llama3.2",
  // Owner's confirmation that the keys belong to projects WITHOUT billing (free tier only).
  freeTierConfirmed: false,
  globalDaily: 400, // provider calls per day, all users
  userDaily: 25, // successful AI answers per signed-in user per day
  guestDaily: 12, // per anonymous visitor (hashed IP) per day
  cacheDays: 7,
};

export async function aiSettings() {
  let cfg = {};
  try {
    cfg = (await db.integrationSetting.findUnique({ where: { key: "ai_assistant" } }))?.config || {};
  } catch { /* no database: defaults */ }
  const s = { ...AI_DEFAULTS, ...cfg };
  s.order = (Array.isArray(s.order) ? s.order : AI_DEFAULTS.order).filter((p) => FREE_CLOUD.includes(p));
  return s;
}

export function providerStatus() {
  return {
    gemini: { configured: Boolean(process.env.GEMINI_API_KEY), cooling: isCoolingDown("gemini") },
    groq: { configured: Boolean(process.env.GROQ_API_KEY), cooling: isCoolingDown("groq") },
    ollama: { configured: Boolean(process.env.OLLAMA_BASE_URL), cooling: isCoolingDown("ollama") },
  };
}

/** Cloud providers usable for PUBLIC questions. Never includes Ollama or any paid provider. */
function cloudChain(s) {
  if (!s.enabled || !s.freeTierConfirmed) return [];
  const map = {
    gemini: process.env.GEMINI_API_KEY && { name: "gemini", model: s.geminiModel, apiKey: process.env.GEMINI_API_KEY },
    groq: process.env.GROQ_API_KEY && { name: "groq", model: s.groqModel, apiKey: process.env.GROQ_API_KEY },
  };
  return s.order.map((n) => map[n]).filter(Boolean);
}

/* ------------------------------ Usage and limits ------------------------------ */

const today = () => new Date().toISOString().slice(0, 10);
export const subjectFor = (userId, ip) => (userId ? `u:${userId}` : `ip:${createHash("sha256").update(`${ip}|${process.env.AUTH_SECRET || ""}`).digest("hex").slice(0, 16)}`);

async function log(subject, rec, lang) {
  try {
    await db.aiUsage.create({ data: { day: today(), subject, lang, provider: rec.provider, model: rec.model || null, outcome: rec.outcome, inputTokens: rec.inputTokens || 0, outputTokens: rec.outputTokens || 0, latencyMs: rec.latencyMs || 0, errorCode: rec.errorCode || null } });
  } catch (e) {
    console.warn("[assistant] usage log failed", e?.code || e?.name);
  }
}

async function limitsReached(subject, isUser, s) {
  const day = today();
  const [global, mine] = await Promise.all([
    db.aiUsage.count({ where: { day, provider: { in: FREE_CLOUD } } }),
    db.aiUsage.count({ where: { day, subject, provider: { in: FREE_CLOUD }, outcome: "ok" } }),
  ]);
  if (global >= s.globalDaily) return "global";
  if (mine >= (isUser ? s.userDaily : s.guestDaily)) return "user";
  return null;
}

/* ------------------------------ Cache ------------------------------ */

const normalise = (q) => q.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
const cacheKey = (q, lang) => createHash("sha256").update(`${lang}|${normalise(q)}`).digest("hex");

async function cacheGet(key) {
  const row = await db.aiCache.findUnique({ where: { key } }).catch(() => null);
  if (!row || row.expiresAt < new Date()) return null;
  await db.aiCache.update({ where: { key }, data: { hits: { increment: 1 } } }).catch(() => {});
  return row.answer;
}

/* ------------------------------ Public assistant ------------------------------ */

const MAX_HISTORY = 6, MAX_CHARS = 800;

/**
 * Answers a visitor's question. `history` is [{role:"user"|"assistant", content}] (client-held).
 * Returns { answer, source, lang } where source is ai|cache|faq|privacy|limit|offline.
 */
export async function askAssistant({ message, history = [], userId = null, ip = "unknown", fetchImpl = fetch }) {
  const text = String(message || "").slice(0, MAX_CHARS).trim();
  const lang = isSinhala(text) ? "si" : "en";
  const subject = subjectFor(userId, ip);
  const s = await aiSettings();

  // 1. Privacy: confidential questions are answered locally and never leave the server.
  const guard = guardForCloud(text);
  if (!guard.allowed) {
    await log(subject, { provider: "none", outcome: "blocked", errorCode: guard.reason }, lang);
    return { answer: SENSITIVE_REPLY[lang], source: "privacy", lang };
  }

  // 2. Strong FAQ match on a first question: instant local answer, no API call.
  const faq = matchFaq(text);
  // Two keyword hits, or one hit in a short question ("phone number?"), count as a strong match.
  const words = text.split(/\s+/).filter(Boolean).length;
  const strong = faq && (faq.score >= 1 || (faq.score >= 0.75 && words <= 6));
  if (strong && !history.length) {
    await log(subject, { provider: "faq", outcome: "ok" }, lang);
    return { answer: faqAnswer(faq.entry, lang), source: "faq", lang };
  }

  // 3. Cache: single-turn public questions without redactions.
  const cacheable = !history.length && !guard.redacted;
  const key = cacheKey(text, lang);
  if (cacheable) {
    const hit = await cacheGet(key);
    if (hit) {
      await log(subject, { provider: "cache", outcome: "ok" }, lang);
      return { answer: hit, source: "cache", lang };
    }
  }

  // 4. Limits.
  const chain = cloudChain(s);
  if (chain.length) {
    const limited = await limitsReached(subject, Boolean(userId), s).catch(() => null);
    if (limited) {
      await log(subject, { provider: "none", outcome: "limited", errorCode: limited }, lang);
      return { answer: faq ? faqAnswer(faq.entry, lang) + "\n\n" + LIMIT_REPLY[lang] : LIMIT_REPLY[lang], source: "limit", lang };
    }

    // 5. Free cloud providers, in order, with automatic failover. Every history message is re-checked.
    const safeHistory = history
      .slice(-MAX_HISTORY)
      .filter((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
      .map((m) => ({ role: m.role, content: m.role === "user" ? guardForCloud(m.content.slice(0, MAX_CHARS)) : { allowed: true, text: m.content.slice(0, MAX_CHARS) } }))
      .filter((m) => m.content.allowed)
      .map((m) => ({ role: m.role, content: m.content.text }));
    const result = await runChain(chain, {
      system: systemPrompt(lang),
      messages: [...safeHistory, { role: "user", content: guard.text }],
      maxTokens: 400,
      fetchImpl,
      onAttempt: (rec) => log(subject, rec, lang),
    });
    if (result.ok) {
      if (cacheable && result.text.length < 2000) {
        await db.aiCache.upsert({
          where: { key },
          create: { key, question: normalise(text).slice(0, 300), answer: result.text, provider: result.provider, expiresAt: new Date(Date.now() + s.cacheDays * 86400000) },
          update: { answer: result.text, provider: result.provider, expiresAt: new Date(Date.now() + s.cacheDays * 86400000) },
        }).catch(() => {});
      }
      return { answer: result.text, source: "ai", lang, provider: result.provider };
    }
  }

  // 6. Everything unavailable: local FAQ, then WhatsApp.
  await log(subject, { provider: "none", outcome: "error", errorCode: chain.length ? "all_failed" : "not_configured" }, lang);
  if (faq) return { answer: faqAnswer(faq.entry, lang), source: "faq", lang };
  return { answer: OFFLINE_REPLY[lang], source: "offline", lang };
}

/* ------------------------------ Private AI (Ollama) ------------------------------ */

/**
 * For internal, possibly confidential work (e.g. drafting a ticket reply). Runs ONLY on the
 * private Ollama server; it never falls back to a cloud provider.
 */
export async function askPrivate({ system, prompt, maxTokens = 600, fetchImpl = fetch, actorId = null }) {
  if (!process.env.OLLAMA_BASE_URL) return { ok: false, message: "Private AI is not configured (OLLAMA_BASE_URL)." };
  const s = await aiSettings();
  const result = await runChain([{ name: "ollama", model: s.ollamaModel, baseUrl: process.env.OLLAMA_BASE_URL }], {
    system,
    messages: [{ role: "user", content: prompt }],
    maxTokens,
    fetchImpl,
    onAttempt: (rec) => log(actorId ? `u:${actorId}` : "internal", rec, null),
  });
  return result.ok ? { ok: true, text: result.text } : { ok: false, message: "The private AI server did not respond." };
}

/* ------------------------------ Reporting ------------------------------ */

export async function usageReport(days = 7) {
  const since = new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10);
  const [byProvider, byDay, errors, cache] = await Promise.all([
    db.aiUsage.groupBy({ by: ["provider", "outcome"], where: { day: { gte: since } }, _count: true, _sum: { inputTokens: true, outputTokens: true } }),
    db.aiUsage.groupBy({ by: ["day"], where: { day: { gte: since }, provider: { in: FREE_CLOUD } }, _count: true, orderBy: { day: "asc" } }),
    db.aiUsage.findMany({ where: { day: { gte: since }, outcome: { in: ["error", "quota"] } }, orderBy: { createdAt: "desc" }, take: 20, select: { createdAt: true, provider: true, model: true, outcome: true, errorCode: true } }),
    db.aiCache.aggregate({ _count: true, _sum: { hits: true } }),
  ]);
  return { since, byProvider, byDay, errors, cache: { entries: cache._count, hits: cache._sum.hits || 0 } };
}
