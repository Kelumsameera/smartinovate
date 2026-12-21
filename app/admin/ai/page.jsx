import { requirePage } from "@/app/lib/server/session";
import { aiSettings, providerStatus, usageReport } from "@/app/lib/server/assistant";
import { PageHeader, Panel, Pill, Field, Stat, fmtDateTime } from "@/app/components/app/ui";
import ActionForm, { ConfirmButton } from "@/app/components/app/ActionForm";
import { saveAiSettingsAction, clearAiCacheAction, testAiProviderAction } from "@/app/lib/server/actions/admin";
import { Bot, Database, AlertTriangle, Coins } from "lucide-react";

export const metadata = { title: "AI assistant" };

const PROVIDERS = [
  { key: "gemini", name: "Google Gemini (free tier)", vars: "GEMINI_API_KEY", role: "Primary — public questions only" },
  { key: "groq", name: "Groq (free tier)", vars: "GROQ_API_KEY", role: "Fallback — public questions only" },
  { key: "ollama", name: "Ollama (private server)", vars: "OLLAMA_BASE_URL", role: "Internal only: ticket reply drafts. Never used for the public chat." },
];

export default async function AiAdmin() {
  await requirePage("settings.manage", "/admin/ai");
  const [s, status, report] = await Promise.all([aiSettings(), Promise.resolve(providerStatus()), usageReport(7)]);
  const sum = (pred, f = "_count") => report.byProvider.filter(pred).reduce((n, r) => n + (f === "_count" ? r._count : (r._sum[f] || 0)), 0);
  const cloud = (r) => ["gemini", "groq"].includes(r.provider);
  const cloudActive = s.enabled && s.freeTierConfirmed && (status.gemini.configured || status.groq.configured);
  return (
    <>
      <PageHeader title="AI assistant" description="Free-tier first. API keys stay on the server; only public company information is sent to cloud providers." crumbs={[{ label: "Admin", href: "/admin" }, { label: "AI assistant" }]}
        actions={<Pill tone={cloudActive ? "green" : "amber"}>{cloudActive ? "AI answers on" : "Local FAQ only"}</Pill>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="AI answers (7 days)" value={sum((r) => cloud(r) && r.outcome === "ok")} icon={Bot} tone="violet" />
        <Stat label="Tokens in / out" value={`${sum(cloud, "inputTokens")} / ${sum(cloud, "outputTokens")}`} icon={Coins} tone="amber" />
        <Stat label="Served without AI" value={sum((r) => ["cache", "faq"].includes(r.provider))} hint={`${report.cache.entries} cached answers, ${report.cache.hits} hits`} icon={Database} tone="green" />
        <Stat label="Provider errors" value={sum((r) => ["error", "quota"].includes(r.outcome) && r.provider !== "none")} hint={`${sum((r) => r.outcome === "blocked")} blocked for privacy · ${sum((r) => r.outcome === "limited")} limited`} icon={AlertTriangle} tone="red" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Providers">
          <ul className="space-y-4">
            {PROVIDERS.map((p) => (
              <li key={p.key} className="rounded-2xl border border-black/5 p-4 dark:border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{p.name}</p>
                  <span className="flex gap-1.5">
                    <Pill tone={status[p.key].configured ? "green" : "gray"}>{status[p.key].configured ? "Key set" : "Not configured"}</Pill>
                    {status[p.key].cooling && <Pill tone="amber">Cooling down</Pill>}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{p.role} · <code>{p.vars}</code></p>
                {status[p.key].configured && (
                  <ActionForm action={testAiProviderAction} submit="Send test question" submitClass="btn btn-sm btn-secondary" className="mt-3 space-y-2">
                    <input type="hidden" name="provider" value={p.key} />
                  </ActionForm>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-slate-500">No paid provider is built in, so failover can only move between free tiers and then to the local FAQ and WhatsApp. Use API keys from Google AI Studio / Groq projects <strong>without billing enabled</strong>; with billing off, exhausting the free quota returns an error instead of a charge.</p>
        </Panel>

        <Panel title="Settings">
          <ActionForm action={saveAiSettingsAction} submit="Save settings">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="enabled" defaultChecked={s.enabled} className="size-4 accent-brand-blue" />Assistant enabled (when off, visitors get local FAQ answers and WhatsApp)</label>
            <label className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm dark:bg-amber-500/10"><input type="checkbox" name="freeTierConfirmed" defaultChecked={s.freeTierConfirmed} className="mt-0.5 size-4 accent-brand-blue" /><span>I confirm the Gemini/Groq keys belong to projects <strong>without billing</strong> (free tier only). Cloud AI stays off until this is ticked.</span></label>
            <Field label="Provider order" name="order" defaultValue={s.order.join("-") || "gemini-groq"} options={[{ value: "gemini-groq", label: "Gemini, then Groq" }, { value: "groq-gemini", label: "Groq, then Gemini" }, { value: "gemini", label: "Gemini only" }, { value: "groq", label: "Groq only" }]} />
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Gemini model" name="geminiModel" defaultValue={s.geminiModel} required />
              <Field label="Groq model" name="groqModel" defaultValue={s.groqModel} required />
              <Field label="Ollama model" name="ollamaModel" defaultValue={s.ollamaModel} required />
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <Field label="Global calls / day" name="globalDaily" type="number" min={0} defaultValue={s.globalDaily} />
              <Field label="Per user / day" name="userDaily" type="number" min={0} defaultValue={s.userDaily} />
              <Field label="Per guest / day" name="guestDaily" type="number" min={0} defaultValue={s.guestDaily} />
              <Field label="Cache days" name="cacheDays" type="number" min={0} defaultValue={s.cacheDays} />
            </div>
            <p className="text-xs text-slate-500">Set the global limit below the provider's free daily quota. Model names change over time; check the provider's model list if a test fails with 404.</p>
          </ActionForm>
          <form action={clearAiCacheAction} className="mt-4"><ConfirmButton message="Delete all cached AI answers?">Clear answer cache</ConfirmButton></form>
        </Panel>
      </div>

      <Panel title="Recent provider errors" className="mt-6">
        {report.errors.length ? (
          <ul className="space-y-1.5 text-sm">{report.errors.map((e, i) => <li key={i} className="flex justify-between gap-3"><span>{e.provider} {e.model ? `(${e.model})` : ""} · <code>{e.errorCode}</code></span><span className="text-xs text-slate-500">{fmtDateTime(e.createdAt)}</span></li>)}</ul>
        ) : <p className="text-sm text-slate-500">No errors in the last 7 days.</p>}
      </Panel>
    </>
  );
}
