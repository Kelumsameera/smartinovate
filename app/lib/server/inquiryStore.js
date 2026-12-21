import "server-only";

/**
 * Saves a delivered website inquiry as a CRM lead and alerts staff in-app.
 * Best effort: a database problem never changes the response the visitor gets,
 * because email/WhatsApp delivery has already succeeded or failed on its own.
 */
export async function persistInquiry(data, meta, deliveredVia) {
  if (!process.env.DATABASE_URL) return null;
  try {
    const { db } = await import("./db.js");
    const lead = await db.inquiry.create({
      data: {
        name: data.name, email: data.email, phone: data.phone || null, company: data.company || null,
        service: data.service || null, budget: data.budget || null, timeline: data.timeline || null,
        message: data.description, source: "WEBSITE_FORM", deliveredVia,
      },
    });
    const { notify } = await import("./notify.js");
    await notify.staff("inquiry.new", `New lead: ${data.service || "website inquiry"}`, `${data.name}${data.company ? `, ${data.company}` : ""}`, `/admin/leads/${lead.id}`).catch(() => {});
    return lead.id;
  } catch (e) {
    console.error("[inquiry] could not save lead", meta.id, e?.code || e?.name);
    return null;
  }
}
