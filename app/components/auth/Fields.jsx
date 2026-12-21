"use client";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";

export function Field({ label, name, type = "text", error, hint, autoComplete, required = true, defaultValue }) {
  const id = `f-${name}`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">{label}</label>
      <input id={id} name={name} type={type} required={required} autoComplete={autoComplete} defaultValue={defaultValue}
        aria-invalid={error ? "true" : undefined} aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined}
        className="field" />
      {hint && !error && <p id={`${id}-h`} className="mt-1 text-xs text-ink-soft">{hint}</p>}
      {error && <p id={`${id}-e`} className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function PasswordField({ label = "Password", name = "password", error, autoComplete = "current-password", hint }) {
  const [show, setShow] = useState(false);
  const id = `f-${name}`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">{label}</label>
      <div className="relative">
        <input id={id} name={name} type={show ? "text" : "password"} required autoComplete={autoComplete}
          aria-invalid={error ? "true" : undefined} aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined}
          className="field pr-12" />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}
          className="absolute inset-y-0 right-1 my-auto inline-flex size-10 items-center justify-center rounded-full text-ink-soft hover:bg-black/5">
          {show ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
        </button>
      </div>
      {hint && !error && <p id={`${id}-h`} className="mt-1 text-xs text-ink-soft">{hint}</p>}
      {error && <p id={`${id}-e`} className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function Submit({ children, className = "btn btn-primary w-full" }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-disabled={pending} className={className}>
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Notice({ state }) {
  if (!state?.message) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={`rounded-2xl px-4 py-3 text-sm ${state.ok ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" : "bg-red-50 text-red-700 ring-1 ring-red-200"}`}>
      {state.message}
    </p>
  );
}
