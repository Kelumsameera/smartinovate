# AI assistant

A floating chat on the public website answers questions about SmartInnovate in English and Sinhala. It is built to
cost nothing: free tiers first, a cache and a local FAQ to save quota, and WhatsApp when AI is unavailable.

## How a question is answered

```
visitor ──► /api/assistant (server)
             1. Privacy guard ── passwords, card numbers, NIC, invoice/quotation/ticket numbers,
                                 "my invoice/payment/project" … → answered locally, never sent out
                                 emails / phone numbers → redacted to [email] / [phone]
             2. Strong FAQ match (first question) → instant local answer
             3. Answer cache (public, single-turn questions; 7 days) → no API call
             4. Daily limits (global, per signed-in user, per anonymous visitor)
             5. Gemini free tier ──(quota/error)──► Groq free tier
             6. All unavailable → local FAQ answer, or a WhatsApp message
```

- The model only receives the **public company information** in `app/lib/ai/knowledge.js` (services, solutions,
  address, public contact details) and the visitor's redacted messages. It has no access to the database:
  no customers, invoices, projects, tickets, staff or credentials.
- **No paid provider exists in the code.** Failover moves only between the free providers, then to the FAQ.
- A provider that returns 429 (quota) is skipped for its `retry-after` time (default 60 s); one that errors is skipped
  for 30 s; a rejected key for 10 minutes.
- Usage is logged per attempt in `AiUsage` (provider, model, outcome, tokens, latency, error code) **without message
  text**. Visitors are counted by a salted hash of their IP, never the raw IP.

## Setup (free)

1. **Gemini**: create a key in Google AI Studio (<https://aistudio.google.com/apikey>) in a Google Cloud project
   **without a billing account**. Set `GEMINI_API_KEY`.
2. **Groq** (optional fallback): create a key at <https://console.groq.com/keys> on the free plan. Set `GROQ_API_KEY`.
3. Redeploy, open **Admin → AI assistant**, press **Send test question** for each provider.
4. Tick **“I confirm the keys belong to projects without billing”** and save. Until then the assistant uses the
   local FAQ only.
5. Set **Global calls / day** below the provider's current free daily quota (quotas change; check the provider's
   rate-limit page) and adjust per-user / per-guest limits.

Free-tier note: Google may use prompts sent to the free Gemini API to improve its products. That is why only public
information is sent, and why the privacy guard blocks or redacts personal data.

Model names change over time. If a test fails with a 400/404 error, pick a current model name from the provider's
model list and save it in the settings (defaults: `gemini-flash-lite-latest`, `llama-3.1-8b-instant`).

## Private AI (Ollama)

For internal work that involves confidential data, the platform uses **only** a private Ollama server
(`OLLAMA_BASE_URL`), never a cloud provider and never as a fallback for one. Today it powers **“Draft reply with
private AI”** on admin ticket pages (the draft is shown to staff to edit; nothing is sent automatically).

Run Ollama on a server you control, reachable only from the application server (private network or VPN; Ollama has no
authentication of its own). Example: `ollama pull llama3.2`, then set `OLLAMA_BASE_URL=http://<private-ip>:11434`.

## Billing

Nothing in this integration enables billing. Do not add a billing account to the Gemini or Groq projects, and do not
add a paid provider, without the owner's explicit approval.
