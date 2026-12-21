import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(128, "Use at most 128 characters.")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Use letters and at least one number.");

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.").max(200);

/** Only same-site relative paths are accepted as post-login destinations. */
export function safeNext(next) {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next.slice(0, 300);
}

export function fieldErrors(result) {
  const out = {};
  for (const i of result.error.issues) out[i.path[0]] ??= i.message;
  return out;
}

/** Plain text only: strips control characters and trims. Rendered by React, so HTML is escaped. */
export const text = (max, min = 1) => z.string().trim().min(min, "This field is required.").max(max).transform((v) => v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ""));
export const optionalText = (max) => z.string().trim().max(max).optional().transform((v) => (v ? v : null));
