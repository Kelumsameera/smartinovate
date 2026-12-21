import Link from "next/link";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <section className="section pt-40">
      <div className="container-site max-w-2xl text-center">
        <p className="eyebrow justify-center">Error 404</p>
        <h1 className="mt-4 text-4xl font-extrabold sm:text-5xl">We couldn’t find that page</h1>
        <p className="mt-4 text-lg text-ink-muted">The page may have moved. Try one of these instead.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-primary">Home</Link>
          <Link href="/services" className="btn btn-secondary">Services</Link>
          <Link href="/contact" className="btn btn-secondary">Contact</Link>
        </div>
      </div>
    </section>
  );
}
