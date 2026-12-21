import Link from "next/link";
import AuthShell from "@/app/components/auth/AuthShell";
import GoogleButton, { Divider } from "@/app/components/auth/GoogleButton";
import { RegisterForm } from "@/app/components/auth/Forms";
import { googleConfigured } from "@/auth";

export const metadata = { title: "Create an account", robots: { index: false, follow: false } };

export default function Register() {
  return (
    <AuthShell title="Create your account" subtitle="Track projects, approve quotations and get support in one place." footer={<>Already have an account? <Link href="/login" className="font-semibold text-brand-blue hover:underline">Sign in</Link></>}>
      <GoogleButton enabled={googleConfigured()} />
      <Divider />
      <RegisterForm />
    </AuthShell>
  );
}
