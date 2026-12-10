import Link from "next/link";
import { Icon } from "@/components/admin/icons";
import { button, Card, EmptyState, PageHeader } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/confirm-button";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guard";
import { deleteCategory, moveCategory } from "@/features/categories/actions";
import { CategoryForm } from "@/features/categories/category-form";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireUser("category:manage");
  const categories = await db.category.findMany({
    orderBy: [{ order: "asc" }, { name: "asc" }],
    include: { _count: { select: { photos: true } } },
  });

  const arrow = "grid h-9 w-9 place-items-center rounded-lg border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50 disabled:opacity-30";

  return (
    <div className="space-y-6">
      <PageHeader title="Categories" description="Group your photos — like Sunset or Aesthetic. Each category gets its own colours on the website, and the order below is the order visitors see." />

      <Card><CategoryForm /></Card>

      {categories.length === 0 ? (
        <EmptyState title="No categories yet">Add your first one above, for example &quot;Sunset&quot; or &quot;Aesthetic&quot;.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {categories.map((c, i) => (
            <li key={c.id}>
              <Card>
                <div className="mb-4 flex items-center gap-3">
                  <span aria-hidden className="h-12 w-12 shrink-0 rounded-xl shadow-inner" style={{ background: `linear-gradient(135deg, ${c.accentFrom}, ${c.accentTo})` }} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-bold">{c.name}</p>
                    <p className="text-sm text-neutral-600">
                      <Link href={`/admin/photos?category=${c.id}`} className="font-medium text-pink-700 hover:underline">{c._count.photos} photo{c._count.photos === 1 ? "" : "s"}</Link>
                      {" · "}/c/{c.slug}
                    </p>
                  </div>
                  <form action={moveCategory} className="flex gap-1">
                    <input type="hidden" name="id" value={c.id} />
                    <button name="dir" value="up" disabled={i === 0} aria-label={`Move ${c.name} up`} className={arrow}><Icon name="arrowLeft" className="h-4 w-4 rotate-90" /></button>
                    <button name="dir" value="down" disabled={i === categories.length - 1} aria-label={`Move ${c.name} down`} className={arrow}><Icon name="arrowLeft" className="h-4 w-4 -rotate-90" /></button>
                  </form>
                  <form action={deleteCategory}>
                    <input type="hidden" name="id" value={c.id} />
                    <ConfirmButton
                      message={`Delete "${c.name}"? ${c._count.photos > 0 ? "Its photos will be kept but become uncategorised." : ""}`}
                      className={button("danger", "min-h-9 px-3")}
                      aria-label={`Delete ${c.name}`}
                    >
                      <Icon name="trash" className="h-4 w-4" /> <span className="hidden sm:inline">Delete</span>
                    </ConfirmButton>
                  </form>
                </div>
                <CategoryForm category={c} />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
