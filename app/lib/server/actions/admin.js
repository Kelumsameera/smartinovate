"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "../db";
import { audit } from "../audit";
import { act, fail } from "../act";
import { notify } from "../notify";
import { nextNumber } from "../numbering";
import { requireAction, employeeFor } from "../session";
import { filesFrom, storeUpload } from "../storage";
import { text, optionalText, emailSchema } from "../../validation";
import { can } from "../../platform/rbac";
import { computeTotals, invoiceStatusAfter, toCents, fromCents, CURRENCIES } from "../../platform/money";
import { publishedProjects } from "../../projects";

const id = z.string().min(1).max(40);
const optDate = z.string().max(20).optional().transform((v) => (v ? new Date(v) : null));
const entries = (form, skip = []) => Object.fromEntries([...form].filter(([k, v]) => !skip.includes(k) && !k.startsWith("$ACTION") && typeof v === "string"));

/* ------------------------------ Leads / CRM ------------------------------ */

const LEAD = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION", "WON", "LOST"];

export async function createLeadAction(_p, form) {
  let newId;
  const r = await act(async () => {
    const user = await requireAction("leads.write");
    const d = z.object({ name: text(120), email: emailSchema, phone: optionalText(30), company: optionalText(120), service: optionalText(120), budget: optionalText(60), message: text(5000, 3), source: z.enum(["MANUAL", "EMAIL", "WHATSAPP", "WEBSITE_FORM", "QUOTE_FORM"]) }).parse(entries(form));
    const lead = await db.inquiry.create({ data: d });
    newId = lead.id;
    await audit(user.id, "lead.create", "Inquiry", lead.id, { source: d.source });
  });
  if (newId) redirect(`/admin/leads/${newId}`);
  return r;
}

export async function updateLeadAction(_p, form) {
  return act(async () => {
    const user = await requireAction("leads.write");
    const d = z.object({ id, status: z.enum(LEAD), assigneeId: z.string().max(40).optional().transform((v) => v || null), followUpAt: optDate, notes: optionalText(10000) }).parse(entries(form));
    const before = await db.inquiry.findUnique({ where: { id: d.id } });
    if (!before) fail("Lead not found.");
    await db.inquiry.update({ where: { id: d.id }, data: { status: d.status, assigneeId: d.assigneeId, followUpAt: d.followUpAt, notes: d.notes } });
    await audit(user.id, "lead.update", "Inquiry", d.id, { from: before.status, to: d.status, assigneeId: d.assigneeId });
    if (d.assigneeId && d.assigneeId !== before.assigneeId) await notify.employees([d.assigneeId], "inquiry.new", "Lead assigned to you", `${before.name}: ${before.service || "inquiry"}`, `/admin/leads/${d.id}`);
    revalidatePath(`/admin/leads/${d.id}`);
    return { ok: true, message: "Lead saved." };
  });
}

/** Creates (or links) a customer record for the lead. Call inside a transaction. */
async function customerForLead(tx, lead) {
  if (lead.customerId) return lead.customerId;
  const existing = await tx.customer.findFirst({ where: { email: lead.email, deletedAt: null } });
  const c = existing || (await tx.customer.create({ data: { contactName: lead.name, email: lead.email, phone: lead.phone, companyName: lead.company } }));
  await tx.inquiry.update({ where: { id: lead.id }, data: { customerId: c.id } });
  return c.id;
}

export async function convertLeadAction(form) {
  const user = await requireAction("leads.write");
  const leadId = id.parse(form.get("id"));
  const to = z.enum(["customer", "project", "quotation"]).parse(form.get("to"));
  if (to === "project" && !can(user, "projects.write")) fail("You cannot create projects.");
  if (to === "quotation" && !can(user, "finance.write")) fail("You cannot create quotations.");
  if (to === "customer" && !can(user, "customers.write")) fail("You cannot create customers.");
  const lead = await db.inquiry.findUnique({ where: { id: leadId } });
  if (!lead) fail("Lead not found.");
  let dest = `/admin/leads/${leadId}`;
  await db.$transaction(async (tx) => {
    const customerId = await customerForLead(tx, lead);
    if (to === "customer") dest = `/admin/customers/${customerId}`;
    if (to === "project") {
      const p = await tx.project.create({ data: { code: await nextNumber(tx, "PRJ"), name: lead.service ? `${lead.service} for ${lead.company || lead.name}` : `Project for ${lead.company || lead.name}`, description: lead.message, customerId, status: "PLANNING" } });
      dest = `/admin/projects/${p.id}`;
    }
    if (to === "quotation") {
      const q = await tx.quotation.create({ data: { number: await nextNumber(tx, "QUO"), customerId, title: lead.service || "Project quotation", validUntil: new Date(Date.now() + 30 * 864e5) } });
      dest = `/admin/quotations/${q.id}`;
    }
    const status = to === "quotation" ? "PROPOSAL_SENT" : to === "project" ? "WON" : lead.status === "NEW" ? "QUALIFIED" : lead.status;
    await tx.inquiry.update({ where: { id: leadId }, data: { status } });
  });
  await audit(user.id, `lead.convert_${to}`, "Inquiry", leadId);
  redirect(dest);
}

/* ------------------------------ Customers ------------------------------ */

const customerSchema = z.object({ contactName: text(120), email: emailSchema, phone: optionalText(30), companyName: optionalText(120), address: optionalText(300), currency: z.enum(CURRENCIES) });

export async function saveCustomerAction(_p, form) {
  let newId;
  const r = await act(async () => {
    const user = await requireAction("customers.write");
    const cid = form.get("id") ? id.parse(form.get("id")) : null;
    const d = customerSchema.parse(entries(form, ["id"]));
    if (cid) {
      await db.customer.update({ where: { id: cid }, data: d });
      await audit(user.id, "customer.update", "Customer", cid);
      revalidatePath(`/admin/customers/${cid}`);
      return { ok: true, message: "Customer saved." };
    }
    const c = await db.customer.create({ data: d });
    newId = c.id;
    await audit(user.id, "customer.create", "Customer", c.id);
  });
  if (newId) redirect(`/admin/customers/${newId}`);
  return r;
}

/* ------------------------------ Projects ------------------------------ */

const STATUS = ["DRAFT", "PLANNING", "DESIGN", "DEVELOPMENT", "TESTING", "CLIENT_REVIEW", "DEPLOYMENT", "COMPLETED", "ON_HOLD", "CANCELLED"];
const PRIORITY = ["LOW", "MEDIUM", "HIGH", "URGENT"];

/** Staff may manage a project if they can write all projects, or are a member with manage rights. */
async function assertProjectManage(user, projectId) {
  if (can(user, "projects.write")) return;
  if (!can(user, "projects.manage.assigned")) fail("You cannot manage this project.");
  const emp = await employeeFor(user);
  const m = emp && (await db.projectMember.findUnique({ where: { projectId_employeeId: { projectId, employeeId: emp.id } } }));
  if (!m) fail("You are not a member of this project.");
}

export async function createProjectAction(_p, form) {
  let newId;
  const r = await act(async () => {
    const user = await requireAction("projects.write");
    const d = z.object({ name: text(140), customerId: id, category: optionalText(80), description: optionalText(5000), startDate: optDate, dueDate: optDate, budget: z.string().max(20).optional().transform((v) => (v ? fromCents(toCents(v)) : null)), currency: z.enum(CURRENCIES), priority: z.enum(PRIORITY) }).parse(entries(form));
    if (!(await db.customer.findFirst({ where: { id: d.customerId, deletedAt: null } }))) fail("Customer not found.");
    const p = await db.$transaction(async (tx) => tx.project.create({ data: { ...d, code: await nextNumber(tx, "PRJ"), status: "PLANNING" } }));
    newId = p.id;
    await audit(user.id, "project.create", "Project", p.id);
  });
  if (newId) redirect(`/admin/projects/${newId}`);
  return r;
}

export async function updateProjectAction(_p, form) {
  return act(async () => {
    const user = await requireAction(["projects.write", "projects.manage.assigned"]);
    const d = z
      .object({
        id, name: text(140), status: z.enum(STATUS), priority: z.enum(PRIORITY), progress: z.coerce.number().int().min(0).max(100),
        category: optionalText(80), description: optionalText(5000), startDate: optDate, dueDate: optDate,
        demoUrl: z.string().max(300).optional().transform((v) => v || null).refine((v) => !v || /^https:\/\//.test(v), "Demo links must start with https://"),
      })
      .parse(entries(form));
    await assertProjectManage(user, d.id);
    const before = await db.project.findUnique({ where: { id: d.id } });
    const { id: pid, ...rest } = d;
    await db.project.update({ where: { id: pid }, data: { ...rest, completedAt: d.status === "COMPLETED" ? before.completedAt || new Date() : null } });
    await audit(user.id, "project.update", "Project", pid, { from: before.status, to: d.status, progress: d.progress });
    if (before.status !== d.status && d.status !== "DRAFT") {
      const done = d.status === "COMPLETED";
      await notify.customer(before.customerId, done ? "project.completed" : "project.status", done ? `${d.name} is complete` : `${d.name}: ${d.status.replace(/_/g, " ").toLowerCase()}`, done ? "Your project is complete. Thank you for working with us." : "Your project status was updated.", `/portal/projects/${pid}`);
    }
    revalidatePath(`/admin/projects/${pid}`);
    return { ok: true, message: "Project saved." };
  });
}

export async function memberAction(form) {
  const user = await requireAction(["projects.write", "projects.manage.assigned"]);
  const projectId = id.parse(form.get("projectId"));
  const employeeId = id.parse(form.get("employeeId"));
  await assertProjectManage(user, projectId);
  const remove = form.get("op") === "remove";
  if (remove) await db.projectMember.delete({ where: { projectId_employeeId: { projectId, employeeId } } }).catch(() => {});
  else {
    const role = z.enum(["PROJECT_MANAGER", "DEVELOPER", "CONTACT"]).parse(form.get("role"));
    await db.projectMember.upsert({ where: { projectId_employeeId: { projectId, employeeId } }, create: { projectId, employeeId, role }, update: { role } });
    await notify.employees([employeeId], "project.status", "You were added to a project", "Open the project to see your tasks.", `/admin/projects/${projectId}`);
  }
  await audit(user.id, `project.member_${remove ? "remove" : "add"}`, "Project", projectId, { employeeId });
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function milestoneAction(form) {
  const user = await requireAction(["projects.write", "projects.manage.assigned"]);
  const projectId = id.parse(form.get("projectId"));
  await assertProjectManage(user, projectId);
  const op = z.enum(["create", "status", "delete"]).parse(form.get("op"));
  if (op === "create") {
    const d = z.object({ title: text(140), dueDate: optDate }).parse(entries(form, ["projectId", "op"]));
    const sort = (await db.milestone.count({ where: { projectId } })) + 1;
    await db.milestone.create({ data: { ...d, projectId, sort } });
  } else {
    const mid = id.parse(form.get("id"));
    const m = await db.milestone.findFirst({ where: { id: mid, projectId } });
    if (!m) fail("Milestone not found.");
    if (op === "delete") await db.milestone.delete({ where: { id: mid } });
    else await db.milestone.update({ where: { id: mid }, data: { status: z.enum(["PENDING", "IN_PROGRESS", "DONE"]).parse(form.get("status")) } });
  }
  await audit(user.id, `milestone.${op}`, "Project", projectId);
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function taskAction(form) {
  const user = await requireAction(["projects.write", "projects.manage.assigned", "tasks.update.assigned"]);
  const op = z.enum(["create", "status", "comment", "delete"]).parse(form.get("op"));
  if (op === "create") {
    const d = z.object({ projectId: id, title: text(160), description: optionalText(4000), priority: z.enum(PRIORITY), dueDate: optDate, assigneeId: z.string().max(40).optional().transform((v) => v || null) }).parse(entries(form, ["op"]));
    await assertProjectManage(user, d.projectId);
    if (d.assigneeId && !(await db.projectMember.findUnique({ where: { projectId_employeeId: { projectId: d.projectId, employeeId: d.assigneeId } } }))) fail("Assign tasks to project members only.");
    const t = await db.task.create({ data: d });
    if (d.assigneeId) await notify.employees([d.assigneeId], "project.status", "New task assigned", d.title, `/admin/projects/${d.projectId}#tasks`);
    await audit(user.id, "task.create", "Task", t.id);
    revalidatePath(`/admin/projects/${d.projectId}`);
    return;
  }
  const tid = id.parse(form.get("id"));
  const t = await db.task.findUnique({ where: { id: tid } });
  if (!t) fail("Task not found.");
  // Developers may change only their own tasks; managers any task in their projects.
  const emp = await employeeFor(user);
  const own = emp && t.assigneeId === emp.id && can(user, "tasks.update.assigned");
  if (!own || op === "delete") await assertProjectManage(user, t.projectId);
  if (op === "status") await db.task.update({ where: { id: tid }, data: { status: z.enum(["TODO", "IN_PROGRESS", "REVIEW", "DONE"]).parse(form.get("status")) } });
  if (op === "comment") await db.taskComment.create({ data: { taskId: tid, authorId: user.id, body: text(2000).parse(form.get("body")) } });
  if (op === "delete") await db.task.delete({ where: { id: tid } });
  await audit(user.id, `task.${op}`, "Task", tid);
  revalidatePath(`/admin/projects/${t.projectId}`);
  revalidatePath("/admin/tasks");
}

export async function projectUpdateAction(_p, form) {
  return act(async () => {
    const user = await requireAction(["projects.write", "projects.manage.assigned"]);
    const d = z.object({ projectId: id, body: text(5000), customerVisible: z.string().optional().transform((v) => v === "on") }).parse(entries(form));
    await assertProjectManage(user, d.projectId);
    await db.projectUpdate.create({ data: { ...d, authorId: user.id } });
    if (d.customerVisible) {
      const p = await db.project.findUnique({ where: { id: d.projectId } });
      await notify.customer(p.customerId, "project.status", `Update on ${p.name}`, d.body.slice(0, 200), `/portal/projects/${p.id}`);
    }
    await audit(user.id, "project.update_post", "Project", d.projectId, { customerVisible: d.customerVisible });
    revalidatePath(`/admin/projects/${d.projectId}`);
    return { ok: true, message: d.customerVisible ? "Update shared with the customer." : "Internal note saved." };
  });
}

export async function projectFileAction(_p, form) {
  return act(async () => {
    const user = await requireAction(["projects.write", "projects.manage.assigned"]);
    const projectId = id.parse(form.get("projectId"));
    await assertProjectManage(user, projectId);
    const kind = z.enum(["DELIVERABLE", "INTERNAL"]).parse(form.get("kind"));
    const files = filesFrom(form);
    if (!files.length) fail("Choose a file.");
    for (const f of files) {
      const s = await storeUpload(f, { visibility: "private" });
      await db.document.create({ data: { key: s.key, filename: s.filename, mime: s.mime, size: s.size, kind, customerVisible: kind === "DELIVERABLE", projectId, uploadedBy: user.id } });
    }
    await audit(user.id, "document.upload", "Project", projectId, { kind, count: files.length });
    revalidatePath(`/admin/projects/${projectId}`);
    return { ok: true, message: `${files.length} file(s) uploaded.` };
  });
}

/* ------------------------------ Finance ------------------------------ */

const AMOUNT = /^\d+(\.\d{1,2})?$/;

function itemsFrom(form) {
  const desc = form.getAll("item_desc"), qty = form.getAll("item_qty"), price = form.getAll("item_price");
  const items = desc.map((d, i) => ({ description: String(d).trim().slice(0, 300), quantity: String(qty[i] || "").trim(), unitPrice: String(price[i] || "").trim() })).filter((i) => i.description);
  if (!items.length) fail("Add at least one item.");
  for (const i of items) {
    if (!AMOUNT.test(i.quantity) || Number(i.quantity) <= 0) fail(`Invalid quantity for "${i.description}".`);
    if (!AMOUNT.test(i.unitPrice)) fail(`Invalid unit price for "${i.description}".`);
  }
  return items;
}

export async function saveQuotationAction(_p, form) {
  let newId;
  const r = await act(async () => {
    const user = await requireAction("finance.write");
    const d = z
      .object({
        id: z.string().max(40).optional(), customerId: id, projectId: z.string().max(40).optional().transform((v) => v || null), title: text(160), currency: z.enum(CURRENCIES),
        discount: z.string().regex(AMOUNT, "Invalid discount").default("0"), taxRate: z.string().regex(AMOUNT, "Invalid tax rate").default("0"), validUntil: optDate, terms: optionalText(5000),
      })
      .parse(entries(form, ["item_desc", "item_qty", "item_price"]));
    const items = itemsFrom(form);
    let t;
    try { t = computeTotals(items, { discount: d.discount, taxRate: d.taxRate }); } catch (e) { fail(e.message); }
    if (d.projectId && !(await db.project.findFirst({ where: { id: d.projectId, customerId: d.customerId } }))) fail("That project belongs to another customer.");
    const data = { customerId: d.customerId, projectId: d.projectId, title: d.title, currency: d.currency, discount: t.discount, taxRate: d.taxRate, subtotal: t.subtotal, total: t.total, validUntil: d.validUntil, terms: d.terms };
    const rows = items.map((i, sort) => ({ ...i, sort }));
    if (d.id) {
      const q = await db.quotation.findUnique({ where: { id: d.id } });
      if (!q || !["DRAFT", "REVISION_REQUESTED"].includes(q.status)) fail("Only draft quotations, or those awaiting revision, can be edited.");
      await db.$transaction([db.quotationItem.deleteMany({ where: { quotationId: d.id } }), db.quotation.update({ where: { id: d.id }, data: { ...data, status: "DRAFT", items: { create: rows } } })]);
      await audit(user.id, "quotation.update", "Quotation", d.id, { total: t.total });
      revalidatePath(`/admin/quotations/${d.id}`);
      return { ok: true, message: "Quotation saved." };
    }
    const q = await db.$transaction(async (tx) => tx.quotation.create({ data: { ...data, number: await nextNumber(tx, "QUO"), items: { create: rows } } }));
    newId = q.id;
    await audit(user.id, "quotation.create", "Quotation", q.id, { total: t.total });
  });
  if (newId) redirect(`/admin/quotations/${newId}`);
  return r;
}

export async function sendQuotationAction(form) {
  const user = await requireAction("finance.write");
  const qid = id.parse(form.get("id"));
  const q = await db.quotation.findUnique({ where: { id: qid }, include: { _count: { select: { items: true } } } });
  if (!q || q.status !== "DRAFT" || !q._count.items) fail("Only draft quotations with items can be sent.");
  await db.quotation.update({ where: { id: qid }, data: { status: "SENT" } });
  await audit(user.id, "quotation.send", "Quotation", qid);
  await notify.customer(q.customerId, "quotation.created", `Quotation ${q.number} is ready`, `${q.title}. Review and accept it in your portal.`, `/portal/quotations/${qid}`);
  revalidatePath(`/admin/quotations/${qid}`);
}

/** Generates an invoice from an accepted quotation, once. */
export async function invoiceFromQuotationAction(form) {
  const user = await requireAction("finance.write");
  const qid = id.parse(form.get("id"));
  const dueDays = z.coerce.number().int().min(0).max(120).parse(form.get("dueDays") || 14);
  const inv = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Quotation" WHERE id = ${qid} FOR UPDATE`;
    const q = await tx.quotation.findUnique({ where: { id: qid }, include: { items: true, invoices: { where: { isCreditNote: false } } } });
    if (!q || q.status !== "ACCEPTED") fail("Only accepted quotations can be invoiced.");
    if (q.invoices.length) fail("This quotation already has an invoice.");
    return tx.invoice.create({
      data: {
        number: await nextNumber(tx, "INV"), customerId: q.customerId, quotationId: q.id, currency: q.currency, discount: q.discount, taxRate: q.taxRate, subtotal: q.subtotal, total: q.total,
        dueDate: new Date(Date.now() + dueDays * 864e5), items: { create: q.items.map(({ description, quantity, unitPrice, sort }) => ({ description, quantity, unitPrice, sort })) },
      },
    });
  });
  await audit(user.id, "invoice.create", "Invoice", inv.id, { from: qid });
  await notify.customer(inv.customerId, "invoice.created", `Invoice ${inv.number}`, "A new invoice is available in your portal.", `/portal/invoices/${inv.id}`);
  redirect(`/admin/invoices/${inv.id}`);
}

export async function recordPaymentAction(_p, form) {
  return act(async () => {
    const user = await requireAction("finance.write");
    const d = z.object({ invoiceId: id, amount: z.string().regex(AMOUNT, "Enter an amount like 1500.00"), method: z.enum(["BANK_TRANSFER", "CASH", "CARD", "CHEQUE", "OTHER"]), reference: optionalText(120), receivedAt: optDate }).parse(entries(form));
    const amount = toCents(d.amount);
    if (amount <= 0n) fail("Amount must be more than zero.");
    const res = await db.$transaction(async (tx) => {
      // Row lock: two simultaneous payments cannot overpay the invoice.
      await tx.$queryRaw`SELECT id FROM "Invoice" WHERE id = ${d.invoiceId} FOR UPDATE`;
      const inv = await tx.invoice.findUnique({ where: { id: d.invoiceId } });
      if (!inv || !["ISSUED", "PARTIALLY_PAID"].includes(inv.status) || inv.isCreditNote) fail("This invoice cannot take payments.");
      const balance = toCents(inv.total.toString()) - toCents(inv.amountPaid.toString());
      if (amount > balance) fail(`Amount is more than the balance (${fromCents(balance)}).`);
      const paid = fromCents(toCents(inv.amountPaid.toString()) + amount);
      const p = await tx.payment.create({ data: { invoiceId: inv.id, amount: fromCents(amount), method: d.method, reference: d.reference, receivedAt: d.receivedAt || new Date(), recordedBy: user.id } });
      const receipt = await tx.receipt.create({ data: { number: await nextNumber(tx, "RCT"), paymentId: p.id } });
      await tx.invoice.update({ where: { id: inv.id }, data: { amountPaid: paid, status: invoiceStatusAfter(inv.total.toString(), paid) } });
      return { inv, receipt };
    });
    await audit(user.id, "payment.record", "Invoice", d.invoiceId, { amount: d.amount, method: d.method, receipt: res.receipt.number });
    await notify.customer(res.inv.customerId, "payment.confirmed", `Payment received for ${res.inv.number}`, `We recorded your payment of ${res.inv.currency} ${d.amount}. Receipt ${res.receipt.number}.`, `/portal/invoices/${res.inv.id}`);
    revalidatePath(`/admin/invoices/${d.invoiceId}`);
    return { ok: true, message: `Payment recorded. Receipt ${res.receipt.number} issued.` };
  });
}

export async function voidInvoiceAction(form) {
  const user = await requireAction("finance.write");
  const iid = id.parse(form.get("id"));
  const inv = await db.invoice.findUnique({ where: { id: iid }, include: { items: true } });
  if (!inv || inv.isCreditNote || inv.status === "VOID") fail("Invoice not found.");
  if (toCents(inv.amountPaid.toString()) > 0n) {
    // Paid invoices are never deleted: a credit note records the reversal.
    const cn = await db.$transaction(async (tx) => tx.invoice.create({ data: { number: await nextNumber(tx, "CRN"), customerId: inv.customerId, quotationId: inv.quotationId, currency: inv.currency, discount: inv.discount, taxRate: inv.taxRate, subtotal: inv.subtotal, total: inv.total, status: "ISSUED", isCreditNote: true, items: { create: inv.items.map(({ description, quantity, unitPrice, sort }) => ({ description: `Credit: ${description}`, quantity, unitPrice, sort })) } } }));
    await audit(user.id, "invoice.credit_note", "Invoice", iid, { creditNote: cn.number });
    redirect(`/admin/invoices/${cn.id}`);
  }
  await db.invoice.update({ where: { id: iid }, data: { status: "VOID" } });
  await audit(user.id, "invoice.void", "Invoice", iid);
  revalidatePath(`/admin/invoices/${iid}`);
}

/* ------------------------------ Tickets ------------------------------ */

async function assertTicket(user, ticketId) {
  const t = await db.supportTicket.findUnique({ where: { id: ticketId } });
  if (!t) fail("Ticket not found.");
  if (can(user, "tickets.read.all")) return t;
  const emp = await employeeFor(user);
  if (!emp || t.assigneeId !== emp.id) fail("This ticket is not assigned to you.");
  return t;
}

export async function staffReplyAction(_p, form) {
  return act(async () => {
    const user = await requireAction("tickets.reply");
    const d = z.object({ id, body: text(5000), internal: z.string().optional().transform((v) => v === "on"), status: z.enum(["OPEN", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED"]) }).parse(entries(form, ["files"]));
    const t = await assertTicket(user, d.id);
    const docs = [];
    for (const f of filesFrom(form)) {
      const s = await storeUpload(f);
      docs.push({ key: s.key, filename: s.filename, mime: s.mime, size: s.size, kind: d.internal ? "INTERNAL" : "ATTACHMENT", customerVisible: !d.internal, ticketId: t.id, projectId: t.projectId, uploadedBy: user.id });
    }
    await db.$transaction([
      db.ticketMessage.create({ data: { ticketId: t.id, authorId: user.id, body: d.body, fromStaff: true, internal: d.internal } }),
      db.supportTicket.update({ where: { id: t.id }, data: { status: d.status } }),
      ...(docs.length ? [db.document.createMany({ data: docs })] : []),
    ]);
    await audit(user.id, "ticket.reply", "SupportTicket", t.id, { internal: d.internal, status: d.status });
    if (!d.internal) await notify.customer(t.customerId, "ticket.reply", `Reply on ${t.number}`, t.subject, `/portal/tickets/${t.id}`);
    revalidatePath(`/admin/tickets/${t.id}`);
    return { ok: true, message: d.internal ? "Internal note added." : "Reply sent to the customer." };
  });
}

export async function assignTicketAction(form) {
  const user = await requireAction("tickets.read.all");
  const tid = id.parse(form.get("id"));
  const assigneeId = String(form.get("assigneeId") || "") || null;
  await db.supportTicket.update({ where: { id: tid }, data: { assigneeId } });
  if (assigneeId) await notify.employees([assigneeId], "ticket.new", "Ticket assigned to you", "Open the ticket to reply.", `/admin/tickets/${tid}`);
  await audit(user.id, "ticket.assign", "SupportTicket", tid, { assigneeId });
  revalidatePath(`/admin/tickets/${tid}`);
}

/* ------------------------------ Reviews ------------------------------ */

const REVIEW = ["PENDING", "PUBLISHED", "REJECTED", "REPORTED", "REMOVED"];

/** Moderators change status, the featured flag and the public reply. They cannot edit the rating or text. */
export async function moderateReviewAction(_p, form) {
  return act(async () => {
    const user = await requireAction("reviews.moderate");
    const d = z.object({ id, status: z.enum(REVIEW), reason: optionalText(500), reply: optionalText(2000), featured: z.string().optional().transform((v) => v === "on") }).parse(entries(form));
    const r = await db.review.findUnique({ where: { id: d.id } });
    if (!r) fail("Review not found.");
    if (["REJECTED", "REMOVED"].includes(d.status) && !d.reason) fail("Give a reason when rejecting or removing a review.");
    await db.$transaction([
      db.review.update({ where: { id: d.id }, data: { status: d.status, featured: d.status === "PUBLISHED" && d.featured, reply: d.reply, repliedAt: d.reply && d.reply !== r.reply ? new Date() : r.repliedAt } }),
      ...(d.status !== r.status ? [db.reviewModeration.create({ data: { reviewId: d.id, actorId: user.id, from: r.status, to: d.status, reason: d.reason } })] : []),
    ]);
    await audit(user.id, "review.moderate", "Review", d.id, { from: r.status, to: d.status, featured: d.featured });
    revalidatePath("/admin/reviews");
    revalidatePath("/reviews");
    revalidatePath("/");
    return { ok: true, message: "Review updated." };
  });
}

/** Invites every customer with a completed, unreviewed project, not only satisfied ones. */
export async function inviteReviewsAction() {
  const user = await requireAction("reviews.moderate");
  const projects = await db.project.findMany({ where: { status: "COMPLETED", deletedAt: null, reviews: { none: {} }, customer: { userId: { not: null } } }, select: { id: true, name: true, customerId: true } });
  for (const p of projects) await notify.customer(p.customerId, "review.invitation", `How did ${p.name} go?`, "We would value your honest review of this project. Positive and negative reviews are published alike after a standard check.", "/portal/reviews");
  await audit(user.id, "review.invite_all", "Review", null, { count: projects.length });
  revalidatePath("/admin/reviews");
}

/* ------------------------------ Content ------------------------------ */

const slug = (max) => z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens.").max(max);

export async function savePageAction(_p, form) {
  let newId;
  const r = await act(async () => {
    const user = await requireAction("content.write");
    const d = z.object({ id: z.string().max(40).optional(), slug: slug(80), title: text(160), body: z.string().max(100000), seoTitle: optionalText(70), seoDescription: optionalText(170), status: z.enum(["DRAFT", "PUBLISHED"]) }).parse(entries(form));
    const data = { slug: d.slug, title: d.title, body: d.body, seoTitle: d.seoTitle, seoDescription: d.seoDescription, status: d.status, publishedAt: d.status === "PUBLISHED" ? new Date() : null };
    const page = d.id ? await db.contentPage.update({ where: { id: d.id }, data }) : await db.contentPage.create({ data });
    await db.contentRevision.create({ data: { pageId: page.id, title: d.title, body: d.body, authorId: user.id } });
    await audit(user.id, d.id ? "content.update" : "content.create", "ContentPage", page.id, { status: d.status, slug: d.slug });
    revalidatePath("/sitemap.xml");
    revalidatePath(`/${d.slug}`);
    revalidatePath(`/pages/${d.slug}`);
    if (!d.id) newId = page.id;
    return { ok: true, message: d.status === "PUBLISHED" ? "Published." : "Draft saved." };
  });
  if (newId) redirect(`/admin/content/${newId}`);
  return r;
}

export async function restoreRevisionAction(form) {
  const user = await requireAction("content.write");
  const rev = await db.contentRevision.findUnique({ where: { id: id.parse(form.get("id")) } });
  if (!rev) fail("Revision not found.");
  await db.contentPage.update({ where: { id: rev.pageId }, data: { title: rev.title, body: rev.body, status: "DRAFT" } });
  await db.contentRevision.create({ data: { pageId: rev.pageId, title: rev.title, body: rev.body, authorId: user.id } });
  await audit(user.id, "content.restore", "ContentPage", rev.pageId, { revision: rev.id });
  redirect(`/admin/content/${rev.pageId}`);
}

export async function saveBlogAction(_p, form) {
  let newId;
  const r = await act(async () => {
    const user = await requireAction("content.write");
    const d = z.object({ id: z.string().max(40).optional(), slug: slug(100), title: text(160), excerpt: optionalText(300), body: z.string().min(1, "Write the post body.").max(100000), coverKey: optionalText(80), status: z.enum(["DRAFT", "PUBLISHED"]) }).parse(entries(form));
    const existing = d.id ? await db.blogPost.findUnique({ where: { id: d.id } }) : null;
    const data = { slug: d.slug, title: d.title, excerpt: d.excerpt, body: d.body, coverKey: d.coverKey, status: d.status, publishedAt: d.status === "PUBLISHED" ? existing?.publishedAt || new Date() : null };
    const post = d.id ? await db.blogPost.update({ where: { id: d.id }, data }) : await db.blogPost.create({ data: { ...data, authorId: user.id } });
    await audit(user.id, d.id ? "blog.update" : "blog.create", "BlogPost", post.id, { status: d.status });
    revalidatePath("/sitemap.xml");
    revalidatePath("/blog");
    revalidatePath(`/blog/${d.slug}`);
    if (!d.id) newId = post.id;
    return { ok: true, message: d.status === "PUBLISHED" ? "Published." : "Draft saved." };
  });
  if (newId) redirect(`/admin/blog/${newId}`);
  return r;
}

export async function uploadMediaAction(_p, form) {
  return act(async () => {
    const user = await requireAction("content.write");
    const files = filesFrom(form, "files", 10);
    if (!files.length) fail("Choose at least one image.");
    const alt = String(form.get("alt") || "").trim().slice(0, 200) || null;
    for (const f of files) {
      const s = await storeUpload(f, { visibility: "public", imagesOnly: true });
      await db.mediaAsset.create({ data: { key: s.key, filename: s.filename, mime: s.mime, size: s.size, width: s.width, height: s.height, alt, uploadedBy: user.id } });
    }
    await audit(user.id, "media.upload", "MediaAsset", null, { count: files.length });
    revalidatePath("/admin/media");
    return { ok: true, message: `${files.length} image(s) uploaded and converted to WebP.` };
  });
}

const SETTING_KEYS = ["home.hero"];

export async function saveSettingAction(_p, form) {
  return act(async () => {
    const user = await requireAction("content.write");
    const key = z.enum(SETTING_KEYS).parse(form.get("key"));
    const value = {};
    for (const [k, v] of form) if (k.startsWith("v_") && typeof v === "string") value[k.slice(2)] = v.trim().slice(0, 1000);
    for (const [k, v] of Object.entries(value)) if (/url|link|href/i.test(k) && v && !/^(https:\/\/|\/(?!\/))/.test(v)) fail(`${k} must be an https:// URL or a site path.`);
    await db.siteSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
    await audit(user.id, "setting.update", "SiteSetting", key);
    revalidatePath("/", "layout");
    return { ok: true, message: "Saved." };
  });
}

/* ------------------------------ Users, roles, team ------------------------------ */

async function superAdminCount() {
  return db.userRole.count({ where: { role: { key: "SUPER_ADMIN" }, user: { status: "ACTIVE", deletedAt: null } } });
}

export async function setUserRolesAction(_p, form) {
  return act(async () => {
    const user = await requireAction("roles.manage");
    const uid = id.parse(form.get("userId"));
    const keys = form.getAll("roles").map(String);
    const roles = await db.role.findMany({ where: { key: { in: keys } } });
    const target = await db.user.findUnique({ where: { id: uid }, include: { roles: { include: { role: true } } } });
    if (!target) fail("User not found.");
    const wasSuper = target.roles.some((r) => r.role.key === "SUPER_ADMIN");
    if (wasSuper && !keys.includes("SUPER_ADMIN") && (await superAdminCount()) <= 1) fail("At least one active Super Admin must remain.");
    await db.$transaction(async (tx) => {
      await tx.userRole.deleteMany({ where: { userId: uid } });
      await tx.userRole.createMany({ data: roles.map((r) => ({ userId: uid, roleId: r.id })) });
      if (roles.some((r) => r.key !== "CUSTOMER")) await tx.employee.upsert({ where: { userId: uid }, create: { userId: uid, jobTitle: "Team member" }, update: {} });
      await tx.user.update({ where: { id: uid }, data: { sessionVersion: { increment: 1 } } });
    });
    await audit(user.id, "user.roles", "User", uid, { from: target.roles.map((r) => r.role.key), to: keys });
    revalidatePath(`/admin/users/${uid}`);
    return { ok: true, message: "Roles saved. The user must sign in again." };
  });
}

export async function userStatusAction(form) {
  const user = await requireAction("users.manage");
  const uid = id.parse(form.get("userId"));
  const op = z.enum(["suspend", "activate", "revoke"]).parse(form.get("op"));
  if (uid === user.id && op === "suspend") fail("You cannot suspend your own account.");
  const target = await db.user.findUnique({ where: { id: uid }, include: { roles: { include: { role: true } } } });
  if (!target) fail("User not found.");
  if (op === "suspend" && target.roles.some((r) => r.role.key === "SUPER_ADMIN") && (await superAdminCount()) <= 1) fail("The last Super Admin cannot be suspended.");
  const data = op === "suspend" ? { status: "SUSPENDED", sessionVersion: { increment: 1 } } : op === "activate" ? { status: "ACTIVE", lockedUntil: null, failedLogins: 0 } : { sessionVersion: { increment: 1 } };
  await db.user.update({ where: { id: uid }, data });
  await audit(user.id, `user.${op}`, "User", uid);
  revalidatePath(`/admin/users/${uid}`);
}

export async function inviteStaffAction(_p, form) {
  return act(async () => {
    const user = await requireAction("roles.manage");
    const d = z.object({ name: text(80, 2), email: emailSchema, role: z.enum(["ADMIN", "PROJECT_MANAGER", "DEVELOPER", "FINANCE_MANAGER", "SUPPORT_AGENT", "CONTENT_MANAGER"]), jobTitle: text(80), department: optionalText(80) }).parse(entries(form));
    if (await db.user.findUnique({ where: { email: d.email } })) fail("An account with that email already exists. Change its roles from its user page.");
    const role = await db.role.findUnique({ where: { key: d.role } });
    // No password is set here: the person signs in with Google using this email, or uses "Forgot password".
    const u = await db.user.create({ data: { name: d.name, email: d.email, emailVerified: new Date(), roles: { create: { roleId: role.id } }, employee: { create: { jobTitle: d.jobTitle, department: d.department } } } });
    await audit(user.id, "user.invite_staff", "User", u.id, { role: d.role });
    revalidatePath("/admin/users");
    return { ok: true, message: `${d.email} was added. They can sign in with Google, or use "Forgot password" to set a password.` };
  });
}

export async function rolePermissionsAction(_p, form) {
  return act(async () => {
    const user = await requireAction("roles.manage");
    const roles = await db.role.findMany();
    const perms = await db.permission.findMany();
    await db.$transaction(async (tx) => {
      for (const r of roles) {
        if (r.key === "SUPER_ADMIN") continue; // always keeps full access, so nobody is locked out
        const want = perms.filter((p) => form.get(`${r.key}:${p.key}`) === "on");
        await tx.rolePermission.deleteMany({ where: { roleId: r.id } });
        await tx.rolePermission.createMany({ data: want.map((p) => ({ roleId: r.id, permissionId: p.id })) });
      }
    });
    await audit(user.id, "roles.permissions", "Role", null);
    revalidatePath("/admin/roles");
    return { ok: true, message: "Permissions saved. They apply on each user's next request." };
  });
}

export async function saveEmployeeAction(_p, form) {
  return act(async () => {
    const user = await requireAction("team.write");
    const d = z.object({ id, jobTitle: text(80), department: optionalText(80), phone: optionalText(30), active: z.string().optional().transform((v) => v === "on") }).parse(entries(form));
    await db.employee.update({ where: { id: d.id }, data: { jobTitle: d.jobTitle, department: d.department, phone: d.phone, active: d.active } });
    await audit(user.id, "employee.update", "Employee", d.id);
    revalidatePath("/admin/employees");
    return { ok: true, message: "Employee saved." };
  });
}

export async function integrationToggleAction(form) {
  const user = await requireAction("settings.manage");
  const key = z.enum(["google_reviews", "whatsapp_notifications"]).parse(form.get("key"));
  const enabled = form.get("enabled") === "on";
  await db.integrationSetting.upsert({ where: { key }, create: { key, enabled }, update: { enabled } });
  await audit(user.id, "integration.toggle", "IntegrationSetting", key, { enabled });
  revalidatePath("/admin/integrations");
}

/* ------------------------------ Portfolio ------------------------------ */

export async function savePortfolioAction(_p, form) {
  return act(async () => {
    const user = await requireAction("content.write");
    const data = z.object({
      title: text(160, 2), slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens."),
      summary: text(400, 10), body: optionalText(20000), imageKey: optionalText(200),
      status: z.enum(["DRAFT", "PUBLISHED"]), sort: z.coerce.number().int().min(0).max(999).default(0),
    }).parse(Object.fromEntries(form));
    // Publishing requires an explicit ownership / authorization confirmation.
    if (data.status === "PUBLISHED" && form.get("authorized") !== "on") fail("Confirm that SmartInnovate owns this project or is authorized to show it publicly.");
    if (data.imageKey && !(await db.mediaAsset.findUnique({ where: { key: data.imageKey } }))) fail("Choose an image from the Media library.");
    const pid = form.get("id") ? id.parse(form.get("id")) : null;
    const clash = await db.portfolioProject.findFirst({ where: { slug: data.slug, ...(pid ? { NOT: { id: pid } } : {}) } });
    if (clash || publishedProjects.some((p) => p.slug === data.slug)) fail("That slug is already used.");
    const row = { ...data, imageKey: data.imageKey || null, body: data.body || null };
    const saved = pid ? await db.portfolioProject.update({ where: { id: pid }, data: row }) : await db.portfolioProject.create({ data: row });
    await audit(user.id, pid ? "portfolio.update" : "portfolio.create", "PortfolioProject", saved.id, { status: data.status });
    revalidatePath("/sitemap.xml");
    revalidatePath("/projects");
    revalidatePath("/admin/portfolio");
    return { ok: true, message: "Saved." };
  });
}

/* ------------------------------ AI assistant ------------------------------ */

export async function saveAiSettingsAction(_p, form) {
  return act(async () => {
    const user = await requireAction("settings.manage");
    const { AI_DEFAULTS } = await import("../assistant");
    const num = (k, min, max) => z.coerce.number().int().min(min).max(max).parse(form.get(k));
    const model = (k) => z.string().trim().regex(/^[\w.:/-]{2,80}$/, "Invalid model name.").parse(form.get(k));
    const order = z.enum(["gemini-groq", "groq-gemini", "gemini", "groq"]).parse(form.get("order")).split("-");
    const config = {
      enabled: form.get("enabled") === "on",
      freeTierConfirmed: form.get("freeTierConfirmed") === "on",
      order,
      geminiModel: model("geminiModel"),
      groqModel: model("groqModel"),
      ollamaModel: model("ollamaModel"),
      globalDaily: num("globalDaily", 0, 100000),
      userDaily: num("userDaily", 0, 1000),
      guestDaily: num("guestDaily", 0, 1000),
      cacheDays: num("cacheDays", 0, 90),
    };
    await db.integrationSetting.upsert({ where: { key: "ai_assistant" }, create: { key: "ai_assistant", enabled: config.enabled, config: { ...AI_DEFAULTS, ...config } }, update: { enabled: config.enabled, config } });
    await audit(user.id, "ai.settings", "IntegrationSetting", "ai_assistant", { enabled: config.enabled, freeTierConfirmed: config.freeTierConfirmed, order });
    revalidatePath("/admin/ai");
    return { ok: true, message: "AI settings saved." };
  });
}

export async function clearAiCacheAction() {
  const user = await requireAction("settings.manage");
  const { count } = await db.aiCache.deleteMany({});
  await audit(user.id, "ai.cache.clear", "AiCache", null, { count });
  revalidatePath("/admin/ai");
}

/** Sends a fixed public test question to one provider, so the owner can see it works. */
export async function testAiProviderAction(_p, form) {
  return act(async () => {
    const user = await requireAction("settings.manage");
    const name = z.enum(["gemini", "groq", "ollama"]).parse(form.get("provider"));
    const { aiSettings } = await import("../assistant");
    const { runChain, _resetCooldowns } = await import("../../ai/router.js");
    const s = await aiSettings();
    const p = {
      gemini: { name, model: s.geminiModel, apiKey: process.env.GEMINI_API_KEY },
      groq: { name, model: s.groqModel, apiKey: process.env.GROQ_API_KEY },
      ollama: { name, model: s.ollamaModel, baseUrl: process.env.OLLAMA_BASE_URL },
    }[name];
    _resetCooldowns();
    const r = await runChain([p], { system: "Reply with one short sentence.", messages: [{ role: "user", content: "Say hello to the SmartInnovate team." }], maxTokens: 40 });
    await audit(user.id, "ai.test", "IntegrationSetting", name, { ok: r.ok, errors: r.errors });
    return r.ok ? { ok: true, message: `${name} (${p.model}) answered: “${r.text.slice(0, 120)}”` } : { ok: false, message: `${name} failed: ${r.errors.map((e) => e.kind + (e.status ? ` ${e.status}` : "")).join(", ")}` };
  });
}

/** Drafts a ticket reply with the PRIVATE Ollama server only. Never uses cloud providers. */
export async function draftTicketReplyAction(_p, form) {
  return act(async () => {
    const user = await requireAction("tickets.reply");
    const ticketId = id.parse(form.get("id"));
    const emp = await employeeFor(user);
    const t = await db.supportTicket.findFirst({
      where: { id: ticketId, ...(can(user, "tickets.read.all") ? {} : { assigneeId: emp?.id || "__none__" }) },
      include: { messages: { orderBy: { createdAt: "asc" }, take: 20 } },
    });
    if (!t) fail("Ticket not found.");
    const { askPrivate } = await import("../assistant");
    const convo = t.messages.map((m) => `${m.internal ? "INTERNAL NOTE" : m.fromStaff ? "STAFF" : "CUSTOMER"}: ${m.body}`).join("\n\n");
    const r = await askPrivate({
      actorId: user.id,
      system: "You draft polite, concise support replies for SmartInnovate staff. Do not invent facts, prices or dates. The staff member will review and edit the draft.",
      prompt: `Ticket subject: ${t.subject}\n\n${convo}\n\nDraft the next reply to the customer.`,
    });
    if (!r.ok) fail(r.message);
    await audit(user.id, "ai.private.draft", "SupportTicket", t.id);
    return { ok: true, message: "Draft ready (private AI). Review before sending.", draft: r.text };
  });
}
