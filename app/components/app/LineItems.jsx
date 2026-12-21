import { formatMoney } from "@/app/lib/platform/money";
import { lineCents, fromCents } from "@/app/lib/platform/money";

export default function LineItems({ doc, tax }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-sm">
        <caption className="sr-only">Line items</caption>
        <thead><tr className="border-b border-black/5 text-left text-xs text-slate-500 uppercase dark:border-white/10"><th className="py-2 pr-3">Description</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Unit price</th><th className="py-2 pl-3 text-right">Amount</th></tr></thead>
        <tbody className="divide-y divide-black/5 dark:divide-white/5">
          {doc.items.map((i) => (
            <tr key={i.id}><td className="py-2.5 pr-3">{i.description}</td><td className="py-2.5 text-right tabular-nums">{i.quantity.toString()}</td><td className="py-2.5 text-right tabular-nums">{formatMoney(i.unitPrice.toString(), doc.currency)}</td><td className="py-2.5 pl-3 text-right tabular-nums">{formatMoney(fromCents(lineCents(i.quantity.toString(), i.unitPrice.toString())), doc.currency)}</td></tr>
          ))}
        </tbody>
        <tfoot className="text-sm">
          <tr><td colSpan={3} className="pt-4 text-right text-slate-500">Subtotal</td><td className="pt-4 text-right tabular-nums">{formatMoney(doc.subtotal.toString(), doc.currency)}</td></tr>
          {Number(doc.discount) > 0 && <tr><td colSpan={3} className="text-right text-slate-500">Discount</td><td className="text-right tabular-nums">−{formatMoney(doc.discount.toString(), doc.currency)}</td></tr>}
          {Number(doc.taxRate) > 0 && <tr><td colSpan={3} className="text-right text-slate-500">Tax ({doc.taxRate.toString()}%)</td><td className="text-right tabular-nums">{formatMoney(tax, doc.currency)}</td></tr>}
          <tr><td colSpan={3} className="pt-2 text-right font-semibold">Total</td><td className="pt-2 text-right text-base font-bold tabular-nums">{formatMoney(doc.total.toString(), doc.currency)}</td></tr>
        </tfoot>
      </table>
    </div>
  );
}
