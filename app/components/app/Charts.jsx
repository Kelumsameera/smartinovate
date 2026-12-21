"use client";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// Brand-derived series colours with enough contrast on light and dark backgrounds.
const C = { blue: "#0878D1", emerald: "#00A862", cyan: "#0098BA", amber: "#D97706" };
const axis = { fontSize: 12, fill: "currentColor" };

function Frame({ title, summary, children, table }) {
  return (
    <figure className="text-slate-500 dark:text-slate-400">
      <figcaption className="sr-only">{title}. {summary}</figcaption>
      <div className="h-64" aria-hidden="true">{children}</div>
      {/* Data table for screen readers and keyboard users */}
      <details className="mt-2 text-xs">
        <summary className="cursor-pointer text-brand-blue">Show data table</summary>
        <div className="mt-2 overflow-x-auto">{table}</div>
      </details>
    </figure>
  );
}

function DataTable({ rows, cols }) {
  return (
    <table className="w-full text-left">
      <thead><tr>{cols.map((c) => <th key={c.key} className="py-1 pr-3 font-semibold">{c.label}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{cols.map((c) => <td key={c.key} className="py-1 pr-3 tabular-nums">{r[c.key]}</td>)}</tr>)}</tbody>
    </table>
  );
}

export function InquiryChart({ data }) {
  const cols = [{ key: "month", label: "Month" }, { key: "inquiries", label: "Inquiries" }, { key: "won", label: "Won" }];
  return (
    <Frame title="Inquiries and conversions by month" summary={`${data.reduce((s, d) => s + d.inquiries, 0)} inquiries, ${data.reduce((s, d) => s + d.won, 0)} won.`} table={<DataTable rows={data} cols={cols} />}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.12} vertical={false} />
          <XAxis dataKey="month" tick={axis} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={axis} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 10px 30px rgb(0 0 0 / 0.15)" }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="inquiries" name="Inquiries" fill={C.blue} radius={[6, 6, 0, 0]} />
          <Bar dataKey="won" name="Won" fill={C.emerald} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Frame>
  );
}

export function RevenueChart({ data, currency }) {
  const cols = [{ key: "month", label: "Month" }, { key: "revenue", label: `Payments received (${currency})` }];
  return (
    <Frame title={`Payments received by month in ${currency}`} summary={`Total ${data.reduce((s, d) => s + d.revenue, 0).toLocaleString()} ${currency}.`} table={<DataTable rows={data} cols={cols} />}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.12} vertical={false} />
          <XAxis dataKey="month" tick={axis} tickLine={false} axisLine={false} />
          <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)} />
          <Tooltip formatter={(v) => `${currency} ${Number(v).toLocaleString()}`} contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 10px 30px rgb(0 0 0 / 0.15)" }} />
          <Line type="monotone" dataKey="revenue" name="Payments" stroke={C.blue} strokeWidth={2.5} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </Frame>
  );
}

export function StatusChart({ data }) {
  const cols = [{ key: "status", label: "Status" }, { key: "count", label: "Projects" }];
  return (
    <Frame title="Projects by status" summary={data.map((d) => `${d.status}: ${d.count}`).join(", ")} table={<DataTable rows={data} cols={cols} />}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 24, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.12} horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={axis} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="status" tick={axis} tickLine={false} axisLine={false} width={96} />
          <Tooltip contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 10px 30px rgb(0 0 0 / 0.15)" }} />
          <Bar dataKey="count" name="Projects" fill={C.cyan} radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Frame>
  );
}
