import Link from "next/link";
import { ChevronRight, Inbox } from "lucide-react";

export function PageHeader({ title, description, crumbs = [], actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-2">
            <ol className="flex flex-wrap items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
              {crumbs.map((c, i) => (
                <li key={i} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight className="size-3" aria-hidden="true" />}
                  {c.href ? <Link href={c.href} className="hover:text-brand-blue">{c.label}</Link> : <span aria-current="page">{c.label}</span>}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, actions, children, className = "", pad = true }) {
  return (
    <section className={`rounded-[1.5rem] border border-black/5 bg-white/80 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-20px_rgb(0_0_0/0.18)] backdrop-blur-xl dark:border-white/5 dark:bg-white/[0.04] ${className}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-3 border-b border-black/5 px-5 py-4 dark:border-white/5">
          {title && <h2 className="text-base font-semibold text-ink dark:text-white">{title}</h2>}
          {actions}
        </div>
      )}
      <div className={pad ? "p-5" : ""}>{children}</div>
    </section>
  );
}

const tones = {
  gray: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-white/10 dark:text-slate-200 dark:ring-white/10",
  blue: "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/20",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/20",
  red: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/20",
  violet: "bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/20",
};

const STATUS_TONE = {
  NEW: "blue", CONTACTED: "violet", QUALIFIED: "blue", PROPOSAL_SENT: "amber", NEGOTIATION: "amber", WON: "green", LOST: "red",
  DRAFT: "gray", PLANNING: "blue", DESIGN: "violet", DEVELOPMENT: "blue", TESTING: "amber", CLIENT_REVIEW: "amber", DEPLOYMENT: "violet", COMPLETED: "green", ON_HOLD: "gray", CANCELLED: "red",
  SENT: "blue", ACCEPTED: "green", DECLINED: "red", REVISION_REQUESTED: "amber", EXPIRED: "gray",
  ISSUED: "blue", PARTIALLY_PAID: "amber", PAID: "green", VOID: "gray",
  OPEN: "blue", IN_PROGRESS: "violet", WAITING_CUSTOMER: "amber", RESOLVED: "green", CLOSED: "gray",
  PENDING: "amber", PUBLISHED: "green", REJECTED: "red", REPORTED: "amber", REMOVED: "gray",
  TODO: "gray", REVIEW: "amber", DONE: "green", SUBMITTED: "blue", REVIEWING: "violet", QUOTED: "amber",
  LOW: "gray", MEDIUM: "blue", HIGH: "amber", URGENT: "red", ACTIVE: "green", SUSPENDED: "red",
  QUEUED: "amber", FAILED: "red", SKIPPED: "gray",
};

export const label = (s) => String(s || "").replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

export function Pill({ status, tone, children }) {
  const t = tones[tone || STATUS_TONE[status] || "gray"];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${t}`}>{children || label(status)}</span>;
}

export function Stat({ label: l, value, hint, icon: I, tone = "blue", href }) {
  const body = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm text-slate-500 dark:text-slate-400">{l}</p>
        <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums dark:text-white">{value}</p>
        {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      </div>
      {I && <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ring-1 ring-inset ${tones[tone]}`}><I className="size-5" aria-hidden="true" /></span>}
    </div>
  );
  const cls = "block rounded-[1.5rem] border border-black/5 bg-white/80 p-5 shadow-[0_12px_32px_-20px_rgb(0_0_0/0.18)] backdrop-blur-xl dark:border-white/5 dark:bg-white/[0.04]";
  return href ? <Link href={href} className={`${cls} transition hover:-translate-y-0.5`}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function Empty({ title = "Nothing here yet", text, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-white/5"><Inbox className="size-6" aria-hidden="true" /></span>
      <p className="mt-3 font-semibold text-ink dark:text-white">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Responsive table: scrolls horizontally on small screens, sortable headers via query string. */
export function Table({ caption, columns, rows, empty, sort, baseQuery = {} }) {
  if (!rows.length) return empty || <Empty />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-black/5 text-xs tracking-wide text-slate-500 uppercase dark:border-white/5 dark:text-slate-400">
            {columns.map((c) => {
              const active = Boolean(c.sort && sort && sort.by === c.sort);
              const dir = active && sort.dir === "asc" ? "desc" : "asc";
              return (
                <th key={c.key} scope="col" className={`px-5 py-3 font-semibold ${c.className || ""}`} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}>
                  {c.sort ? <Link href={{ query: { ...baseQuery, sort: c.sort, dir } }} className="hover:text-brand-blue">{c.label}{active ? (sort.dir === "asc" ? " ↑" : " ↓") : ""}</Link> : c.label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-black/5 dark:divide-white/5">
          {rows.map((r, i) => (
            <tr key={r.id || i} className="hover:bg-black/[0.015] dark:hover:bg-white/[0.02]">
              {columns.map((c) => <td key={c.key} className={`px-5 py-3 align-middle ${c.className || ""}`}>{c.render ? c.render(r) : r[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({ page, pages, query = {} }) {
  if (pages <= 1) return null;
  const link = (p) => ({ query: { ...query, page: p } });
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between border-t border-black/5 px-5 py-3 text-sm dark:border-white/5">
      <span className="text-slate-500">Page {page} of {pages}</span>
      <div className="flex gap-2">
        {page > 1 ? <Link href={link(page - 1)} className="btn btn-sm btn-secondary">Previous</Link> : <span className="btn btn-sm btn-secondary opacity-40" aria-disabled="true">Previous</span>}
        {page < pages ? <Link href={link(page + 1)} className="btn btn-sm btn-secondary">Next</Link> : <span className="btn btn-sm btn-secondary opacity-40" aria-disabled="true">Next</span>}
      </div>
    </nav>
  );
}

/** GET filter bar: search box plus optional selects. Works without JavaScript. */
export function Filters({ q, selects = [], children }) {
  return (
    <form method="get" className="flex flex-wrap items-end gap-2 border-b border-black/5 p-4 dark:border-white/5">
      <div className="min-w-[12rem] flex-1">
        <label htmlFor="flt-q" className="sr-only">Search</label>
        <input id="flt-q" name="q" defaultValue={q || ""} placeholder="Search…" className="app-input" />
      </div>
      {selects.map((s) => (
        <div key={s.name}>
          <label htmlFor={`flt-${s.name}`} className="sr-only">{s.label}</label>
          <select id={`flt-${s.name}`} name={s.name} defaultValue={s.value || ""} className="app-input">
            <option value="">{s.label}: all</option>
            {s.options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? label(o)}</option>)}
          </select>
        </div>
      ))}
      {children}
      <button type="submit" className="btn btn-sm btn-secondary">Apply</button>
    </form>
  );
}

export function Field({ label: l, name, type = "text", defaultValue, required, options, rows, hint, ...rest }) {
  const id = `fld-${name}`;
  let input;
  if (options) input = <select id={id} name={name} defaultValue={defaultValue ?? ""} required={required} className="app-input" {...rest}>{options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? label(o)}</option>)}</select>;
  else if (rows) input = <textarea id={id} name={name} rows={rows} defaultValue={defaultValue ?? ""} required={required} className="app-input min-h-24 py-2.5" {...rest} />;
  else input = <input id={id} name={name} type={type} defaultValue={defaultValue ?? ""} required={required} className="app-input" {...rest} />;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink dark:text-slate-200">{l}{required && <span className="text-red-600" aria-hidden="true"> *</span>}</label>
      {input}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");

export function Progress({ value }) {
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/5 dark:bg-white/10" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label="Progress">
        <div className="h-full rounded-full bg-gradient-to-r from-brand-blue via-brand-cyan to-brand-emerald" style={{ width: `${v}%` }} />
      </div>
      <span className="w-10 text-right text-xs font-semibold tabular-nums text-slate-500">{v}%</span>
    </div>
  );
}
