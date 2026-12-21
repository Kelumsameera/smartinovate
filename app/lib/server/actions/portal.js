"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "../db";
import { audit } from "../audit";
import { act, fail } from "../act";
import { notify } from "../notify";
import { nextNumber } from "../numbering";
import { requireAction, customerFor } from "../session";
import { filesFrom, storeUpload } from "../storage";
import { rateLimit } from "../rateLimit";
import { text, optionalText } from "../../validation";
import { NOTIFICATION_EVENTS } from "../notify-events";

async function ctx() {
  const user = await requireAction("portal.access");
  const customer = await customerFor(user);
  if (!customer) fail("Your customer profile is not set up yet.");
  return { user, customer };
}

async function attach(form, base, userId) {
  const out = [];
  for (const f of filesFrom(form)) {
    const s = await storeUpload(f, { visibility: "private" });
    out.push({ ...base, key: s.key, filename: s.filename, mime: s.mime, size: s.size, uploadedBy: userId, customerVisible: true });
  }
  return out;
}

export async function requestProjectAction(_prev, form) {
  return act(async () => {
    const { user, customer } = await ctx();
    if (!rateLimit(`req:${user.id}`, { limit: 10, windowMs: 3600000 }).ok) fail("Too many requests. Please try again later.");
    const d = z.object({ service: text(120), title: text(140, 3), requirements: text(5000, 20), budget: optionalText(60), timeline: optionalText(60) }).parse(Object.fromEntries([...form].filter(([k]) => k !== "files")));
    const req = await db.projectRequest.create({ data: { ...d, customerId: customer.id } });
    const docs = await attach(form, { requestId: req.id, kind: "REFERENCE" }, user.id);
    if (docs.length) await db.document.createMany({ data: docs });
    // Also enters the CRM pipeline as a lead.
    await db.inquiry.create({ data: { name: customer.contactName, email: customer.email, phone: customer.phone, company: customer.companyName, service: d.service, budget: d.budget, timeline: d.timeline, message: `${d.title}\n\n${d.requirements}`, source: "PORTAL", customerId: customer.id } });
    await audit(user.id, "project_request.create", "ProjectRequest", req.id);
    await notify.staff("project.requested", "New project request", `${customer.companyName || customer.contactName}: ${d.title}`, "/admin/leads");
    revalidatePath("/portal/requests");
    return { ok: true, message: "Your request was sent. We will review it and reply with next steps." };
  });
}

export async function decideQuotationAction(_prev, form) {
  return act(async () => {
    const { user, customer } = await ctx();
    const { id, decision, note } = z.object({ id: z.string().min(1).max(40), decision: z.enum(["ACCEPTED", "DECLINED", "REVISION_REQUESTED"]), note: optionalText(2000) }).parse(Object.fromEntries(form));
    const q = await db.quotation.findFirst({ where: { id, customerId: customer.id } });
    if (!q) fail("Quotation not found.");
    if (q.status !== "SENT") fail("This quotation is no longer awaiting a decision.");
    if (q.validUntil && q.validUntil < new Date()) {
      await db.quotation.update({ where: { id }, data: { status: "EXPIRED" } });
      fail("This quotation has expired. Please request a revision.");
    }
    if (decision === "REVISION_REQUESTED" && !note) fail("Please describe the changes you need.");
    // Conditional update so a double click cannot record two decisions.
    const { count } = await db.quotation.updateMany({ where: { id, status: "SENT" }, data: { status: decision, decisionNote: note, decidedAt: new Date() } });
    if (count !== 1) fail("This quotation was already decided.");
    await audit(user.id, `quotation.${decision.toLowerCase()}`, "Quotation", id, { number: q.number });
    await notify.staff("quotation.decided", `Quotation ${q.number} ${decision === "ACCEPTED" ? "accepted" : decision === "DECLINED" ? "declined" : "needs revision"}`, `${customer.companyName || customer.contactName} responded to ${q.number}.`, `/admin/quotations/${id}`);
    revalidatePath(`/portal/quotations/${id}`);
    return { ok: true, message: decision === "ACCEPTED" ? "Thank you. Your acceptance has been recorded." : decision === "DECLINED" ? "Your decision has been recorded." : "Your revision request was sent." };
  });
}

export async function createTicketAction(_prev, form) {
  let id;
  const res = await act(async () => {
    const { user, customer } = await ctx();
    if (!rateLimit(`ticket:${user.id}`, { limit: 10, windowMs: 3600000 }).ok) fail("Too many tickets. Please try again later.");
    const d = z.object({ subject: text(160, 3), body: text(5000, 5), priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]), projectId: z.string().max(40).optional().transform((v) => v || null) }).parse(Object.fromEntries([...form].filter(([k]) => k !== "files")));
    if (d.projectId && !(await db.project.findFirst({ where: { id: d.projectId, customerId: customer.id, deletedAt: null } }))) fail("Project not found.");
    const docs = filesFrom(form).length ? await attach(form, { kind: "ATTACHMENT" }, user.id) : [];
    const t = await db.$transaction(async (tx) => {
      const number = await nextNumber(tx, "TCK");
      const ticket = await tx.supportTicket.create({ data: { number, customerId: customer.id, projectId: d.projectId, subject: d.subject, priority: d.priority, messages: { create: { authorId: user.id, body: d.body } } } });
      if (docs.length) await tx.document.createMany({ data: docs.map((x) => ({ ...x, ticketId: ticket.id, projectId: d.projectId })) });
      return ticket;
    });
    id = t.id;
    await audit(user.id, "ticket.create", "SupportTicket", t.id);
    await notify.staff("ticket.new", `New support ticket ${t.number}`, d.subject, `/admin/tickets/${t.id}`);
  });
  if (id) redirect(`/portal/tickets/${id}`);
  return res;
}

export async function replyTicketAction(_prev, form) {
  return act(async () => {
    const { user, customer } = await ctx();
    const { id, body } = z.object({ id: z.string().max(40), body: text(5000, 1) }).parse(Object.fromEntries([...form].filter(([k]) => k !== "files")));
    const t = await db.supportTicket.findFirst({ where: { id, customerId: customer.id } });
    if (!t) fail("Ticket not found.");
    if (t.status === "CLOSED") fail("This ticket is closed. Please open a new one.");
    const docs = filesFrom(form).length ? await attach(form, { kind: "ATTACHMENT", ticketId: id, projectId: t.projectId }, user.id) : [];
    await db.$transaction([
      db.ticketMessage.create({ data: { ticketId: id, authorId: user.id, body } }),
      db.supportTicket.update({ where: { id }, data: { status: t.status === "RESOLVED" || t.status === "WAITING_CUSTOMER" ? "OPEN" : t.status } }),
      ...(docs.length ? [db.document.createMany({ data: docs })] : []),
    ]);
    if (t.assigneeId) await notify.employees([t.assigneeId], "ticket.reply", `Customer replied on ${t.number}`, t.subject, `/admin/tickets/${id}`);
    else await notify.staff("ticket.reply", `Customer replied on ${t.number}`, t.subject, `/admin/tickets/${id}`);
    revalidatePath(`/portal/tickets/${id}`);
    return { ok: true, message: "Reply sent." };
  });
}

const reviewSchema = z.object({
  projectId: z.string().min(1).max(40),
  rating: z.coerce.number().int().min(1, "Choose a rating.").max(5),
  title: optionalText(120),
  body: text(3000, 20),
});

export async function saveReviewAction(_prev, form) {
  return act(async () => {
    const { user, customer } = await ctx();
    const d = reviewSchema.parse(Object.fromEntries(form));
    // Only completed projects that belong to this customer can be reviewed.
    const project = await db.project.findFirst({ where: { id: d.projectId, customerId: customer.id, status: "COMPLETED", deletedAt: null } });
    if (!project) fail("You can review only your own completed projects.");
    const existing = await db.review.findUnique({ where: { customerId_projectId: { customerId: customer.id, projectId: d.projectId } } });
    if (existing && existing.status === "REMOVED") fail("This review was removed by moderation and cannot be edited.");
    const review = existing
      ? await db.review.update({ where: { id: existing.id }, data: { rating: d.rating, title: d.title, body: d.body, status: "PENDING", featured: false } })
      : await db.review.create({ data: { ...d, customerId: customer.id } });
    await db.reviewModeration.create({ data: { reviewId: review.id, actorId: user.id, from: existing?.status || "PENDING", to: "PENDING", reason: existing ? "Edited by customer" : "Submitted" } });
    await audit(user.id, existing ? "review.edit" : "review.create", "Review", review.id);
    await notify.staff("review.new", "New customer review to moderate", `${d.rating}★ on ${project.name}`, "/admin/reviews");
    revalidatePath("/portal/reviews");
    return { ok: true, message: existing ? "Your review was updated and is waiting for moderation." : "Thank you. Your review is waiting for moderation." };
  });
}

export async function deleteReviewAction(form) {
  const { user, customer } = await ctx();
  const id = String(form.get("id") || "");
  const r = await db.review.findFirst({ where: { id, customerId: customer.id } });
  if (r) {
    await db.review.delete({ where: { id } });
    await audit(user.id, "review.delete", "Review", id, { by: "customer" });
  }
  revalidatePath("/portal/reviews");
}

export async function markAllReadAction() {
  const user = await requireAction(null);
  await db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/portal/notifications");
  revalidatePath("/admin/notifications");
}

export async function updateProfileAction(_prev, form) {
  return act(async () => {
    const user = await requireAction(null);
    const d = z.object({ name: text(80, 2), phone: optionalText(30), companyName: optionalText(120), address: optionalText(300) }).parse(Object.fromEntries(form));
    await db.user.update({ where: { id: user.id }, data: { name: d.name } });
    const c = await db.customer.findUnique({ where: { userId: user.id } });
    if (c) await db.customer.update({ where: { id: c.id }, data: { contactName: d.name, phone: d.phone, companyName: d.companyName, address: d.address } });
    const e = await db.employee.findUnique({ where: { userId: user.id } });
    if (e) await db.employee.update({ where: { id: e.id }, data: { phone: d.phone } });
    await audit(user.id, "profile.update", "User", user.id);
    return { ok: true, message: "Profile saved." };
  });
}

export async function savePreferencesAction(_prev, form) {
  return act(async () => {
    const user = await requireAction(null);
    for (const event of NOTIFICATION_EVENTS) {
      const email = form.get(`email:${event}`) === "on";
      const whatsapp = form.get(`wa:${event}`) === "on";
      await db.notificationPreference.upsert({ where: { userId_event: { userId: user.id, event } }, create: { userId: user.id, event, email, whatsapp }, update: { email, whatsapp } });
    }
    return { ok: true, message: "Notification preferences saved." };
  });
}

export async function signOutEverywhereAction() {
  const user = await requireAction(null);
  await db.user.update({ where: { id: user.id }, data: { sessionVersion: { increment: 1 } } });
  await audit(user.id, "auth.revoke_all", "User", user.id);
  redirect("/login");
}
