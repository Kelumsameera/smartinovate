import Link from "next/link";
import AuthShell from "@/app/components/auth/AuthShell";
import { VerifyForm } from "@/app/components/auth/Forms";
import { ResendWithEmail } from "@/app/components/auth/Resend";

export const metadata = { title: "Verify email", robots: { index: false, follow: false } };

export default async function Verify({ searchParams }) {
  const { token } = await searchParams;
  return (
    <AuthShell title="Verify your email" subtitle="Confirm your address to activate your account." footer={<Link href="/login" className="font-semibold text-brand-blue hover:underline">Back to sign in</Link>}>
      {token ? <VerifyForm token={String(token)} /> : <p className="mb-4 text-ink-soft">Open the link from your verification email, or request a new one.</p>}
      <details className="mt-6 text-sm">
        <summary className="cursor-pointer font-semibold text-brand-blue">Need a new link?</summary>
        <div className="mt-3"><ResendWithEmail /></div>
      </details>
    </AuthShell>
  );
}
