"use client";

import { useState } from "react";

/**
 * Category filter for the portfolio. Cards are rendered on the server and
 * passed in as children keyed by category, so filtering adds very little JS.
 */
export default function ProjectGrid({ categories, items }) {
  const [active, setActive] = useState("All");
  const visible = active === "All" ? items : items.filter((i) => i.category === active);
  const options = ["All", ...categories];

  return (
    <>
      <div role="group" aria-label="Filter projects by category" className="flex flex-wrap gap-2">
        {options.map((c) => {
          const count = c === "All" ? items.length : items.filter((i) => i.category === c).length;
          if (!count) return null;
          const on = active === c;
          return (
            <button
              key={c}
              type="button"
              aria-pressed={on}
              onClick={() => setActive(c)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                on ? "bg-navy-900 text-white" : "bg-white text-ink-soft ring-1 ring-line hover:ring-brand-blue"
              }`}
            >
              {c} <span className={on ? "text-slate-300" : "text-ink-muted"}>({count})</span>
            </button>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">{visible.length} projects shown</p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((i) => <div key={i.slug}>{i.node}</div>)}
      </div>
    </>
  );
}
