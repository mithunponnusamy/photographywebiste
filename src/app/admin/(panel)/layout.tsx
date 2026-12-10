import Link from "next/link";
import { signOut } from "@/auth";
import { BottomTabs, SideNav, type NavItem } from "@/components/admin/admin-nav";
import { Icon } from "@/components/admin/icons";
import { ToastProvider } from "@/components/admin/toast";
import { requireUser } from "@/lib/guard";
import { can } from "@/lib/permissions";
import { SITE_NAME } from "@/lib/site";

export const metadata = { robots: { index: false, follow: false } };

const roleLabel = { SUPER_ADMIN: "Super admin", ADMIN: "Admin", EDITOR: "Editor" } as const;

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  const items: NavItem[] = [
    { href: "/admin", label: "Home", icon: "home" },
    { href: "/admin/photos", label: "Photos", icon: "photos" },
    ...(can(user, "photo:upload") ? [{ href: "/admin/upload", label: "Upload", icon: "upload" } as NavItem] : []),
    ...(can(user, "category:manage") ? [{ href: "/admin/categories", label: "Categories", icon: "tag" } as NavItem] : []),
    ...(can(user, "user:manage") ? [{ href: "/admin/users", label: "Users", icon: "users" } as NavItem] : []),
  ];

  const signOutAction = async () => {
    "use server";
    await signOut({ redirectTo: "/admin/login" });
  };

  return (
    <ToastProvider>
      <div className="min-h-screen bg-neutral-50 text-neutral-900 lg:grid lg:grid-cols-[16.5rem_1fr]">
        {/* Desktop sidebar */}
        <aside className="hidden border-r border-neutral-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:p-4">
          <Link href="/admin" className="mb-6 px-3 pt-2 text-xl font-extrabold tracking-tight">
            <span className="bg-gradient-to-r from-orange-600 via-pink-600 to-purple-600 bg-clip-text text-transparent">{SITE_NAME}</span>
            <span className="block text-xs font-medium text-neutral-500">Admin panel</span>
          </Link>
          <SideNav items={items} />
          <div className="mt-auto space-y-2 border-t border-neutral-100 pt-4">
            <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100">
              <Icon name="external" /> View site
            </Link>
            <div className="flex items-center gap-3 rounded-xl bg-neutral-50 p-3">
              <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-orange-500 to-pink-600 font-bold text-white">
                {user.name.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="text-xs text-neutral-600">{roleLabel[user.role]}</p>
              </div>
              <form action={signOutAction}>
                <button aria-label="Sign out" title="Sign out" className="rounded-lg p-2 text-neutral-600 hover:bg-neutral-200">
                  <Icon name="logout" />
                </button>
              </form>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          {/* Mobile top bar */}
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
            <Link href="/admin" className="bg-gradient-to-r from-orange-600 via-pink-600 to-purple-600 bg-clip-text text-lg font-extrabold text-transparent">
              {SITE_NAME}
            </Link>
            <div className="flex items-center gap-1">
              <Link href="/" target="_blank" aria-label="View site" className="rounded-lg p-2 text-neutral-700 hover:bg-neutral-100"><Icon name="external" /></Link>
              <form action={signOutAction}>
                <button aria-label="Sign out" className="rounded-lg p-2 text-neutral-700 hover:bg-neutral-100"><Icon name="logout" /></button>
              </form>
            </div>
          </header>
          <main className="mx-auto max-w-6xl px-4 py-6 pb-28 lg:px-10 lg:py-10 lg:pb-12">{children}</main>
        </div>

        <BottomTabs items={items} />
      </div>
    </ToastProvider>
  );
}
