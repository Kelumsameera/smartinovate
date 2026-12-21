"use client";
import { useActionState } from "react";
import { resendVerificationAction } from "@/app/lib/server/actions/auth";
import { Field, Notice, Submit } from "./Fields";

export function ResendWithEmail() {
  const [state, action] = useActionState(resendVerificationAction, null);
  return (
    <form action={action} className="space-y-3">
      <Notice state={state} />
      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Submit className="btn btn-secondary w-full">Send verification link</Submit>
    </form>
  );
}
