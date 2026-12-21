import "server-only";
import { Forbidden } from "./session";
import { UploadError } from "./storage";

/** Runs a server action body and turns expected failures into a form state. */
export async function act(fn) {
  try {
    return (await fn()) ?? { ok: true };
  } catch (e) {
    if (e?.digest?.startsWith?.("NEXT_")) throw e; // redirect / notFound
    if (e instanceof Forbidden || e instanceof UploadError || e?.expose) return { ok: false, message: e.message };
    if (e?.name === "ZodError") return { ok: false, message: e.issues?.[0]?.message || "Please check the form." };
    if (e?.code === "P2002") return { ok: false, message: "That record already exists." };
    console.error("[action]", e);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}

export function fail(message) {
  const e = new Error(message);
  e.expose = true;
  throw e;
}
