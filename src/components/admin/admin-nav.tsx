"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

export type NavItem = { href: string; label: string; icon: IconName };

function useActive(href: string) {
  const p = usePathname();
  return href === "/admin" ? p === "/admin" : p.startsWith(href);
}

function SideLink({ item }: { item: NavItem }) {
  const active = useActive(item.href);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
        active ? "bg-pink-50 text-pink-800" : "text-neutral-700 hover:bg-neutral-100"
      }`}
    >
      <Icon name={item.icon} />
      {item.label}
    </Link>
  );
}

function TabLink({ item }: { item: NavItem }) {
  const active = useActive(item.href);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active ? "text-pink-700" : "text-neutral-600"}`}
    >
      <Icon name={item.icon} className="h-6 w-6" />
      {item.label}
    </Link>
  );
}

export function SideNav({ items }: { items: NavItem[] }) {
  return (
    <nav aria-label="Admin" className="flex flex-col gap-1">
      {items.map((i) => <SideLink key={i.href} item={i} />)}
    </nav>
  );
}

export function BottomTabs({ items }: { items: NavItem[] }) {
  return (
    <nav aria-label="Admin tabs" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      {items.map((i) => <TabLink key={i.href} item={i} />)}
    </nav>
  );
}
