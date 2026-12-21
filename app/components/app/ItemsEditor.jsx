"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { computeTotals } from "@/app/lib/platform/money";

/** Line-item editor with a live preview of totals. The server recalculates everything on save. */
export default function ItemsEditor({ initial = [], currency = "LKR", discount: d0 = "0", taxRate: t0 = "0" }) {
  const [items, setItems] = useState(initial.length ? initial : [{ description: "", quantity: "1", unitPrice: "0.00" }]);
  const [discount, setDiscount] = useState(d0);
  const [taxRate, setTaxRate] = useState(t0);
  const set = (i, k, v) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  let totals = null;
  try {
    const valid = items.filter((i) => i.description && /^\d+(\.\d{1,2})?$/.test(i.quantity) && /^\d+(\.\d{1,2})?$/.test(i.unitPrice));
    totals = computeTotals(valid, { discount: discount || "0", taxRate: taxRate || "0" });
  } catch { totals = null; }

  return (
    <div className="space-y-3">
      <div className="hidden grid-cols-[1fr_6rem_9rem_2.5rem] gap-2 text-xs font-semibold text-slate-500 uppercase sm:grid"><span>Description</span><span>Qty</span><span>Unit price</span><span /></div>
      {items.map((it, i) => (
        <div key={i} className="grid grid-cols-[1fr_5rem] gap-2 sm:grid-cols-[1fr_6rem_9rem_2.5rem]">
          <label className="sr-only" htmlFor={`d${i}`}>Item {i + 1} description</label>
          <input id={`d${i}`} name="item_desc" value={it.description} onChange={(e) => set(i, "description", e.target.value)} maxLength={300} placeholder="Service or deliverable" className="app-input col-span-2 sm:col-span-1" />
          <label className="sr-only" htmlFor={`q${i}`}>Item {i + 1} quantity</label>
          <input id={`q${i}`} name="item_qty" value={it.quantity} onChange={(e) => set(i, "quantity", e.target.value)} inputMode="decimal" className="app-input" />
          <label className="sr-only" htmlFor={`p${i}`}>Item {i + 1} unit price</label>
          <input id={`p${i}`} name="item_price" value={it.unitPrice} onChange={(e) => set(i, "unitPrice", e.target.value)} inputMode="decimal" className="app-input" />
          <button type="button" onClick={() => setItems((xs) => xs.filter((_, j) => j !== i))} disabled={items.length === 1} className="inline-flex size-11 items-center justify-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30" aria-label={`Remove item ${i + 1}`}><Trash2 className="size-4" aria-hidden="true" /></button>
        </div>
      ))}
      <button type="button" onClick={() => setItems((xs) => [...xs, { description: "", quantity: "1", unitPrice: "0.00" }])} className="btn btn-sm btn-secondary"><Plus className="size-4" aria-hidden="true" />Add item</button>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label htmlFor="disc" className="mb-1.5 block text-sm font-semibold">Discount ({currency})</label><input id="disc" name="discount" value={discount} onChange={(e) => setDiscount(e.target.value)} inputMode="decimal" className="app-input" /></div>
        <div><label htmlFor="tax" className="mb-1.5 block text-sm font-semibold">Tax rate (%)</label><input id="tax" name="taxRate" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} inputMode="decimal" className="app-input" /></div>
      </div>
      <dl className="ml-auto max-w-xs space-y-1 text-sm" aria-live="polite">
        {totals ? <>
          <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd className="tabular-nums">{totals.subtotal}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Discount</dt><dd className="tabular-nums">−{totals.discount}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Tax</dt><dd className="tabular-nums">{totals.tax}</dd></div>
          <div className="flex justify-between font-bold"><dt>Total ({currency})</dt><dd className="tabular-nums">{totals.total}</dd></div>
        </> : <p className="text-red-600">Check the amounts: the discount cannot exceed the subtotal.</p>}
      </dl>
    </div>
  );
}
