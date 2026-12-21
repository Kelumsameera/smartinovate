import { db } from "@/app/lib/server/db";
import { PageHeader, Panel, Field } from "./ui";
import ActionForm from "./ActionForm";
import { updateProfileAction, savePreferencesAction, signOutEverywhereAction } from "@/app/lib/server/actions/portal";
import { NOTIFICATION_EVENTS, EVENT_LABELS } from "@/app/lib/server/notify-events";

export async function ProfilePage({ user, area }) {
  const [u, c, e] = await Promise.all([db.user.findUnique({ where: { id: user.id } }), db.customer.findUnique({ where: { userId: user.id } }), db.employee.findUnique({ where: { userId: user.id } })]);
  const google = await db.account.findFirst({ where: { userId: user.id, provider: "google" } });
  return (
    <>
      <PageHeader title="Profile" crumbs={[{ label: area === "admin" ? "Admin" : "Portal", href: `/${area}` }, { label: "Profile" }]} />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Your details">
          <ActionForm action={updateProfileAction}>
            <Field label="Full name" name="name" defaultValue={u.name} required maxLength={80} />
            <Field label="Email" name="email_ro" defaultValue={u.email} disabled hint="Contact SmartInnovate to change your sign-in email." />
            <Field label="Phone" name="phone" defaultValue={c?.phone || e?.phone} maxLength={30} />
            {c && <Field label="Company" name="companyName" defaultValue={c.companyName} maxLength={120} />}
            {c && <Field label="Address" name="address" defaultValue={c.address} rows={2} maxLength={300} />}
          </ActionForm>
        </Panel>
        <Panel title="Sign-in methods">
          <ul className="space-y-2 text-sm">
            <li className="flex justify-between"><span>Google</span><span className="font-semibold">{google ? "Connected" : "Not connected"}</span></li>
            <li className="flex justify-between"><span>Email and password</span><span className="font-semibold">{u.passwordHash ? "Set" : "Not set"}</span></li>
          </ul>
          {google && <p className="mt-3 text-xs text-slate-500">Your profile photo is synced from Google each time you sign in with Google.</p>}
          {!u.passwordHash && <p className="mt-3 text-xs text-slate-500">To add a password, use “Forgot password” on the sign-in page.</p>}
        </Panel>
      </div>
    </>
  );
}

export async function SettingsPage({ user, area }) {
  const prefs = await db.notificationPreference.findMany({ where: { userId: user.id } });
  const get = (ev) => prefs.find((p) => p.event === ev);
  return (
    <>
      <PageHeader title="Settings" crumbs={[{ label: area === "admin" ? "Admin" : "Portal", href: `/${area}` }, { label: "Settings" }]} />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Notification preferences">
          <ActionForm action={savePreferencesAction} submit="Save preferences">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <caption className="sr-only">Notification channels per event</caption>
                <thead><tr className="text-left text-xs text-slate-500 uppercase"><th className="py-2">Event</th><th className="py-2 text-center">Email</th><th className="py-2 text-center">WhatsApp</th></tr></thead>
                <tbody className="divide-y divide-black/5 dark:divide-white/5">
                  {NOTIFICATION_EVENTS.map((ev) => (
                    <tr key={ev}>
                      <th scope="row" className="py-2.5 text-left font-normal">{EVENT_LABELS[ev]}</th>
                      <td className="text-center"><input type="checkbox" name={`email:${ev}`} defaultChecked={get(ev)?.email ?? true} aria-label={`Email for ${EVENT_LABELS[ev]}`} className="size-4 accent-brand-blue" /></td>
                      <td className="text-center"><input type="checkbox" name={`wa:${ev}`} defaultChecked={get(ev)?.whatsapp ?? false} aria-label={`WhatsApp for ${EVENT_LABELS[ev]}`} className="size-4 accent-brand-blue" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500">In-app notifications are always on. Email and WhatsApp are sent only when those services are configured.</p>
          </ActionForm>
        </Panel>
        <Panel title="Sessions">
          <p className="text-sm text-slate-600 dark:text-slate-300">Sign out of SmartInnovate on every device, including this one. Use this if you signed in on a shared computer or think someone else has access.</p>
          <form action={signOutEverywhereAction} className="mt-4"><button className="btn btn-sm btn-secondary text-red-600">Sign out everywhere</button></form>
        </Panel>
      </div>
    </>
  );
}
