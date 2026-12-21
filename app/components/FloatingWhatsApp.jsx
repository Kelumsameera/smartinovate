"use client";

import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa";
import { whatsappLink } from "@/app/lib/site";
import { track } from "@/app/lib/analytics";

export default function FloatingWhatsApp() {
  const pathname = usePathname();
  return (
    <a
      href={whatsappLink("Hello SmartInnovate, I'd like to discuss a project.")}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track("whatsapp_click", { location: "floating_button", page_path: pathname })}
      className="fixed right-4 bottom-4 z-30 inline-flex size-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-lift transition hover:scale-105 sm:right-6 sm:bottom-6"
    >
      <FaWhatsapp aria-hidden="true" className="size-7" />
      <span className="sr-only">Chat with SmartInnovate on WhatsApp (opens in a new tab)</span>
    </a>
  );
}
