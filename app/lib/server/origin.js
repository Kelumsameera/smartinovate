import "server-only";
import { resolveOrigin } from "../origin.js";

/** Auth/notification links must use configured deployment origins, not incoming headers. */
export function appOrigin() {
  return resolveOrigin(
    process.env.AUTH_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL,
    process.env.NODE_ENV !== "production" ? "http://localhost:3000" : "",
  );
}
