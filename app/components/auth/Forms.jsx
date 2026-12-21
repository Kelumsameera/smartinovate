"use client";
import { useActionState, useEffect } from "react";
import { track } from "@/app/lib/analytics";
import Link from "next/link";
import { Field, Notice, PasswordField, Submit } from "./Fields";
import { forgotPasswordAction, loginAction, registerAction, resendVerificationAction, resetPasswordAction, verifyEmailAction } from "@/app/lib/server/actions/auth";

export function LoginForm({ next }) {
  const [state, action] = useActionState(loginAction, null);
  return (
    <>
      <form action={action} className="space-y-4" noValidate>
        <input type="hidden" name="next" value={next || ""} />
        <Notice state={state} />
        <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={state?.email} />
        <PasswordField />
        <div className="flex justify-end text-sm"><Link href="/forgot-password" className="font-semibold text-brand-blue hover:underline">Forgot password?</Link></div>
        <Submit>Sign in</Submit>
      </form>
      {state?.unverified && <ResendVerification email={state.email} />}
    </>
  );
}

export function ResendVerification({ email }) {
  const [state, action] = useActionState(resendVerificationAction, null);
  return (
    <form action={action} className="mt-4 space-y-3">
      <input type="hidden" name="email" value={email || ""} />
      <Notice state={state} />
      <Submit className="btn btn-secondary w-full">Send a new verification link</Submit>
    </form>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState(registerAction, null);
  useEffect(() => { if (state?.ok) track("sign_up", { method: "password" }); }, [state]);
  if (state?.ok) return <Notice state={state} />;
  const e = state?.errors || {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <Notice state={state} />
      <Field label="Full name" name="name" autoComplete="name" error={e.name} />
      <Field label="Email" name="email" type="email" autoComplete="email" error={e.email} />
      <PasswordField label="Password" autoComplete="new-password" error={e.password} hint="At least 10 characters, with letters and a number." />
      <div>
        <label className="flex items-start gap-3 text-sm text-ink-soft">
          <input type="checkbox" name="terms" className="mt-0.5 size-5 rounded accent-brand-blue" aria-invalid={e.terms ? "true" : undefined} />
          <span>I agree to the <Link href="/terms" className="font-semibold text-brand-blue hover:underline">Terms and Conditions</Link> and <Link href="/privacy" className="font-semibold text-brand-blue hover:underline">Privacy Policy</Link>.</span>
        </label>
        {e.terms && <p className="mt-1 text-sm text-red-600">{e.terms}</p>}
      </div>
      <Submit>Create account</Submit>
    </form>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState(forgotPasswordAction, null);
  return (
    <form action={action} className="space-y-4" noValidate>
      <Notice state={state} />
      <Field label="Email" name="email" type="email" autoComplete="email" error={state?.errors?.email} />
      <Submit>Send reset link</Submit>
    </form>
  );
}

export function ResetForm({ token }) {
  const [state, action] = useActionState(resetPasswordAction, null);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="token" value={token} />
      <Notice state={state} />
      <PasswordField label="New password" autoComplete="new-password" error={state?.errors?.password} hint="At least 10 characters, with letters and a number." />
      <Submit>Save new password</Submit>
    </form>
  );
}

export function VerifyForm({ token }) {
  const [state, action] = useActionState(verifyEmailAction, null);
  if (state?.ok) return <div className="space-y-4"><Notice state={state} /><Link href="/login" className="btn btn-primary w-full">Sign in</Link></div>;
  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        <Notice state={state} />
        <Submit>Verify my email</Submit>
      </form>
    </div>
  );
}
