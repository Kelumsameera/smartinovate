/**
 * Inquiry schema shared by the browser form and the API route,
 * so both enforce exactly the same rules.
 */

export const BUDGET_OPTIONS = [
  "Not sure yet",
  "Under LKR 250,000",
  "LKR 250,000 – 750,000",
  "LKR 750,000 – 2,000,000",
  "Above LKR 2,000,000",
  "International project (USD)",
];

export const TIMELINE_OPTIONS = [
  "Flexible",
  "As soon as possible",
  "Within 1 month",
  "1–3 months",
  "3–6 months",
  "More than 6 months",
];

export const LIMITS = {
  name: 100,
  email: 254,
  phone: 25,
  company: 120,
  service: 80,
  description: 3000,
  budget: 60,
  timeline: 60,
};

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[A-Za-z]{2,}$/;
const PHONE_RE = /^\+?[0-9\s\-().]{7,25}$/;

function clean(v, max) {
  if (typeof v !== "string") return "";
  // strip control characters, collapse whitespace at the ends
  return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max + 1);
}

/**
 * Validate raw input. Returns { data, errors } where `errors` maps field -> message.
 * `allowedServices` restricts the service field to known options when provided.
 */
export function validateInquiry(raw, { allowedServices } = {}) {
  const r = raw && typeof raw === "object" ? raw : {};
  const data = {
    name: clean(r.name, LIMITS.name),
    email: clean(r.email, LIMITS.email).toLowerCase(),
    phone: clean(r.phone, LIMITS.phone),
    company: clean(r.company, LIMITS.company),
    service: clean(r.service, LIMITS.service),
    description: clean(r.description ?? r.message, LIMITS.description),
    budget: clean(r.budget, LIMITS.budget),
    timeline: clean(r.timeline, LIMITS.timeline),
    consent: r.consent === true || r.consent === "true" || r.consent === "on",
  };
  const errors = {};

  if (data.name.length < 2) errors.name = "Please enter your name.";
  else if (data.name.length > LIMITS.name) errors.name = `Name must be under ${LIMITS.name} characters.`;

  if (!data.email) errors.email = "Please enter your email address.";
  else if (data.email.length > LIMITS.email || !EMAIL_RE.test(data.email)) errors.email = "Please enter a valid email address.";

  if (data.phone && !PHONE_RE.test(data.phone)) errors.phone = "Please enter a valid phone number, e.g. +94 77 123 4567.";

  if (data.company.length > LIMITS.company) errors.company = "Company name is too long.";

  if (!data.service) errors.service = "Please choose the service you need.";
  else if (allowedServices && !allowedServices.includes(data.service)) errors.service = "Please choose a service from the list.";

  if (data.description.length < 20) errors.description = "Please describe your project in at least 20 characters.";
  else if (data.description.length > LIMITS.description) errors.description = `Please keep the description under ${LIMITS.description} characters.`;

  if (data.budget && !BUDGET_OPTIONS.includes(data.budget)) errors.budget = "Please choose a budget from the list.";
  if (data.timeline && !TIMELINE_OPTIONS.includes(data.timeline)) errors.timeline = "Please choose a timeline from the list.";

  if (!data.consent) errors.consent = "Please confirm we may use these details to respond to your inquiry.";

  return { data, errors };
}

/** Plain-text summary used for WhatsApp fallback messages. */
export function inquiryToText(d) {
  const lines = [
    "Hello SmartInnovate, I'd like to discuss a project.",
    "",
    `Name: ${d.name}`,
    d.company ? `Company: ${d.company}` : null,
    `Email: ${d.email}`,
    d.phone ? `Phone: ${d.phone}` : null,
    `Service: ${d.service}`,
    d.budget ? `Budget: ${d.budget}` : null,
    d.timeline ? `Timeline: ${d.timeline}` : null,
    "",
    d.description,
  ];
  return lines.filter((l) => l !== null).join("\n");
}
