import { redirect } from "next/navigation";
import { currentUser } from "@/app/lib/server/session";
import { homeFor } from "@/app/lib/platform/rbac";
import { safeNext } from "@/app/lib/validation";

export const dynamic = "force-dynamic";

// Post-login router: the destination is decided from server-side permissions.
export default async function Continue({ searchParams }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const sp = await searchParams;
  const next = safeNext(sp?.next);
  const home = homeFor(user);
  const dest = next && (next.startsWith(home) || (!next.startsWith("/admin") && !next.startsWith("/portal"))) ? next : home;
  // A one-time marker lets the client send a "login" analytics event (method only, no identity).
  const method = ["password", "google"].includes(sp?.m) ? sp.m : null;
  redirect(method ? `${dest}${dest.includes("?") ? "&" : "?"}si_login=${method}` : dest);
}
