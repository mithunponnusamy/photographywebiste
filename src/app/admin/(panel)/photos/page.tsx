import Link from "next/link";
import { Icon } from "@/components/admin/icons";
import { Badge, button, cx, EmptyState, PageHeader } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guard";
import { can } from "@/lib/permissions";
import { FilterBar } from "@/features/photos/filter-bar";
import { PhotoGrid } from "@/features/photos/photo-grid";
import { buildPhotoWhere, filtersToQuery } from "@/features/photos/queries";

export const metadata = { title: "Photos" };
const PAGE_SIZE = 48;

export default async function PhotosPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; category?: string; q?: string; page?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const status = sp.status === "DRAFT" || sp.status === "PUBLISHED" ? sp.status : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const filters = { status, category: sp.category, q: sp.q };

  const [photos, total, grouped, categories] = await Promise.all([
    db.photo.findMany({
      where: buildPhotoWhere(user, filters),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { category: { select: { name: true } } },
    }),
    db.photo.count({ where: buildPhotoWhere(user, filters) }),
    db.photo.groupBy({ by: ["status"], where: buildPhotoWhere(user, filters, { withStatus: false }), _count: true }),
    db.category.findMany({ orderBy: [{ order: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
  ]);

  const drafts = grouped.find((g) => g.status === "DRAFT")?._count ?? 0;
  const live = grouped.find((g) => g.status === "PUBLISHED")?._count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const canPublish = can(user, "photo:publish");
  const hasFilter = !!(sp.category || sp.q);

  const href = (over: { status?: string; page?: string }) => {
    const s = filtersToQuery({ status: "status" in over ? over.status : status, category: sp.category, q: sp.q });
    const p = new URLSearchParams(s);
    if (over.page) p.set("page", over.page);
    return `/admin/photos${p.toString() ? `?${p}` : ""}`;
  };
  const tab = (active: boolean) =>
    cx("flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition", active ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-600 hover:text-neutral-900");

  return (
    <div>
      <PageHeader
        title="Photos"
        description="Everything you've uploaded. New uploads start as drafts — publish the ones you want visitors to see."
        actions={can(user, "photo:upload") && <Link href="/admin/upload" className={button("primary")}><Icon name="upload" className="h-4 w-4" /> Upload photos</Link>}
      />

      {canPublish && drafts > 0 && status !== "DRAFT" && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-medium text-amber-950"><strong>{drafts}</strong> draft{drafts === 1 ? "" : "s"} waiting for your review.</p>
          <Link href={href({ status: "DRAFT" })} className={button("secondary")}>Review drafts</Link>
        </div>
      )}

      <div className="mb-4 space-y-3">
        <nav aria-label="Filter by status" className="inline-flex rounded-xl bg-neutral-200/70 p-1">
          <Link href={href({ status: undefined })} aria-current={!status ? "page" : undefined} className={tab(!status)}>All <Badge>{drafts + live}</Badge></Link>
          <Link href={href({ status: "DRAFT" })} aria-current={status === "DRAFT" ? "page" : undefined} className={tab(status === "DRAFT")}>Drafts <Badge tone="amber">{drafts}</Badge></Link>
          <Link href={href({ status: "PUBLISHED" })} aria-current={status === "PUBLISHED" ? "page" : undefined} className={tab(status === "PUBLISHED")}>Live <Badge tone="green">{live}</Badge></Link>
        </nav>
        <FilterBar key={`${sp.category}|${sp.q}`} categories={categories} status={status} category={sp.category} q={sp.q} />
      </div>

      {photos.length === 0 ? (
        hasFilter || status ? (
          <EmptyState title="No photos match those filters" action={<Link href="/admin/photos" className={button("secondary")}>Clear filters</Link>}>
            Try a different category, status or search.
          </EmptyState>
        ) : (
          <EmptyState title="No photos yet" action={can(user, "photo:upload") && <Link href="/admin/upload" className={button("primary")}>Upload your first photos</Link>}>
            Pick photos from your phone or computer — you can add many at once.
          </EmptyState>
        )
      ) : (
        <PhotoGrid
          photos={photos.map((p) => ({
            id: p.id, url: p.url, title: p.title, status: p.status, featured: p.featured,
            blurDataUrl: p.blurDataUrl, dominantColor: p.dominantColor, categoryName: p.category?.name ?? null,
          }))}
          categories={categories}
          canPublish={canPublish}
          carry={filtersToQuery(filters)}
        />
      )}

      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-4 text-sm">
          {page > 1 ? <Link href={href({ page: String(page - 1) })} className={button("secondary")}>← Newer</Link> : <span />}
          <span className="text-neutral-600">Page {page} of {pages}</span>
          {page < pages ? <Link href={href({ page: String(page + 1) })} className={button("secondary")}>Older →</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
