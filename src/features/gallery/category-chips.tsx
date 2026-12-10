import Link from "next/link";
import { getCategories } from "@/lib/gallery";

export async function CategoryChips({ active }: { active: string | null }) {
  const categories = await getCategories();
  if (categories.length === 0) return null;
  const base = "rounded-full px-4 py-1.5 text-sm font-medium transition";
  return (
    <nav aria-label="Categories" className="flex flex-wrap gap-2">
      <Link
        href="/gallery"
        aria-current={active === null ? "page" : undefined}
        className={`${base} ${active === null ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"}`}
      >
        All
      </Link>
      {categories.map((c) => {
        const on = active === c.slug;
        return (
          <Link
            key={c.id}
            href={`/c/${c.slug}`}
            aria-current={on ? "page" : undefined}
            className={`${base} ${on ? "text-white shadow" : "text-neutral-800 hover:brightness-95 dark:text-neutral-100"}`}
            style={{
              background: on
                ? `linear-gradient(135deg, ${c.accentFrom}, ${c.accentTo})`
                : `linear-gradient(135deg, ${c.accentFrom}26, ${c.accentTo}26)`,
            }}
          >
            {c.name} <span className={on ? "opacity-80" : "text-neutral-500 dark:text-neutral-300"}>{c.count}</span>
          </Link>
        );
      })}
    </nav>
  );
}
