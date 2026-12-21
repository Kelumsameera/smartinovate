// Runs the database integration tests against TEST_DATABASE_URL only.
// Applies migrations with `prisma migrate deploy` (non-destructive), then runs tests/db.
import { spawnSync } from "node:child_process";

const url = process.env.TEST_DATABASE_URL;
if (!url) {
  console.error("TEST_DATABASE_URL is not set. Point it at a disposable database (never production).");
  process.exit(1);
}
if (url === process.env.DATABASE_URL) {
  console.error("TEST_DATABASE_URL must differ from DATABASE_URL: the tests create and delete records.");
  process.exit(1);
}
const env = { ...process.env, DATABASE_URL: url, NODE_ENV: "test" };
const run = (cmd, args) => spawnSync(cmd, args, { stdio: "inherit", env, shell: process.platform === "win32" });
let r = run("npx", ["prisma", "migrate", "deploy"]);
if (r.status) process.exit(r.status);
r = run("node", ["--import", "./tests/db/register.mjs", "--test", "--test-concurrency=1", "tests/db/*.test.mjs"]);
process.exit(r.status ?? 1);
