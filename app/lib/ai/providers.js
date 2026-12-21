// AI provider adapters. Pure functions over fetch, so they are unit-testable.
// Each returns { text, inputTokens, outputTokens } or throws ProviderError.

export class ProviderError extends Error {
  /** kind: "quota" (429 / exhausted), "unavailable" (5xx, network, timeout), "config", "blocked", "bad_response" */
  constructor(kind, message, { status, retryAfter } = {}) {
    super(message);
    this.kind = kind;
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

async function call(fetchImpl, url, init, timeoutMs) {
  let res;
  try {
    res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    throw new ProviderError("unavailable", e?.name === "TimeoutError" ? "timeout" : "network error");
  }
  if (res.status === 429) {
    throw new ProviderError("quota", "rate limit or quota exhausted", { status: 429, retryAfter: Number(res.headers?.get?.("retry-after")) || null });
  }
  if (res.status === 401 || res.status === 403) throw new ProviderError("config", "key rejected", { status: res.status });
  if (res.status >= 500) throw new ProviderError("unavailable", `server error ${res.status}`, { status: res.status });
  if (!res.ok) {
    // Gemini reports a bad key as 400 API_KEY_INVALID; treat it like 401 so the provider is paused.
    const body = await res.json().catch(() => null);
    if (/API_KEY_INVALID|invalid api key/i.test(JSON.stringify(body?.error || ""))) throw new ProviderError("config", "key rejected", { status: res.status });
    throw new ProviderError("bad_response", `HTTP ${res.status}`, { status: res.status });
  }
  try {
    return await res.json();
  } catch {
    throw new ProviderError("bad_response", "invalid JSON");
  }
}

/** Google Gemini API (Google AI Studio key). */
export async function gemini({ apiKey, model, system, messages, maxTokens = 400, fetchImpl = fetch, timeoutMs = 15000 }) {
  if (!apiKey) throw new ProviderError("config", "GEMINI_API_KEY not set");
  const data = await call(
    fetchImpl,
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
        generationConfig: { maxOutputTokens: maxTokens, temperature: 0.3 },
      }),
    },
    timeoutMs
  );
  const cand = data?.candidates?.[0];
  if (data?.promptFeedback?.blockReason || cand?.finishReason === "SAFETY") throw new ProviderError("blocked", "response blocked by safety filter");
  const text = (cand?.content?.parts || []).map((p) => p.text || "").join("").trim();
  if (!text) throw new ProviderError("bad_response", "empty answer");
  return { text, inputTokens: data.usageMetadata?.promptTokenCount || 0, outputTokens: data.usageMetadata?.candidatesTokenCount || 0 };
}

/** OpenAI-compatible chat endpoint (Groq, and Ollama's /v1 if preferred). */
async function openAiChat({ url, apiKey, model, system, messages, maxTokens, fetchImpl, timeoutMs }) {
  const data = await call(
    fetchImpl,
    url,
    {
      method: "POST",
      headers: { "content-type": "application/json", ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}) },
      body: JSON.stringify({ model, max_tokens: maxTokens, temperature: 0.3, messages: [{ role: "system", content: system }, ...messages] }),
    },
    timeoutMs
  );
  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new ProviderError("bad_response", "empty answer");
  return { text, inputTokens: data.usage?.prompt_tokens || 0, outputTokens: data.usage?.completion_tokens || 0 };
}

/** Groq Cloud (free tier). */
export async function groq({ apiKey, model, system, messages, maxTokens = 400, fetchImpl = fetch, timeoutMs = 15000 }) {
  if (!apiKey) throw new ProviderError("config", "GROQ_API_KEY not set");
  return openAiChat({ url: "https://api.groq.com/openai/v1/chat/completions", apiKey, model, system, messages, maxTokens, fetchImpl, timeoutMs });
}

/** Ollama on a private server (no data leaves your infrastructure). */
export async function ollama({ baseUrl, model, system, messages, maxTokens = 600, fetchImpl = fetch, timeoutMs = 60000 }) {
  if (!baseUrl) throw new ProviderError("config", "OLLAMA_BASE_URL not set");
  const data = await call(
    fetchImpl,
    `${baseUrl.replace(/\/$/, "")}/api/chat`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model, stream: false, options: { num_predict: maxTokens, temperature: 0.3 }, messages: [{ role: "system", content: system }, ...messages] }),
    },
    timeoutMs
  );
  const text = data?.message?.content?.trim();
  if (!text) throw new ProviderError("bad_response", "empty answer");
  return { text, inputTokens: data.prompt_eval_count || 0, outputTokens: data.eval_count || 0 };
}

export const ADAPTERS = { gemini, groq, ollama };
