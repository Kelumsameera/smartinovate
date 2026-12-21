// Privacy guard for the public AI assistant.
// Runs on the server before ANY text is sent to a cloud (free-tier) AI provider.
// Free tiers may use prompts to improve the provider's products, so only public,
// non-identifying text may leave the server.

const PATTERNS = [
  { kind: "email", re: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi },
  { kind: "card", re: /\b(?:\d[ -]?){13,19}\b/g },
  { kind: "nic", re: /\b(?:\d{9}[VvXx]|\d{12})\b/g }, // Sri Lankan NIC (old and new)
  { kind: "iban", re: /\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g },
  { kind: "secret", re: /\b(?:sk|pk|rk|gsk|AIza|ghp|xox[abp])[-_A-Za-z0-9]{12,}\b/g },
  { kind: "document", re: /\b(?:INV|QUO|RCP|TKT|CRN)-\d{4}-\d{3,}\b/gi }, // our invoice/quotation/ticket numbers
  { kind: "url-token", re: /[?&](?:token|key|code|password|secret)=[^\s&]+/gi },
  // Last, so IDs and card numbers are classified first.
  { kind: "phone", re: /(?:\+?\d[\d\s().-]{7,}\d)/g },
];

// Messages that ask about or contain confidential material are answered locally and never sent out.
const SENSITIVE = [
  /\b(pass ?word|passcode|pin code|otp|one[- ]time code|api key|secret key|private key|credentials?)\b/i,
  /\b(credit card|debit card|card number|cvv|cvc|bank account|account number|routing)\b/i,
  /\b(my invoice|my quotation|my payment|my project|my ticket|outstanding balance|amount due)\b/i,
  /මුරපදය|පාස්වර්ඩ්|කාඩ් අංකය|බැංකු ගිණුම|ඉන්වොයිසිය|මගේ ගෙවීම/,
];

/** Returns { text, redactions: [{kind,count}] } with personal data replaced by [kind]. */
export function redact(input) {
  let text = String(input ?? "");
  const redactions = [];
  for (const { kind, re } of PATTERNS) {
    let count = 0;
    text = text.replace(re, (m) => {
      // Short digit runs (years, quantities, prices) are not phone numbers.
      if (kind === "phone" && m.replace(/\D/g, "").length < 9) return m;
      count++;
      return `[${kind}]`;
    });
    if (count) redactions.push({ kind, count });
  }
  return { text, redactions };
}

/** True when the message is about confidential matters that must stay off cloud AI. */
export function isSensitive(input) {
  return SENSITIVE.some((re) => re.test(String(input ?? "")));
}

/**
 * Decides what may be sent to a cloud provider.
 * Returns { allowed, text, reason, redacted } — `text` is the redacted message.
 */
export function guardForCloud(input) {
  if (isSensitive(input)) return { allowed: false, reason: "sensitive", text: "", redacted: false };
  const { text, redactions } = redact(input);
  // Card numbers, IDs, secrets and our document numbers block the request entirely.
  if (redactions.some((r) => ["card", "nic", "iban", "secret", "document", "url-token"].includes(r.kind))) {
    return { allowed: false, reason: "confidential", text: "", redacted: true };
  }
  return { allowed: true, reason: null, text, redacted: redactions.length > 0 };
}
