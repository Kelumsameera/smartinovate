import Link from "next/link";
import Image from "next/image";
import { shot } from "@/app/lib/projects";
import { Laptop, Phone } from "@/app/components/ui/Devices";

/** Split-screen auth layout: real product screens on a dark stage, form on the right. */
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside aria-hidden="true" className="relative hidden overflow-hidden bg-navy-950 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_30%_20%,rgb(8_120_209/0.35),transparent),radial-gradient(50%_40%_at_80%_90%,rgb(0_184_107/0.25),transparent)]" />
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:48px_48px]" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Image src="/brand/logo-full-light.webp" alt="" width={1676} height={470} className="h-12 w-auto self-start" priority />
          <div className="auth-stage relative mx-auto w-full max-w-xl">
            <div className="auth-tilt">
              <Laptop shot={shot("gate-pass-management-system", "dashboard", "laptop")} alt="" sizes="560px" />
              <Phone shot={shot("learning-management-system", "mobile-home", "phone")} alt="" className="absolute -right-4 -bottom-8 w-[24%]" />
            </div>
          </div>
          <div>
            <p className="font-display text-3xl font-bold text-white">One account for your projects, quotations, invoices and support.</p>
            <p className="mt-3 text-white/60">SmartInnovate — Intelligent Innovation Solutions</p>
          </div>
        </div>
      </aside>
      <section className="flex items-center justify-center bg-surface px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-8 inline-block lg:hidden"><Image src="/brand/logo-full.webp" alt="SmartInnovate home" width={1676} height={470} className="h-11 w-auto" priority /></Link>
          <div className="card p-6 sm:p-8">
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
            {subtitle && <p className="mt-2 text-ink-soft">{subtitle}</p>}
            <div className="mt-6">{children}</div>
          </div>
          {footer && <div className="mt-6 text-center text-sm text-ink-soft">{footer}</div>}
          <p className="mt-6 text-center text-xs text-ink-soft">
            <Link href="/privacy" className="underline-offset-2 hover:underline">Privacy Policy</Link> · <Link href="/terms" className="underline-offset-2 hover:underline">Terms and Conditions</Link> · <Link href="/" className="underline-offset-2 hover:underline">Back to website</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
