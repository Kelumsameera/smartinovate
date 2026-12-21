"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, AlertTriangle, Loader2, Send } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { validateInquiry, inquiryToText, BUDGET_OPTIONS, TIMELINE_OPTIONS, LIMITS } from "@/app/lib/inquiry";
import { serviceOptions } from "@/app/lib/services";
import { whatsappLink } from "@/app/lib/site";
import { track } from "@/app/lib/analytics";

const empty = { name: "", email: "", phone: "", company: "", service: "", description: "", budget: "", timeline: "", consent: false };
const ORDER = ["name", "email", "phone", "company", "service", "description", "budget", "timeline", "consent"];

function Field({ id, label, error, optional, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label} {optional ? <span className="font-normal text-ink-muted">(optional)</span> : <span aria-hidden="true" className="text-[#b71c1c]">*</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-xs text-ink-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  );
}

/**
 * Project inquiry form.
 * - Validates in the browser with the same rules as the server.
 * - Only shows success once the server confirms a delivery channel accepted it.
 * - Offers WhatsApp (pre-filled) whenever online delivery is unavailable or fails.
 */
export default function InquiryForm({ defaultService = "", formId = "inquiry", compact = false }) {
  const uid = useId();
  const id = (n) => `${uid}-${n}`;
  const [values, setValues] = useState({ ...empty, service: serviceOptions.includes(defaultService) ? defaultService : "" });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | submitting | success | error
  const [serverMsg, setServerMsg] = useState("");
  const [offerWhatsApp, setOfferWhatsApp] = useState(false);
  const startedAt = useRef(0);
  const started = useRef(false);
  const statusRef = useRef(null);
  const formRef = useRef(null);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const set = (name) => (e) => {
    const v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setValues((s) => ({ ...s, [name]: v }));
    if (errors[name]) setErrors((s) => ({ ...s, [name]: undefined }));
    if (!started.current) {
      started.current = true;
      track("quote_start", { form: formId, location: "form_first_input" });
    }
  };

  const focusFirstError = (errs) => {
    const first = ORDER.find((k) => errs[k]);
    if (first) formRef.current?.querySelector(`[name="${first}"]`)?.focus();
  };

  async function onSubmit(e) {
    e.preventDefault();
    if (status === "submitting") return; // prevent duplicate submissions

    const { errors: errs } = validateInquiry(values);
    if (Object.keys(errs).length) {
      setErrors(errs);
      setStatus("idle");
      focusFirstError(errs);
      return;
    }

    setStatus("submitting");
    setServerMsg("");
    setOfferWhatsApp(false);
    const honeypot = formRef.current?.elements.namedItem("website")?.value || "";

    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, website: honeypot, startedAt: startedAt.current }),
        signal: AbortSignal.timeout(20000),
      });
      let body = null;
      try { body = await res.json(); } catch {}

      if (res.ok && body?.ok) {
        setStatus("success");
        track("quote_submit", { form: formId, service: values.service });
        if (body.delivered?.length) {
          track("generate_lead", { form: formId, service: values.service, method: body.delivered.join(",") });
        }
        setTimeout(() => statusRef.current?.focus(), 50);
        return;
      }

      if (res.status === 422 && body?.errors) {
        setErrors(body.errors);
        setStatus("idle");
        focusFirstError(body.errors);
        return;
      }

      setStatus("error");
      setServerMsg(body?.message || "Something went wrong while sending your inquiry.");
      setOfferWhatsApp(true);
    } catch {
      setStatus("error");
      setServerMsg("We couldn’t reach our server. Please check your connection and try again, or send your inquiry on WhatsApp.");
      setOfferWhatsApp(true);
    }
    setTimeout(() => statusRef.current?.focus(), 50);
  }

  const waHref = whatsappLink(inquiryToText({ ...values, service: values.service || "Not specified" }));
  const aria = (name) => ({
    "aria-invalid": errors[name] ? "true" : undefined,
    "aria-describedby": errors[name] ? `${id(name)}-error` : undefined,
  });

  if (status === "success") {
    return (
      <div ref={statusRef} tabIndex={-1} role="status" className="rounded-2xl border border-brand-emerald/30 bg-[#effbf5] p-8 text-center outline-none">
        <CheckCircle2 aria-hidden="true" className="mx-auto size-12 text-brand-emerald-dark" />
        <h3 className="mt-4 text-2xl font-bold">Thank you — we’ve received your inquiry</h3>
        <p className="mx-auto mt-3 max-w-md text-ink-soft">
          Our team will review your requirements and reply to <strong>{values.email}</strong>. For anything urgent, message
          us on WhatsApp.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" onClick={() => track("whatsapp_click", { location: "form_success" })} className="btn btn-whatsapp">
            <FaWhatsapp aria-hidden="true" className="size-5" /> WhatsApp us
          </a>
          <Link href="/projects" className="btn btn-secondary">Browse our projects</Link>
        </div>
      </div>
    );
  }

  const submitting = status === "submitting";

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate aria-busy={submitting} className="space-y-5">
      {status === "error" && (
        <div ref={statusRef} tabIndex={-1} role="alert" className="rounded-xl border border-[#f5c2c2] bg-[#fff5f5] p-4 outline-none">
          <div className="flex gap-3">
            <AlertTriangle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[#b71c1c]" />
            <div>
              <p className="font-semibold text-[#7f1d1d]">Your inquiry was not sent</p>
              <p className="mt-1 text-sm text-[#7f1d1d]">{serverMsg}</p>
              {offerWhatsApp && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track("whatsapp_click", { location: "form_fallback", form: formId })}
                  className="btn btn-whatsapp btn-sm mt-3"
                >
                  <FaWhatsapp aria-hidden="true" className="size-4" /> Send these details on WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {Object.keys(errors).some((k) => errors[k]) && status !== "error" && (
        <p role="alert" className="text-sm font-semibold text-[#b71c1c]">Please correct the highlighted fields.</p>
      )}

      {/* Honeypot: hidden from people and assistive technology */}
      <div aria-hidden="true" inert className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor={id("website")}>Leave this field empty</label>
        <input id={id("website")} name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={id("name")} label="Full name" error={errors.name}>
          <input id={id("name")} name="name" className="field" autoComplete="name" maxLength={LIMITS.name} value={values.name} onChange={set("name")} {...aria("name")} />
        </Field>
        <Field id={id("email")} label="Email" error={errors.email}>
          <input id={id("email")} name="email" type="email" className="field" autoComplete="email" maxLength={LIMITS.email} value={values.email} onChange={set("email")} {...aria("email")} />
        </Field>
        <Field id={id("phone")} label="Phone / WhatsApp" optional error={errors.phone}>
          <input id={id("phone")} name="phone" type="tel" className="field" autoComplete="tel" inputMode="tel" placeholder="+94 77 123 4567" maxLength={LIMITS.phone} value={values.phone} onChange={set("phone")} {...aria("phone")} />
        </Field>
        <Field id={id("company")} label="Company" optional error={errors.company}>
          <input id={id("company")} name="company" className="field" autoComplete="organization" maxLength={LIMITS.company} value={values.company} onChange={set("company")} {...aria("company")} />
        </Field>
      </div>

      <Field id={id("service")} label="Service required" error={errors.service}>
        <select id={id("service")} name="service" className="field" value={values.service} onChange={set("service")} {...aria("service")}>
          <option value="">Select a service…</option>
          {serviceOptions.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </Field>

      <Field id={id("description")} label="Project description" error={errors.description} hint="What do you want to build, who will use it, and any systems it must connect to.">
        <textarea
          id={id("description")}
          name="description"
          rows={compact ? 4 : 6}
          className="field"
          maxLength={LIMITS.description}
          value={values.description}
          onChange={set("description")}
          {...aria("description")}
          aria-describedby={errors.description ? `${id("description")}-error` : `${id("description")}-hint`}
        />
      </Field>

      {!compact && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={id("budget")} label="Estimated budget" optional error={errors.budget}>
            <select id={id("budget")} name="budget" className="field" value={values.budget} onChange={set("budget")} {...aria("budget")}>
              <option value="">Select…</option>
              {BUDGET_OPTIONS.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </Field>
          <Field id={id("timeline")} label="Timeline" optional error={errors.timeline}>
            <select id={id("timeline")} name="timeline" className="field" value={values.timeline} onChange={set("timeline")} {...aria("timeline")}>
              <option value="">Select…</option>
              {TIMELINE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
        </div>
      )}

      <div>
        <div className="flex gap-3">
          <input
            id={id("consent")}
            name="consent"
            type="checkbox"
            checked={values.consent}
            onChange={set("consent")}
            className="mt-1 size-5 shrink-0 accent-brand-blue"
            {...aria("consent")}
          />
          <label htmlFor={id("consent")} className="text-sm text-ink-soft">
            I agree that SmartInnovate may use these details to respond to my inquiry, as described in the{" "}
            <Link href="/privacy" className="font-semibold text-brand-blue underline underline-offset-2">privacy policy</Link>.
            <span aria-hidden="true" className="text-[#b71c1c]"> *</span>
          </label>
        </div>
        {errors.consent && <p id={`${id("consent")}-error`} className="field-error">{errors.consent}</p>}
      </div>

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
        <button type="submit" disabled={submitting} className="btn btn-primary sm:min-w-52">
          {submitting ? (
            <><Loader2 aria-hidden="true" className="size-4 animate-spin" /> Sending…</>
          ) : (
            <><Send aria-hidden="true" className="size-4" /> Send inquiry</>
          )}
        </button>
        <p className="text-xs text-ink-muted">Fields marked * are required.</p>
      </div>
    </form>
  );
}
