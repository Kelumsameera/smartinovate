import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db } from "../../app/lib/server/db.js";
import { canReadDocument, canReadFinance } from "../../app/lib/server/access.js";
import { staffProjectFilter } from "../../app/lib/server/session.js";
import { nextNumber } from "../../app/lib/server/numbering.js";
import { permissionsFor } from "../../app/lib/platform/rbac.js";

// Every record created here carries this tag so cleanup removes only test data.
const tag = `t${randomUUID().slice(0, 8)}`;
const ids = {};

async function mkUser(name, roles) {
  const u = await db.user.create({ data: { email: `${name}-${tag}@example.test`, name, emailVerified: new Date() } });
  return { ...u, permissions: permissionsFor(roles) };
}

before(async () => {
  ids.alice = await mkUser("alice", ["CUSTOMER"]);
  ids.bob = await mkUser("bob", ["CUSTOMER"]);
  ids.dev = await mkUser("dev", ["DEVELOPER"]);
  ids.otherDev = await mkUser("otherdev", ["DEVELOPER"]);
  ids.fin = await mkUser("fin", ["FINANCE_MANAGER"]);
  ids.aliceC = await db.customer.create({ data: { userId: ids.alice.id, contactName: "Alice", email: ids.alice.email } });
  ids.bobC = await db.customer.create({ data: { userId: ids.bob.id, contactName: "Bob", email: ids.bob.email } });
  ids.devE = await db.employee.create({ data: { userId: ids.dev.id, jobTitle: "Developer" } });
  ids.otherDevE = await db.employee.create({ data: { userId: ids.otherDev.id, jobTitle: "Developer" } });
  ids.project = await db.project.create({ data: { code: `P-${tag}`, name: "Alice project", customerId: ids.aliceC.id, status: "COMPLETED", members: { create: { employeeId: ids.devE.id, role: "Developer" } } } });
  ids.visibleDoc = await db.document.create({ data: { filename: "spec.pdf", key: `${tag}/a`, mime: "application/pdf", size: 10, kind: "DELIVERABLE", customerVisible: true, projectId: ids.project.id, uploadedBy: ids.dev.id } });
  ids.internalDoc = await db.document.create({ data: { filename: "notes.pdf", key: `${tag}/b`, mime: "application/pdf", size: 10, kind: "INTERNAL", customerVisible: false, projectId: ids.project.id, uploadedBy: ids.dev.id } });
});

after(async () => {
  await db.review.deleteMany({ where: { customerId: { in: [ids.aliceC.id, ids.bobC.id] } } });
  await db.document.deleteMany({ where: { key: { startsWith: tag } } });
  await db.projectMember.deleteMany({ where: { projectId: ids.project.id } });
  await db.project.deleteMany({ where: { id: ids.project.id } });
  await db.counter.deleteMany({ where: { key: { startsWith: `T${tag}` } } });
  await db.employee.deleteMany({ where: { id: { in: [ids.devE.id, ids.otherDevE.id] } } });
  await db.customer.deleteMany({ where: { id: { in: [ids.aliceC.id, ids.bobC.id] } } });
  await db.user.deleteMany({ where: { email: { endsWith: `-${tag}@example.test` } } });
  await db.$disconnect();
});

test("a customer can read their own customer-visible project document", async () => {
  assert.equal(await canReadDocument(ids.alice, ids.visibleDoc), true);
});

test("a customer can never read internal documents, even on their own project", async () => {
  assert.equal(await canReadDocument(ids.alice, ids.internalDoc), false);
});

test("another customer cannot read the document", async () => {
  assert.equal(await canReadDocument(ids.bob, ids.visibleDoc), false);
});

test("staff read documents only on projects they are assigned to", async () => {
  assert.equal(await canReadDocument(ids.dev, ids.internalDoc), true);
  assert.equal(await canReadDocument(ids.otherDev, ids.internalDoc), false);
});

test("project scoping hides unassigned projects from developers", async () => {
  const mine = await db.project.count({ where: { id: ids.project.id, ...(await staffProjectFilter(ids.dev)) } });
  const other = await db.project.count({ where: { id: ids.project.id, ...(await staffProjectFilter(ids.otherDev)) } });
  assert.equal(mine, 1);
  assert.equal(other, 0);
});

test("finance documents: owner and finance staff only", async () => {
  assert.equal(await canReadFinance(ids.alice, ids.aliceC.id), true);
  assert.equal(await canReadFinance(ids.bob, ids.aliceC.id), false);
  assert.equal(await canReadFinance(ids.dev, ids.aliceC.id), false);
  assert.equal(await canReadFinance(ids.fin, ids.aliceC.id), true);
});

test("a customer can leave only one review per project", async () => {
  await db.review.create({ data: { customerId: ids.aliceC.id, projectId: ids.project.id, rating: 4, body: "Good work overall." } });
  await assert.rejects(
    db.review.create({ data: { customerId: ids.aliceC.id, projectId: ids.project.id, rating: 5, body: "Second try." } }),
    (e) => e.code === "P2002"
  );
});

test("document numbers stay unique under concurrency", async () => {
  const prefix = `T${tag}`;
  const nums = await Promise.all(Array.from({ length: 10 }, () => db.$transaction((tx) => nextNumber(tx, prefix))));
  assert.equal(new Set(nums).size, 10);
});
