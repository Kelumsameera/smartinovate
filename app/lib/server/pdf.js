import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { computeTotals, lineCents, fromCents, toCents } from "../platform/money";
import { site } from "../site";

const NAVY = rgb(0.067, 0.094, 0.153), BLUE = rgb(0.031, 0.47, 0.82), GRAY = rgb(0.42, 0.45, 0.5), LINE = rgb(0.9, 0.91, 0.93);
// Standard PDF fonts only cover Latin-1; replace anything else.
const safe = (s) => String(s ?? "").replace(/[\u2012-\u2015\u2212]/g, "-").replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[^\x20-\x7E\xA0-\xFF\n]/g, "?");
const money = (v, cur) => `${cur} ${Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const date = (d) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "-");

let logoCache;
async function logo() {
  if (logoCache) return logoCache;
  const sharp = (await import("sharp")).default;
  logoCache = await sharp(await readFile(join(process.cwd(), "public/brand/logo-full.webp"))).resize({ width: 600 }).png().toBuffer();
  return logoCache;
}

function wrap(text, font, size, width) {
  const out = [];
  for (const para of safe(text).split("\n")) {
    let line = "";
    for (const w of para.split(/\s+/)) {
      const t = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(t, size) > width && line) { out.push(line); line = w; } else line = t;
    }
    out.push(line);
  }
  return out;
}

/**
 * Branded quotation / invoice / receipt PDF.
 * kind: "QUOTATION" | "INVOICE" | "CREDIT NOTE" | "RECEIPT"
 */
export async function financePdf({ kind, number, doc, customer, meta = [], receipt }) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${kind} ${number}`); pdf.setAuthor(site.name); pdf.setCreator(site.name);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([595.28, 841.89]);
  const W = 595.28, M = 48;
  let y = 841.89 - M;

  const img = await pdf.embedPng(await logo());
  const lw = 150, lh = (img.height / img.width) * lw;
  // Brand gradient bar approximated with four colour bands.
  [[0.031, 0.47, 0.82], [0, 0.75, 0.906], [0, 0.72, 0.42], [0.44, 0.84, 0]].forEach((c, i) => page.drawRectangle({ x: (W / 4) * i, y: 841.89 - 6, width: W / 4, height: 6, color: rgb(...c) }));
  page.drawImage(img, { x: M, y: y - lh, width: lw, height: lh });
  page.drawText(kind, { x: W - M - bold.widthOfTextAtSize(kind, 20), y: y - 18, size: 20, font: bold, color: NAVY });
  page.drawText(safe(number), { x: W - M - font.widthOfTextAtSize(safe(number), 11), y: y - 36, size: 11, font, color: GRAY });
  y -= Math.max(lh, 44) + 24;

  const text = (t, x, yy, o = {}) => page.drawText(safe(t), { x, y: yy, size: o.size || 10, font: o.bold ? bold : font, color: o.color || NAVY });
  text("Bill to", M, y, { color: GRAY, size: 9 });
  text(customer.companyName || customer.contactName, M, y - 15, { bold: true, size: 11 });
  let cy = y - 29;
  for (const l of [customer.companyName ? customer.contactName : null, customer.email, customer.phone, customer.address].filter(Boolean)) { text(l, M, cy); cy -= 13; }
  let my = y;
  for (const [k, v] of meta) { text(k, W - M - 200, my, { color: GRAY, size: 9 }); text(v, W - M - 100, my, { size: 9, bold: true }); my -= 14; }
  y = Math.min(cy, my) - 20;

  if (doc?.items) {
    const cols = [M, W - M - 230, W - M - 150, W - M - 70];
    page.drawRectangle({ x: M - 6, y: y - 6, width: W - 2 * M + 12, height: 22, color: rgb(0.95, 0.96, 0.98) });
    ["Description", "Qty", "Unit price", "Amount"].forEach((h, i) => text(h, cols[i], y, { bold: true, size: 9 }));
    y -= 24;
    for (const it of doc.items) {
      const lines = wrap(it.description, font, 10, cols[1] - M - 12);
      if (y - lines.length * 13 < 140) { page = pdf.addPage([595.28, 841.89]); y = 841.89 - M; }
      lines.forEach((l, i) => text(l, M, y - i * 13));
      text(it.quantity.toString(), cols[1], y);
      text(money(it.unitPrice.toString(), doc.currency), cols[2] - 10, y, { size: 9 });
      text(money(fromCents(lineCents(it.quantity.toString(), it.unitPrice.toString())), doc.currency), cols[3] - 10, y, { size: 9 });
      y -= lines.length * 13 + 8;
      page.drawLine({ start: { x: M, y: y + 4 }, end: { x: W - M, y: y + 4 }, color: LINE, thickness: 0.5 });
    }
    const t = computeTotals(doc.items.map((i) => ({ quantity: i.quantity.toString(), unitPrice: i.unitPrice.toString() })), { discount: doc.discount.toString(), taxRate: doc.taxRate.toString() });
    y -= 8;
    const rows = [["Subtotal", t.subtotal]];
    if (Number(t.discount) > 0) rows.push(["Discount", `-${t.discount}`]);
    if (Number(doc.taxRate) > 0) rows.push([`Tax (${doc.taxRate}%)`, t.tax]);
    rows.push(["Total", doc.total.toString()]);
    if (doc.amountPaid !== undefined) { rows.push(["Paid", doc.amountPaid.toString()]); rows.push(["Balance due", fromCents(toCents(doc.total.toString()) - toCents(doc.amountPaid.toString()))]); }
    for (const [k, v] of rows) { const b = k === "Total" || k === "Balance due"; text(k, W - M - 200, y, { bold: b, color: b ? NAVY : GRAY }); text(money(v, doc.currency), W - M - 100, y, { bold: b }); y -= 16; }
  }

  if (receipt) {
    text(`Received with thanks: ${money(receipt.amount, receipt.currency)}`, M, y, { bold: true, size: 13 });
    y -= 20;
    text(`Payment method: ${receipt.method}${receipt.reference ? ` (ref. ${receipt.reference})` : ""}`, M, y); y -= 14;
    text(`For invoice ${receipt.invoiceNumber}`, M, y); y -= 14;
  }

  if (doc?.terms) {
    y -= 16; text("Terms and conditions", M, y, { bold: true }); y -= 14;
    for (const l of wrap(doc.terms, font, 9, W - 2 * M)) { if (y < 70) { page = pdf.addPage([595.28, 841.89]); y = 841.89 - M; } page.drawText(l, { x: M, y, size: 9, font, color: GRAY }); y -= 12; }
  }

  for (const p of pdf.getPages()) {
    p.drawLine({ start: { x: M, y: 50 }, end: { x: W - M, y: 50 }, color: LINE, thickness: 0.5 });
    p.drawText(safe(`${site.name} - ${site.tagline}`), { x: M, y: 36, size: 8, font, color: GRAY });
  }
  return pdf.save();
}
