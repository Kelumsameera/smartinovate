// Decimal-safe money maths using integer minor units (cents) and BigInt.
// Amounts are passed around as strings like "1250.00" and never as floats.

const RE = /^-?\d+(\.\d{1,4})?$/;

export function toCents(value) {
  const s = String(value ?? "0").trim();
  if (!RE.test(s)) throw new Error(`Invalid amount: ${s}`);
  const neg = s.startsWith("-");
  const [i, f = ""] = s.replace("-", "").split(".");
  // Round half-up on the third decimal.
  const frac = (f + "0000").slice(0, 4);
  let cents = BigInt(i) * 100n + BigInt(frac.slice(0, 2));
  if (Number(frac[2]) >= 5) cents += 1n;
  return neg ? -cents : cents;
}

export function fromCents(c) {
  const neg = c < 0n;
  const a = neg ? -c : c;
  return `${neg ? "-" : ""}${a / 100n}.${String(a % 100n).padStart(2, "0")}`;
}

/** qty and price as strings; returns line total in cents (rounded half-up). */
export function lineCents(quantity, unitPrice) {
  const q = toCents(quantity); // quantity in hundredths
  const p = toCents(unitPrice);
  const raw = q * p; // ten-thousandths
  return (raw + (raw >= 0n ? 50n : -50n)) / 100n;
}

/**
 * Totals for quotation/invoice items. Discount is an amount, taxRate a percentage,
 * tax applies after discount.
 */
export function computeTotals(items, { discount = "0", taxRate = "0" } = {}) {
  const subtotal = items.reduce((sum, it) => sum + lineCents(it.quantity, it.unitPrice), 0n);
  const disc = toCents(discount);
  if (disc < 0n || disc > subtotal) throw new Error("Discount must be between zero and the subtotal.");
  const taxable = subtotal - disc;
  const rate = toCents(taxRate); // percent in hundredths, e.g. 18% → 1800
  if (rate < 0n || rate > 10000n) throw new Error("Tax rate must be between 0 and 100.");
  const taxRaw = taxable * rate; // cents * percent*100
  const tax = (taxRaw + 5000n) / 10000n;
  return { subtotal: fromCents(subtotal), discount: fromCents(disc), tax: fromCents(tax), total: fromCents(taxable + tax) };
}

export function invoiceStatusAfter(total, paid) {
  const t = toCents(total), p = toCents(paid);
  if (p <= 0n) return "ISSUED";
  if (p >= t) return "PAID";
  return "PARTIALLY_PAID";
}

export function formatMoney(amount, currency = "LKR") {
  const n = Number(String(amount)); // display only
  return new Intl.NumberFormat("en-LK", { style: "currency", currency, minimumFractionDigits: 2 }).format(n);
}

export const CURRENCIES = ["LKR", "USD"];
