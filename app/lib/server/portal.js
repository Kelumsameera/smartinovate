import "server-only";
import { notFound, redirect } from "next/navigation";
import { requirePage, customerFor } from "./session";
import { can } from "../platform/rbac";

/** Every portal page starts here: the signed-in user's own customer record scopes all queries. */
export async function portalContext(path = "/portal") {
  const user = await requirePage(null, path);
  const customer = can(user, "portal.access") ? await customerFor(user) : null;
  if (!customer) {
    // Staff accounts have no customer record; send them to their workspace instead of a 404.
    if (can(user, "admin.access")) redirect("/admin");
    notFound();
  }
  return { user, customer };
}
