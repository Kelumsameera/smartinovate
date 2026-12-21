import { db } from "@/app/lib/server/db";
import { currentUser } from "@/app/lib/server/session";
import { canReadFinance } from "@/app/lib/server/access";
import { financePdf } from "@/app/lib/server/pdf";

export const dynamic = "force-dynamic";
const nf = () => new Response("Not found", { status: 404 });
const dt = (d) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "-");

export async function GET(_req, { params }) {
  const { type, id } = await params;
  const user = await currentUser();
  if (!user) return nf();
  let bytes, name;

  if (type === "quotation") {
    const q = await db.quotation.findUnique({ where: { id }, include: { items: { orderBy: { sort: "asc" } }, customer: true } });
    if (!q || !(await canReadFinance(user, q.customerId)) || (q.status === "DRAFT" && !user.permissions.includes("finance.read"))) return nf();
    bytes = await financePdf({ kind: "QUOTATION", number: q.number, doc: q, customer: q.customer, meta: [["Date", dt(q.createdAt)], ["Valid until", dt(q.validUntil)], ["Status", q.status.replace(/_/g, " ")]] });
    name = q.number;
  } else if (type === "invoice") {
    const inv = await db.invoice.findUnique({ where: { id }, include: { items: { orderBy: { sort: "asc" } }, customer: true } });
    if (!inv || !(await canReadFinance(user, inv.customerId)) || (inv.status === "DRAFT" && !user.permissions.includes("finance.read"))) return nf();
    bytes = await financePdf({ kind: inv.isCreditNote ? "CREDIT NOTE" : "INVOICE", number: inv.number, doc: inv, customer: inv.customer, meta: [["Issued", dt(inv.issuedAt)], ["Due", dt(inv.dueDate)], ["Status", inv.status.replace(/_/g, " ")]] });
    name = inv.number;
  } else if (type === "receipt") {
    const r = await db.receipt.findUnique({ where: { id }, include: { payment: { include: { invoice: { include: { customer: true } } } } } });
    if (!r || !(await canReadFinance(user, r.payment.invoice.customerId))) return nf();
    const p = r.payment;
    bytes = await financePdf({ kind: "RECEIPT", number: r.number, customer: p.invoice.customer, meta: [["Date", dt(p.receivedAt)]], receipt: { amount: p.amount.toString(), currency: p.invoice.currency, method: p.method.replace(/_/g, " "), reference: p.reference, invoiceNumber: p.invoice.number } });
    name = r.number;
  } else return nf();

  return new Response(bytes, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${name}.pdf"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
