import Link from "next/link";
import { ThemeProvider } from "next-themes";
import { NavLink } from "@/components/nav-link";
import { ThemeToggle } from "@/components/theme-toggle";
import { SITE_NAME } from "@/lib/site";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <div className="flex min-h-screen flex-col bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
        <a
          href="#main"
          className="sr-only z-50 rounded bg-white px-4 py-2 font-medium text-neutral-900 focus:not-sr-only focus:absolute focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <header className="sticky top-0 z-20 border-b border-neutral-100 bg-white/85 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/85">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
            <Link href="/" className="bg-gradient-to-r from-orange-600 via-pink-600 to-purple-600 bg-clip-text text-xl font-extrabold tracking-tight text-transparent dark:from-orange-400 dark:via-pink-400 dark:to-purple-400">
              {SITE_NAME}
            </Link>
            <nav aria-label="Main" className="flex items-center gap-4 text-sm font-medium text-neutral-700 dark:text-neutral-200">
              <NavLink href="/">Home</NavLink>
              <NavLink href="/gallery">Gallery</NavLink>
              <NavLink href="/about">About</NavLink>
              <NavLink href="/contact">Contact</NavLink>
              <ThemeToggle />
            </nav>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="flex-1 outline-none">{children}</main>
        <footer className="border-t border-neutral-100 py-8 text-center text-sm text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
          © {new Date().getFullYear()} {SITE_NAME}. All photographs are the property of their creator.
        </footer>
      </div>
    </ThemeProvider>
  );
}
