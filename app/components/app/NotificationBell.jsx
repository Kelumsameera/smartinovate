import Link from "next/link";
import { Bell } from "lucide-react";

export default function NotificationBell({ href, count }) {
  return (
    <Link href={href} className="relative inline-flex size-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10" aria-label={`Notifications${count ? `, ${count} unread` : ""}`}>
      <Bell className="size-5" aria-hidden="true" />
      {count > 0 && <span className="absolute top-1.5 right-1.5 flex min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[0.65rem] font-bold text-white">{count > 99 ? "99+" : count}</span>}
    </Link>
  );
}
