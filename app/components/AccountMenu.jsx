"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LayoutDashboard, LogOut, Settings, User } from "lucide-react";

/**
 * Header account slot. Reads the session in the browser so public pages stay static.
 * Shows "Sign in" for visitors, an avatar menu for signed-in users.
 */
export default function AccountMenu({ compact = false }) {
  const [session, setSession] = useState(undefined);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    let live = true;
    fetch("/api/auth/session", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((s) => live && setSession(s?.user ? s : null)).catch(() => live && setSession(null));
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (e.key === "Escape" || (e.type === "pointerdown" && !ref.current?.contains(e.target))) setOpen(false); };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => { document.removeEventListener("keydown", close); document.removeEventListener("pointerdown", close); };
  }, [open]);

  if (session === undefined) return <span className="inline-block size-10" aria-hidden="true" />;
  if (!session) {
    return <Link href="/login" className={`btn btn-sm btn-secondary ${compact ? "w-full" : ""}`}>Sign in</Link>;
  }

  const u = session.user;
  const staff = u.permissions?.includes("admin.access");
  const dash = staff ? "/admin" : "/portal";
  const initials = (u.name || u.email || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2 rounded-full p-0.5 ring-1 ring-black/10 transition hover:ring-brand-blue/40">
        {u.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={u.image} alt="" width={36} height={36} referrerPolicy="no-referrer" className="size-9 rounded-full object-cover" />
        ) : (
          <span className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-blue to-brand-emerald text-sm font-bold text-white">{initials}</span>
        )}
        <span className="sr-only">Account menu for {u.name || u.email}</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-60 rounded-[1.25rem] border border-black/5 bg-white/95 p-2 shadow-lift backdrop-blur-xl">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold text-ink">{u.name || "Your account"}</p>
            <p className="truncate text-xs text-ink-soft">{u.email}</p>
          </div>
          <MenuLink href={dash} icon={LayoutDashboard}>Dashboard</MenuLink>
          <MenuLink href={`${dash}/profile`} icon={User}>Profile</MenuLink>
          <MenuLink href={`${dash}/settings`} icon={Settings}>Settings</MenuLink>
          <form action="/auth/logout" method="post">
            <button role="menuitem" type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50">
              <LogOut className="size-4" aria-hidden="true" /> Logout
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function MenuLink({ href, icon: I, children }) {
  return (
    <Link role="menuitem" href={href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-surface">
      <I className="size-4 text-ink-soft" aria-hidden="true" /> {children}
    </Link>
  );
}
