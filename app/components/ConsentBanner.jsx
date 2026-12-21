"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CONSENT_KEY, GTM_ID } from "@/app/lib/analytics";

function updateConsent({ analytics, ads }) {
  window.dataLayer = window.dataLayer || [];
  // Consent Mode only accepts the gtag() Arguments shape, not a plain array.
  function gtag() { window.dataLayer.push(arguments); }
  gtag("consent", "update", {
    analytics_storage: analytics ? "granted" : "denied",
    ad_storage: ads ? "granted" : "denied",
    ad_user_data: ads ? "granted" : "denied",
    ad_personalization: ads ? "granted" : "denied",
  });
  window.dataLayer.push({ event: "consent_updated" });
}

export default function ConsentBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!GTM_ID) return;
    try {
      if (!localStorage.getItem(CONSENT_KEY)) setOpen(true);
    } catch {
      /* storage blocked: leave consent denied */
    }
  }, []);

  const save = (choice) => {
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify({ ...choice, ts: Date.now() }));
    } catch {}
    updateConsent(choice);
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-xl rounded-2xl border border-line bg-white p-5 shadow-lift sm:left-5 sm:right-auto sm:bottom-5"
    >
      <p className="text-sm text-ink-soft">
        We use analytics cookies to understand how visitors use this site and improve it. They stay off unless you
        accept. See our <Link href="/privacy" className="font-semibold text-brand-blue underline underline-offset-2">privacy policy</Link>.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary btn-sm" onClick={() => save({ analytics: true, ads: true })}>
          Accept all
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => save({ analytics: true, ads: false })}>
          Analytics only
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => save({ analytics: false, ads: false })}>
          Decline
        </button>
      </div>
    </div>
  );
}
