import Image from "next/image";

/** Laptop/browser window frame around a real screenshot. */
export function BrowserFrame({ src, alt, url, fit = "cover", priority = false, sizes = "(min-width: 1024px) 50vw, 100vw", className = "" }) {
  return (
    <figure className={`overflow-hidden rounded-xl border border-line bg-white shadow-lift ${className}`}>
      <div className="flex items-center gap-2 border-b border-line bg-surface px-3 py-2">
        <span aria-hidden="true" className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
        </span>
        {url && (
          <span className="ml-2 truncate rounded-md bg-white px-2.5 py-0.5 text-[11px] text-ink-muted ring-1 ring-line">
            {url.replace(/^https?:\/\//, "").replace(/\/$/, "")}
          </span>
        )}
      </div>
      <div className="relative aspect-[16/10] bg-navy-900">
        <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className={fit === "contain" ? "object-contain" : "object-cover object-top"} />
      </div>
    </figure>
  );
}

/** Phone frame around a real screenshot. */
export function PhoneFrame({ src, alt, priority = false, className = "" }) {
  return (
    <figure className={`rounded-[2rem] bg-navy-950 p-2 shadow-lift ring-1 ring-white/10 ${className}`}>
      <div className="relative aspect-[9/18.5] overflow-hidden rounded-[1.55rem] bg-navy-900">
        <span aria-hidden="true" className="absolute top-2 left-1/2 z-10 h-4 w-16 -translate-x-1/2 rounded-full bg-navy-950" />
        <Image src={src} alt={alt} fill priority={priority} sizes="220px" className="object-cover object-top" />
      </div>
    </figure>
  );
}
