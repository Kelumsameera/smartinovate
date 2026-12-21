import Link from "next/link";
import { redirect } from "next/navigation";
import AuthShell from "@/app/components/auth/AuthShell";
import GoogleButton, { Divider } from "@/app/components/auth/GoogleButton";
import { LoginForm } from "@/app/components/auth/Forms";
import { googleConfigured } from "@/auth";
import { currentUser } from "@/app/lib/server/session";
import { safeNext } from "@/app/lib/validation";

export const metadata = { title: "Sign in", robots: { index: false, follow: false } };

const errors = {
  suspended: "This account is suspended. Please contact SmartInnovate.",
  OAuthAccountNotLinked: "That Google account could not be linked. Sign in with your email and password.",
  AccessDenied: "Sign-in was not allowed. Google accounts must have a verified email address.",
};

export default async function Login({ searchParams }) {
  const sp = await searchParams;
  const next = safeNext(sp?.next);
  if (await currentUser()) redirect(`/auth/continue${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your SmartInnovate account." footer={<>New to SmartInnovate? <Link href="/register" className="font-semibold text-brand-blue hover:underline">Create an account</Link></>}>
      {sp?.reset && <p role="status" className="mb-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">Your password was changed. Sign in with the new password.</p>}
      {sp?.error && <p role="alert" className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">{errors[sp.error] || "Sign-in failed. Please try again."}</p>}
      <GoogleButton next={next} enabled={googleConfigured()} />
      <Divider />
      <LoginForm next={next} />
    </AuthShell>
  );
}
