"use client";
import { useState } from "react";
import { Star } from "lucide-react";

/** Accessible 1–5 star rating as a radio group. */
export default function StarInput({ name = "rating", defaultValue = 0 }) {
  const [v, setV] = useState(defaultValue);
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">Rating <span className="text-red-600" aria-hidden="true">*</span></legend>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer rounded-lg p-1 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-blue">
            <input type="radio" name={name} value={n} checked={v === n} onChange={() => setV(n)} className="sr-only" required />
            <Star className={`size-8 ${n <= v ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} aria-hidden="true" />
            <span className="sr-only">{n} star{n > 1 ? "s" : ""}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Stars({ value, size = "size-4" }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`${size} ${n <= value ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} aria-hidden="true" />)}
    </span>
  );
}
