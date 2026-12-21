"use client";

import Link from "next/link";
import { track } from "@/app/lib/analytics";

/**
 * Link that fires an analytics event on click.
 * External links (http, tel:, mailto:) render a plain <a>.
 */
export default function TrackedLink({ href, event, params, external, children, onClick, ...props }) {
  const handle = (e) => {
    if (event) track(event, params);
    onClick?.(e);
  };
  const isPlain = external || /^(https?:|tel:|mailto:)/.test(href);
  if (isPlain) {
    const newTab = /^https?:/.test(href);
    return (
      <a href={href} onClick={handle} {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...props}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} onClick={handle} {...props}>
      {children}
    </Link>
  );
}
