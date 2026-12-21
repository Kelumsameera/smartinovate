import { test } from "node:test";
import assert from "node:assert/strict";
import { ROLES, ROLE_PERMISSIONS, PERMISSIONS, permissionsFor, can, homeFor } from "../../app/lib/platform/rbac.js";
import { toCents, fromCents, lineCents, computeTotals, invoiceStatusAfter } from "../../app/lib/platform/money.js";
import { renderMarkdown } from "../../app/lib/markdown.js";
import { safeNext, passwordSchema, emailSchema } from "../../app/lib/validation.js";
import { sniff } from "../../app/lib/server/storage.js";

/* ---------------- RBAC ---------------- */

test("every role maps only to known permissions", () => {
  const known = new Set(Object.keys(PERMISSIONS));
  for (const role of ROLES) for (const p of ROLE_PERMISSIONS[role]) assert.ok(known.has(p), `${role}: unknown ${p}`);
});

test("customers get only portal access", () => {
  assert.deepEqual(permissionsFor(["CUSTOMER"]), ["portal.access"]);
  const user = { permissions: permissionsFor(["CUSTOMER"]) };
  assert.equal(can(user, "admin.access"), false);
  assert.equal(homeFor(user), "/portal");
});

test("only Super Admin can manage roles, users and audit logs", () => {
  for (const role of ROLES) {
    const perms = ROLE_PERMISSIONS[role];
    const sensitive = ["roles.manage", "users.manage", "audit.read"].filter((p) => perms.includes(p));
    if (role === "SUPER_ADMIN") assert.equal(sensitive.length, 3);
    else assert.deepEqual(sensitive, [], `${role} must not have ${sensitive}`);
  }
});

test("developers cannot read finance or all projects", () => {
  const dev = { permissions: permissionsFor(["DEVELOPER"]) };
  assert.equal(can(dev, "finance.read"), false);
  assert.equal(can(dev, "projects.read.all"), false);
  assert.equal(can(dev, "tasks.update.assigned"), true);
});

test("staff land in admin; no user lands nowhere", () => {
  assert.equal(homeFor({ permissions: permissionsFor(["SUPPORT_AGENT"]) }), "/admin");
  assert.equal(homeFor(null), "/");
  assert.equal(can(undefined, "admin.access"), false);
});

/* ---------------- Money ---------------- */

test("amounts round-trip without floating point error", () => {
  assert.equal(fromCents(toCents("0.1") + toCents("0.2")), "0.30");
  assert.equal(fromCents(toCents("1250")), "1250.00");
  assert.equal(fromCents(toCents("-3.5")), "-3.50");
  assert.equal(toCents("1.005"), 101n); // half-up on the third decimal
  assert.throws(() => toCents("1e3"));
  assert.throws(() => toCents("abc"));
});

test("line totals multiply quantity and price exactly", () => {
  assert.equal(lineCents("3", "19.99"), 5997n);
  assert.equal(lineCents("0.5", "0.01"), 1n); // 0.005 rounds half-up
});

test("totals apply discount before tax", () => {
  const t = computeTotals([{ quantity: "2", unitPrice: "1000" }, { quantity: "1", unitPrice: "500.50" }], { discount: "500.50", taxRate: "18" });
  assert.deepEqual(t, { subtotal: "2500.50", discount: "500.50", tax: "360.00", total: "2360.00" });
});

test("discount larger than subtotal or bad tax is rejected", () => {
  assert.throws(() => computeTotals([{ quantity: "1", unitPrice: "10" }], { discount: "11" }));
  assert.throws(() => computeTotals([{ quantity: "1", unitPrice: "10" }], { taxRate: "101" }));
});

test("invoice status follows payments", () => {
  assert.equal(invoiceStatusAfter("100.00", "0"), "ISSUED");
  assert.equal(invoiceStatusAfter("100.00", "40"), "PARTIALLY_PAID");
  assert.equal(invoiceStatusAfter("100.00", "100.00"), "PAID");
});

/* ---------------- Markdown ---------------- */

test("markdown escapes HTML and scripts", () => {
  const html = renderMarkdown('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>');
  assert.ok(!html.includes("<script"));
  assert.ok(!html.includes("<img"));
  assert.ok(html.includes("&lt;script&gt;"));
});

test("markdown links allow only safe schemes", () => {
  assert.ok(renderMarkdown("[ok](https://example.com)").includes('href="https://example.com"'));
  assert.ok(!renderMarkdown("[x](javascript:alert(1))").includes("href=\"javascript"));
  assert.ok(!renderMarkdown("[x](data:text/html,hi)").includes("href=\"data"));
});

test("markdown renders headings, lists and emphasis", () => {
  const html = renderMarkdown("## Title\n\n- one\n- **two**\n\n*it*");
  assert.match(html, /<h3>Title<\/h3>/); // headings shift down one level below the page title
  assert.match(html, /<li>one<\/li>/);
  assert.match(html, /<strong>two<\/strong>/);
  assert.match(html, /<em>it<\/em>/);
});

/* ---------------- Validation ---------------- */

test("safeNext blocks open redirects", () => {
  assert.equal(safeNext("/portal/projects"), "/portal/projects");
  assert.equal(safeNext("//evil.example"), null);
  assert.equal(safeNext("/\\evil.example"), null);
  assert.equal(safeNext("https://evil.example"), null);
  assert.equal(safeNext(undefined), null);
});

test("password policy requires length, a letter and a digit", () => {
  assert.equal(passwordSchema.safeParse("short1").success, false);
  assert.equal(passwordSchema.safeParse("onlyletters").success, false);
  assert.equal(passwordSchema.safeParse("1234567890").success, false);
  assert.equal(passwordSchema.safeParse("good-pass-123").success, true);
});

test("emails are normalised", () => {
  assert.equal(emailSchema.parse("  Person@Example.COM "), "person@example.com");
  assert.equal(emailSchema.safeParse("not-an-email").success, false);
});

/* ---------------- Upload sniffing ---------------- */

test("file types are detected from content, not the name", () => {
  assert.equal(sniff(Buffer.from("%PDF-1.7\n")).mime, "application/pdf");
  assert.equal(sniff(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0])).mime, "image/png");
  assert.equal(sniff(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0])).mime, "image/jpeg");
  assert.equal(sniff(Buffer.from("<html><script>alert(1)</script>")), null);
  assert.equal(sniff(Buffer.from("MZ\x90\x00")), null); // Windows executable
});
