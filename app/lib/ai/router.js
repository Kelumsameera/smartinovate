// Provider failover. Pure logic: no database, so it is unit-tested directly.
import { ADAPTERS, ProviderError } from "./providers.js";

// Cloud providers that are allowed for the public assistant. Only free tiers exist here:
// there is deliberately no paid provider, so failover can never reach a paid service.
export const FREE_CLOUD = ["gemini", "groq"];

// In-memory cooldowns after quota/unavailable errors, per provider (per server instance).
const cooldowns = new Map();
export const _resetCooldowns = () => cooldowns.clear();

export function cooldownFor(err, now = Date.now()) {
  if (err.kind === "quota") return now + (err.retryAfter ? err.retryAfter * 1000 : 60_000);
  if (err.kind === "unavailable") return now + 30_000;
  if (err.kind === "config") return now + 10 * 60_000;
  return 0;
}

export function isCoolingDown(name, now = Date.now()) {
  return (cooldowns.get(name) || 0) > now;
}

/**
 * Tries each configured provider in order and returns the first answer.
 * providers: [{ name, model, apiKey?, baseUrl? }]
 * onAttempt(record) is called for every attempt (for usage logging).
 * Returns { ok: true, provider, model, text, inputTokens, outputTokens } or { ok: false, errors }.
 */
export async function runChain(providers, { system, messages, maxTokens, fetchImpl, onAttempt = () => {}, now = () => Date.now() }) {
  const errors = [];
  for (const p of providers) {
    const adapter = ADAPTERS[p.name];
    if (!adapter) continue;
    if (isCoolingDown(p.name, now())) { errors.push({ provider: p.name, kind: "cooldown" }); continue; }
    const started = now();
    try {
      const out = await adapter({ ...p, system, messages, maxTokens, fetchImpl });
      await onAttempt({ provider: p.name, model: p.model, outcome: "ok", latencyMs: now() - started, inputTokens: out.inputTokens, outputTokens: out.outputTokens });
      return { ok: true, provider: p.name, model: p.model, ...out };
    } catch (e) {
      const err = e instanceof ProviderError ? e : new ProviderError("unavailable", e?.message || "error");
      const until = cooldownFor(err, now());
      if (until) cooldowns.set(p.name, until);
      errors.push({ provider: p.name, kind: err.kind, status: err.status });
      await onAttempt({ provider: p.name, model: p.model, outcome: err.kind === "quota" ? "quota" : "error", latencyMs: now() - started, errorCode: `${err.kind}${err.status ? `:${err.status}` : ""}` });
    }
  }
  return { ok: false, errors };
}
