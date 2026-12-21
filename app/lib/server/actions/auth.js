"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { db } from "../db";
import { audit } from "../audit";
import { rateLimit } from "../rateLimit";
import { issueToken, consumeToken } from "../tokens";
import { brandedEmail, mailConfigured, sendMail } from "../mailer";
import { ensureCustomerProfile } from "../users";
import { emailSchema, fieldErrors, passwordSchema, safeNext } from "../../validation";
import { notify } from "../notify";

async function ip() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
}
async function baseUrl() {
  if (process.env.AUTH_URL) return process.env.AUTH_URL.replace(/\/$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") || "http"}://${h.get("host")}`;
}

async function sendAuthLink(user, purpose) {
  const token = await issueToken(user.id, purpose, purpose === "VERIFY_EMAIL" ? 24 * 60 : 30);
  const path = purpose === "VERIFY_EMAIL" ? "/verify-email" : "/reset-password";
  const url = `${await baseUrl()}${path}?token=${token}`;
  const copy = purpose === "VERIFY_EMAIL"
    ? { subject: "Verify your SmartInnovate account", heading: "Confirm your email", p: ["Confirm your email address to activate your SmartInnovate account. The link is valid for 24 hours."], label: "Verify email" }
    : { subject: "Reset your SmartInnovate password", heading: "Reset your password", p: ["We received a request to reset your password. The link is valid for 30 minutes. If you did not ask for this, you can ignore this email."], label: "Choose a new password" };
  const res = await sendMail({ to: user.email, subject: copy.subject, html: brandedEmail({ heading: copy.heading, paragraphs: copy.p, action: { url, label: copy.label } }), text: `${copy.p[0]}\n\n${url}` });
  if (res.status !== "sent" && process.env.NODE_ENV !== "production") {
    // Development only: email is not configured, so print the link to the server console.
    console.info(`[dev] ${purpose} link for ${user.email}: ${url}`);
  }
  return res.status;
}

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: emailSchema,
  password: passwordSchema,
  terms: z.literal("on", { errorMap: () => ({ message: "Please accept the terms to continue." }) }),
});

export async function registerAction(_prev, form) {
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed) };
  if (!rateLimit(`register:${await ip()}`, { limit: 5, windowMs: 3600000 }).ok) return { ok: false, message: "Too many attempts. Please try again later." };

  const { name, email, password } = parsed.data;
  const existing = await db.user.findUnique({ where: { email } });
  if (!existing) {
    const user = await db.user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 12) } });
    await ensureCustomerProfile(user.id);
    await audit(user.id, "user.register", "User", user.id, { method: "password" });
    await notify.staff("customer.registered", "New customer registration", `${name} created a customer account.`, "/admin/customers");
    await sendAuthLink(user, "VERIFY_EMAIL");
  }
  // Same answer whether or not the address was already registered.
  return {
    ok: true,
    message: mailConfigured()
      ? "Check your inbox for a link to verify your email address."
      : "Account created. Email delivery is not configured yet, so the verification link could not be emailed. Please contact SmartInnovate to activate your account.",
  };
}

export async function loginAction(_prev, form) {
  const email = String(form.get("email") || "");
  const password = String(form.get("password") || "");
  const next = safeNext(form.get("next"));
  try {
    await signIn("credentials", { email, password, redirectTo: `/auth/continue?m=password${next ? `&next=${encodeURIComponent(next)}` : ""}` });
  } catch (e) {
    if (e instanceof AuthError) {
      const code = e.code || e.type;
      const message = {
        locked: "Too many failed attempts. Your account is locked for 15 minutes.",
        unverified: "Please verify your email address first. We can send a new link.",
        rate_limited: "Too many attempts. Please wait a few minutes.",
      }[code] || "The email or password is incorrect.";
      return { ok: false, message, unverified: code === "unverified", email };
    }
    throw e; // redirect
  }
}

export async function googleAction(form) {
  const next = safeNext(form.get("next"));
  await signIn("google", { redirectTo: `/auth/continue?m=google${next ? `&next=${encodeURIComponent(next)}` : ""}` });
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}

export async function resendVerificationAction(_prev, form) {
  const parsed = emailSchema.safeParse(form.get("email"));
  if (!parsed.success) return { ok: false, message: "Enter a valid email address." };
  if (!rateLimit(`verify:${parsed.data}`, { limit: 3, windowMs: 3600000 }).ok) return { ok: false, message: "Too many requests. Try again later." };
  const user = await db.user.findUnique({ where: { email: parsed.data } });
  if (user && !user.emailVerified) await sendAuthLink(user, "VERIFY_EMAIL");
  return { ok: true, message: mailConfigured() ? "If that account needs verification, a new link is on its way." : "Email delivery is not configured yet. Please contact SmartInnovate." };
}

export async function verifyEmailAction(_prev, form) {
  const userId = await consumeToken(String(form.get("token") || ""), "VERIFY_EMAIL");
  if (!userId) return { ok: false, message: "This link is invalid or has expired. Request a new one below." };
  await db.user.update({ where: { id: userId }, data: { emailVerified: new Date() } });
  await audit(userId, "user.verify_email", "User", userId);
  return { ok: true, message: "Your email is verified. You can sign in now." };
}

export async function forgotPasswordAction(_prev, form) {
  const parsed = emailSchema.safeParse(form.get("email"));
  if (!parsed.success) return { ok: false, errors: { email: "Enter a valid email address." } };
  if (!rateLimit(`forgot:${await ip()}`, { limit: 5, windowMs: 3600000 }).ok) return { ok: false, message: "Too many requests. Try again later." };
  const user = await db.user.findUnique({ where: { email: parsed.data } });
  if (user && user.status === "ACTIVE" && !user.deletedAt) {
    await sendAuthLink(user, "RESET_PASSWORD");
    await audit(user.id, "auth.reset_requested", "User", user.id);
  }
  return { ok: true, message: mailConfigured() ? "If an account exists for that email, a reset link is on its way." : "Email delivery is not configured yet, so reset links cannot be sent. Please contact SmartInnovate." };
}

export async function resetPasswordAction(_prev, form) {
  const parsed = z.object({ token: z.string().min(10).max(100), password: passwordSchema }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed) };
  const userId = await consumeToken(parsed.data.token, "RESET_PASSWORD");
  if (!userId) return { ok: false, message: "This reset link is invalid or has expired." };
  // A new password signs the user out everywhere.
  await db.user.update({ where: { id: userId }, data: { passwordHash: await bcrypt.hash(parsed.data.password, 12), sessionVersion: { increment: 1 }, failedLogins: 0, lockedUntil: null, emailVerified: new Date() } });
  await audit(userId, "auth.password_reset", "User", userId);
  redirect("/login?reset=1");
}
