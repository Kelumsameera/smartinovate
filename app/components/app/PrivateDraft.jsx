"use client";
import { useActionState } from "react";
import { Lock } from "lucide-react";
import { Notice, Submit } from "@/app/components/auth/Fields";
import { draftTicketReplyAction } from "@/app/lib/server/actions/admin";

/** Drafts a reply with the private Ollama server. The draft is shown for staff to copy and edit. */
export default function PrivateDraft({ ticketId }) {
  const [state, action] = useActionState(draftTicketReplyAction, null);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={ticketId} />
      <Submit className="btn btn-sm btn-secondary"><Lock aria-hidden="true" className="size-4" />Draft reply with private AI</Submit>
      <Notice state={state} />
      {state?.draft && <textarea readOnly rows={6} value={state.draft} aria-label="AI draft" className="app-input w-full font-sans text-sm" />}
    </form>
  );
}
