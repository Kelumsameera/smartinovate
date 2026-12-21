// Public company knowledge for the AI assistant and the offline FAQ fallback.
// Everything here is already published on the website. Do not add customer,
// pricing, staff or internal project information to this file.
import { site } from "../site.js";
import { services } from "../services.js";
import { solutions } from "../solutions.js";

export const isSinhala = (text) => /[\u0D80-\u0DFF]/.test(String(text ?? ""));

export function publicKnowledge() {
  return [
    `Company: ${site.name} — ${site.tagline}. ${site.description}`,
    `Location: ${site.address.full}.`,
    `Contact: phone/WhatsApp ${site.phone.display}, email ${site.email}, website ${site.url}.`,
    "Ways to start a project: the free consultation form at /get-started, the contact page /contact, or WhatsApp.",
    "Customers can create an account to follow projects, approve quotations, view invoices and open support tickets in the customer portal (/portal).",
    "Services:",
    ...services.map((s) => `- ${s.title}: ${s.summary}`),
    "Packaged solutions:",
    ...solutions.map((s) => `- ${s.title}: ${s.summary}`),
    "Case studies are listed at /projects. Customer reviews are at /reviews.",
    "Pricing depends on scope; SmartInnovate gives a free consultation and a written quotation. Never quote a price.",
  ].join("\n");
}

export function systemPrompt(lang) {
  return [
    "You are the SmartInnovate website assistant. Help visitors understand SmartInnovate's services and how to start a project.",
    "Rules:",
    "- Use ONLY the company information below. If something is not covered, say you are not sure and suggest WhatsApp or the contact form.",
    "- Never invent prices, timelines, clients, project results, partnerships, certifications or opening hours.",
    "- Do not ask for or repeat personal details, passwords, card numbers or invoice details. For account, invoice or project questions, direct the user to the customer portal or WhatsApp.",
    "- Be concise: at most about 120 words, plain text, short paragraphs or simple '-' lists.",
    lang === "si"
      ? "- Reply in Sinhala (සිංහල), using clear everyday Sinhala. Technical terms may stay in English."
      : "- Reply in English unless the user writes in Sinhala.",
    "",
    "Company information:",
    publicKnowledge(),
  ].join("\n");
}

const wa = site.whatsapp.display;

/** Local FAQ: used for instant answers to common questions and when every AI provider is unavailable. */
export const FAQ = [
  {
    id: "contact",
    keys: ["contact", "phone", "call", "whatsapp", "email", "reach", "number", "අමතන්න", "දුරකථන", "ඇමතුම", "වට්ස්ඇප්", "ඊමේල්", "සම්බන්ධ"],
    en: `You can reach SmartInnovate on WhatsApp or phone at ${wa}, or by email at ${site.email}. You can also use the form at /contact.`,
    si: `SmartInnovate අමතන්න WhatsApp හෝ දුරකථනයෙන් ${wa}, නැත්නම් ${site.email} ට ඊමේල් කරන්න. /contact පිටුවේ පෝරමයත් භාවිතා කළ හැකියි.`,
  },
  {
    id: "location",
    keys: ["where", "location", "address", "office", "located", "panadura", "කොහෙද", "ලිපිනය", "කාර්යාලය", "පානදුර"],
    en: `SmartInnovate is located at ${site.address.full}.`,
    si: `SmartInnovate පිහිටා ඇත්තේ ${site.address.full} හි.`,
  },
  {
    id: "price",
    keys: ["price", "cost", "how much", "budget", "quote", "quotation", "rate", "මිල", "ගාස්තු", "කීයද", "වියදම", "කොටේෂන්"],
    en: "Every project is priced on its scope, so we don't publish fixed prices. Tell us what you need through the free consultation form at /get-started or on WhatsApp, and we'll send a written quotation.",
    si: "සෑම ව්‍යාපෘතියකම මිල එහි විෂය පථය අනුව තීරණය වන නිසා ස්ථාවර මිල ගණන් නැහැ. /get-started හි නොමිලේ උපදේශන පෝරමය හෝ WhatsApp හරහා ඔබේ අවශ්‍යතාවය කියන්න, අපි ලිඛිත quotation එකක් එවන්නම්.",
  },
  {
    id: "services",
    keys: ["service", "services", "what do you do", "offer", "build", "develop", "සේවා", "මොනවද කරන්නේ", "හදනවද", "සංවර්ධනය"],
    en: `SmartInnovate builds ${services.map((s) => s.short).join(", ")}. See /services for details.`,
    si: `SmartInnovate custom software, websites, mobile apps, e-commerce, ERP සහ POS, industrial automation, IoT, cloud, IT consulting සහ AI විසඳුම් සපයනවා. විස්තර /services හි.`,
  },
  {
    id: "start",
    keys: ["start", "begin", "consultation", "new project", "hire", "ආරම්භ", "පටන්", "ව්‍යාපෘතියක්", "උපදේශන"],
    en: "To start, fill in the free consultation form at /get-started or message us on WhatsApp. We'll discuss your requirements and send a proposal.",
    si: "ආරම්භ කිරීමට /get-started හි නොමිලේ උපදේශන පෝරමය පුරවන්න, නැත්නම් WhatsApp මඟින් පණිවිඩයක් එවන්න. අපි ඔබේ අවශ්‍යතා සාකච්ඡා කර යෝජනාවක් එවන්නම්.",
  },
  {
    id: "portfolio",
    keys: ["portfolio", "projects", "work", "examples", "case study", "clients", "ව්‍යාපෘති", "කළ වැඩ", "උදාහරණ"],
    en: "You can see our case studies, with real screenshots, at /projects. Customer reviews are at /reviews.",
    si: "අපගේ case studies සැබෑ screenshots සමඟ /projects හි බලන්න. පාරිභෝගික reviews /reviews හි ඇත.",
  },
  {
    id: "account",
    keys: ["invoice", "my project", "account", "login", "portal", "payment", "ticket", "ඉන්වොයිසි", "ගිණුම", "ගෙවීම", "පෝටලය"],
    en: "For your projects, quotations, invoices and support tickets, sign in to the customer portal at /portal. For anything urgent, message us on WhatsApp. Please don't share account or payment details in this chat.",
    si: "ඔබේ ව්‍යාපෘති, quotations, invoices සහ support tickets සඳහා /portal හි customer portal එකට ලොග් වන්න. හදිසි දේවල් සඳහා WhatsApp කරන්න. කරුණාකර ගිණුම් හෝ ගෙවීම් විස්තර මෙම chat එකේ බෙදා නොගන්න.",
  },
];

const norm = (t) => String(t ?? "").toLowerCase().replace(/\s+/g, " ").trim();

/** Best FAQ entry for a question, with a 0..1 score. */
export function matchFaq(question) {
  const q = norm(question);
  let best = null, score = 0;
  for (const f of FAQ) {
    const hits = f.keys.filter((k) => q.includes(k)).length;
    const s = hits ? Math.min(1, 0.5 + hits * 0.25) : 0;
    if (s > score) { best = f; score = s; }
  }
  return best ? { entry: best, score } : null;
}

export function faqAnswer(entry, lang) {
  return lang === "si" ? entry.si : entry.en;
}

export const SENSITIVE_REPLY = {
  en: `For your privacy, I can't handle passwords, payment details, invoices or private project information in this chat. Please sign in to the customer portal (/portal) or message us on WhatsApp at ${wa}.`,
  si: `ඔබේ පෞද්ගලිකත්වය සඳහා, මුරපද, ගෙවීම් විස්තර, invoices හෝ පෞද්ගලික ව්‍යාපෘති තොරතුරු මෙම chat එකේ හසුරුවන්න බැහැ. කරුණාකර customer portal (/portal) එකට ලොග් වන්න, නැත්නම් WhatsApp ${wa} අමතන්න.`,
};

export const OFFLINE_REPLY = {
  en: `Our AI assistant is resting right now. You can browse /services, use the form at /get-started, or chat with our team on WhatsApp at ${wa}.`,
  si: `අපේ AI සහායකයා මේ මොහොතේ ලබා ගත නොහැක. /services බලන්න, /get-started පෝරමය භාවිතා කරන්න, නැත්නම් WhatsApp ${wa} හරහා අපේ කණ්ඩායම සමඟ කතා කරන්න.`,
};

export const LIMIT_REPLY = {
  en: `You've reached today's limit for the AI assistant. Our team is happy to help on WhatsApp at ${wa}.`,
  si: `අද දින AI සහායක සීමාව ඉක්මවා ඇත. WhatsApp ${wa} හරහා අපේ කණ්ඩායම ඔබට උදව් කරයි.`,
};
