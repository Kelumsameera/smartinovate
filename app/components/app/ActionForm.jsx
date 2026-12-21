"use client";
import { useActionState, useEffect, useRef } from "react";
import { Notice, Submit } from "@/app/components/auth/Fields";
import { track } from "@/app/lib/analytics";

/** Form bound to a server action returning { ok, message }. Resets on success when `reset` is set. */
export default function ActionForm({ action, children, submit = "Save", submitClass = "btn btn-primary", className = "space-y-4", reset = false, multipart = false, hideOnSuccess = false, event = null }) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef(null);
  useEffect(() => { if (state?.ok && reset) ref.current?.reset(); }, [state, reset]);
  // Analytics: event name only, never form contents.
  useEffect(() => { if (state?.ok && event) track(event, { location: "portal" }); }, [state, event]);
  if (state?.ok && hideOnSuccess) return <Notice state={state} />;
  return (
    <form ref={ref} action={formAction} className={className} encType={multipart ? "multipart/form-data" : undefined}>
      <Notice state={state} />
      {children}
      {submit && <div><Submit className={submitClass}>{submit}</Submit></div>}
    </form>
  );
}

export function ConfirmButton({ children, message = "Are you sure?", className = "btn btn-sm btn-secondary" }) {
  return (
    <button type="submit" className={className} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>{children}</button>
  );
}
