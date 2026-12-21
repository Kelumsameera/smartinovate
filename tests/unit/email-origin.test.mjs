import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { normalizeOrigin, resolveOrigin } from "../../app/lib/origin.js";
import { appOrigin } from "../../app/lib/server/origin.js";
import { sendMail, mailConfigured } from "../../app/lib/server/mailer.js";
const realFetch = globalThis.fetch;
const keys = ["AUTH_URL", "NEXT_PUBLIC_SITE_URL", "VERCEL_PROJECT_PRODUCTION_URL", "NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL", "NODE_ENV", "RESEND_API_KEY", "MAIL_FROM", "INQUIRY_EMAIL_FROM"];
const snapshot = Object.fromEntries(keys.map(k => [k, process.env[k]]));
afterEach(() => { globalThis.fetch = realFetch; for (const k of keys) snapshot[k] === undefined ? delete process.env[k] : process.env[k] = snapshot[k]; });
test("origin normalization rejects paths, credentials and unsafe schemes", () => {
  assert.equal(normalizeOrigin("project.vercel.app"), "https://project.vercel.app");
  for (const value of ["https://user:password@example.com", "https://example.com/a", "https://example.com/?q=1", "ftp://example.com", "javascript:alert(1)"]) assert.equal(normalizeOrigin(value), "");
  assert.equal(resolveOrigin("", "project.vercel.app"), "https://project.vercel.app");
});
test("auth and notification links use Vercel production origin when explicit URL is unset", () => {
  for (const k of keys) delete process.env[k];
  process.env.NODE_ENV = "production";
  assert.equal(appOrigin(), "");
  process.env.VERCEL_PROJECT_PRODUCTION_URL = "project.vercel.app";
  assert.equal(appOrigin(), "https://project.vercel.app");
  process.env.AUTH_URL = "https://www.example.com";
  assert.equal(appOrigin(), "https://www.example.com");
});
test("transactional mail uses provider outcomes without leaking provider body", async () => {
  process.env.RESEND_API_KEY = "re_test";
  process.env.MAIL_FROM = "SmartInnovate <onboarding@resend.dev>";
  assert.equal(mailConfigured(), true);
  let payload;
  globalThis.fetch = async (url, init) => { payload = JSON.parse(init.body); return new Response(JSON.stringify({id:"message-id"}), {status:200}); };
  assert.equal((await sendMail({to:"owner@example.com",subject:"Test",text:"Test"})).status,"sent");
  assert.equal(payload.from,"SmartInnovate <onboarding@resend.dev>");
  globalThis.fetch = async () => new Response(JSON.stringify({message:"private recipient"}), {status:403});
  assert.deepEqual(await sendMail({to:"owner@example.com",subject:"Test",text:"Test"}), {status:"failed",httpStatus:403,error:"HTTP 403"});
});
