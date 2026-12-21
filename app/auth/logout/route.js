import { signOut } from "@/auth";

// POST only, and Next.js/Auth.js check the origin, so a link cannot log someone out.
export async function POST(request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (origin && new URL(origin).host !== host) return new Response("Forbidden", { status: 403 });
  await signOut({ redirectTo: "/" });
}
