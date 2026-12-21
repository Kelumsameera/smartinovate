import Link from "next/link";
import AuthShell from "@/app/components/auth/AuthShell";
import { ResetForm } from "@/app/components/auth/Forms";

export const metadata = { title: "Choose a new password", robots: { index: false, follow: false } };

export default async function Reset({ searchParams }) {
  const { token } = await searchParams;
  return (
    <AuthShell title="Choose a new password" subtitle="Changing your password signs you out on every device." footer={<Link href="/login" className="font-semibold text-brand-blue hover:underline">Back to sign in</Link>}>
      {token ? <ResetForm token={String(token)} /> : <p className="text-ink-soft">This link is missing its token. <Link href="/forgot-password" className="font-semibold text-brand-blue hover:underline">Request a new link</Link>.</p>}
    </AuthShell>
  );
}
