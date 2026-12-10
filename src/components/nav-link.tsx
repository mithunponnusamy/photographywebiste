"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`rounded px-1 transition hover:text-pink-600 dark:hover:text-pink-400 ${active ? "text-pink-600 dark:text-pink-400" : ""}`}
    >
      {children}
    </Link>
  );
}
