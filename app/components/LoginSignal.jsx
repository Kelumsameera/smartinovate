"use client";
import { useEffect } from "react";
import { track } from "@/app/lib/analytics";

/** Sends the "login" analytics event once after sign-in, then removes the marker from the URL. */
export default function LoginSignal() {
  useEffect(() => {
    const url = new URL(window.location.href);
    const method = url.searchParams.get("si_login");
    if (!method) return;
    if (method === "password" || method === "google") track("login", { method });
    url.searchParams.delete("si_login");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, []);
  return null;
}
