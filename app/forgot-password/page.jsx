import Link from "next/link";
import AuthShell from "@/app/components/auth/AuthShell";
import { ForgotForm } from "@/app/components/auth/Forms";

export const metadata = { title: "Forgot password", robots: { index: false, follow: false } };

export default function Forgot() {
  return (
    <AuthShell title="Reset your password" subtitle="Enter your account email and we will send you a reset link." footer={<Link href="/login" className="font-semibold text-brand-blue hover:underline">Back to sign in</Link>}>
      <ForgotForm />
    </AuthShell>
  );
}
