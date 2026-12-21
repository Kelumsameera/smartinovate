import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { mailConfigured } from "@/app/lib/server/mailer";
import { googleConfigured } from "@/auth";
import { googleReviewsConfigured } from "@/app/lib/server/googleReviews";
import { deliveryConfigured } from "@/app/lib/server/delivery";
import { PageHeader, Panel, Pill } from "@/app/components/app/ui";
import { integrationToggleAction } from "@/app/lib/server/actions/admin";

export const metadata = { title: "Integrations" };

// Only whether each variable is set is shown. Secret values never reach the browser.
const set = (...keys) => keys.every((k) => Boolean(process.env[k]));

export default async function Integrations() {
  await requirePage("settings.manage", "/admin/integrations");
  const toggles = await db.integrationSetting.findMany();
  const on = (k, d = true) => toggles.find((t) => t.key === k)?.enabled ?? d;
  const ch = deliveryConfigured();
  const gtm = process.env.NEXT_PUBLIC_GTM_ID === undefined ? "GTM-KLKSJJRF (default)" : process.env.NEXT_PUBLIC_GTM_ID || "Disabled";
  const rows = [
    { name: "Google sign-in (OAuth)", ok: googleConfigured(), vars: ["AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET"], note: "New Google users become customers. Google never grants staff access." },
    { name: "Session secret", ok: set("AUTH_SECRET"), vars: ["AUTH_SECRET"], note: "Signs session cookies. Required." },
    { name: "Database", ok: set("DATABASE_URL"), vars: ["DATABASE_URL"] },
    { name: "Transactional email (Resend)", ok: mailConfigured(), vars: ["RESEND_API_KEY", "MAIL_FROM"], note: "Verification, password reset and notification emails." },
    { name: "Inquiry email delivery", ok: ch.email, vars: ["RESEND_API_KEY", "INQUIRY_EMAIL_TO", "INQUIRY_EMAIL_FROM"] },
    { name: "WhatsApp lead alerts", ok: ch.whatsapp, vars: ["WHATSAPP_TOKEN", "WHATSAPP_TEMPLATE"] },
    { name: "WhatsApp notifications", ok: set("WHATSAPP_TOKEN", "WHATSAPP_NOTIFY_TEMPLATE", "WHATSAPP_PHONE_NUMBER_ID"), vars: ["WHATSAPP_NOTIFY_TEMPLATE"], toggle: "whatsapp_notifications", note: "Needs an approved template with one body parameter." },
    { name: "Google reviews (Places API)", ok: googleReviewsConfigured(), vars: ["GOOGLE_PLACES_API_KEY", "GOOGLE_PLACE_ID"], toggle: "google_reviews" },
    { name: "Google Tag Manager / GA4 / Ads", ok: Boolean(gtm && gtm !== "Disabled"), vars: ["NEXT_PUBLIC_GTM_ID"], note: `Container: ${gtm}. GA4 and Google Ads tags are configured inside GTM, with Consent Mode.` },
    { name: "Notification queue scheduler", ok: set("CRON_SECRET"), vars: ["CRON_SECRET"], note: "Call /api/cron/notifications every few minutes for retries." },
    { name: "File storage", ok: true, vars: ["STORAGE_DIR"], note: `Local driver at ${process.env.STORAGE_DIR ? "STORAGE_DIR" : "./storage"}. Use persistent storage in production.` },
    { name: "Online payments (PayHere)", ok: false, vars: ["PAYHERE_MERCHANT_ID", "PAYHERE_MERCHANT_SECRET"], note: "Not enabled. Payments are recorded manually until the provider, callbacks and webhook verification are set up and tested." },
  ];
  return (
    <>
      <PageHeader title="Integrations" description="Status only. Secret values are kept in environment variables and are never shown here." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Integrations" }]} />
      <div className="grid gap-4 lg:grid-cols-2">
        {rows.map((r) => (
          <Panel key={r.name}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">{r.name}</h2>
                {r.note && <p className="mt-1 text-sm text-slate-500">{r.note}</p>}
                <p className="mt-2 text-xs text-slate-500">Variables: {r.vars.map((v) => <code key={v} className="mr-1 rounded bg-black/5 px-1 dark:bg-white/10">{v}</code>)}</p>
              </div>
              <Pill tone={r.ok ? "green" : "gray"}>{r.ok ? "Configured" : "Not configured"}</Pill>
            </div>
            {r.toggle && r.ok && (
              <form action={integrationToggleAction} className="mt-3 flex items-center gap-2 text-sm">
                <input type="hidden" name="key" value={r.toggle} />
                <label className="flex items-center gap-2"><input type="checkbox" name="enabled" defaultChecked={on(r.toggle)} className="size-4 accent-brand-blue" />Enabled</label>
                <button className="btn btn-sm btn-secondary">Save</button>
              </form>
            )}
          </Panel>
        ))}
      </div>
    </>
  );
}
