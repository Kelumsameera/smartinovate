"use client";
import { usePathname } from "next/navigation";

const APP_PREFIXES = ["/admin", "/portal", "/login", "/register", "/forgot-password", "/reset-password", "/verify-email", "/auth/"];

/** Hides the public website chrome (navbar, footer, WhatsApp button) inside the app and auth screens. */
export default function ChromeGate({ children }) {
  const path = usePathname() || "/";
  if (APP_PREFIXES.some((p) => path === p || path.startsWith(p.endsWith("/") ? p : p + "/"))) return null;
  return children;
}
