// Node resolve hook for running Next.js server modules in tests:
// maps "@/x" to the project root and adds ".js" to extensionless relative imports.
import { pathToFileURL } from "node:url";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = pathToFileURL(path.resolve(".") + path.sep).href;

// Modules that only make sense inside a Next.js request are replaced with inert stubs.
const STUBS = {
  "server-only": "export {};",
  "@/auth": "export const auth = async () => null; export const signIn = async () => {}; export const signOut = async () => {}; export const googleConfigured = () => false;",
};

export async function resolve(specifier, context, next) {
  if (STUBS[specifier] !== undefined) return { url: `data:text/javascript,${encodeURIComponent(STUBS[specifier])}`, shortCircuit: true };
  let s = specifier;
  if (s.startsWith("@/")) s = new URL(s.slice(2), root).href;
  if ((s.startsWith(".") || s.startsWith("file:")) && !path.extname(s.split("?")[0])) {
    const base = s.startsWith("file:") ? s : new URL(s, context.parentURL).href;
    for (const ext of [".js", ".jsx", "/index.js"]) {
      if (existsSync(fileURLToPath(base + ext))) return next(base + ext, context);
    }
  }
  // Bare "next/..." subpaths without extensions (next has no exports map).
  if (/^next\/[a-z-]+$/.test(s)) return next(`${s}.js`, context);
  return next(s, context);
}
