import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Icon } from "@/components/admin/icons";
import { Badge, Card } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guard";
import { can } from "@/lib/permissions";
import { PhotoEditor } from "@/features/photos/photo-editor";
import { buildPhotoWhere, filtersToQuery, type PhotoFilters } from "@/features/photos/queries";

export const metadata = { title: "Edit photo" };

export default async function PhotoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<PhotoFilters>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const filters = await searchParams;
  const photo = await db.photo.findUnique({ where: { id }, include: { uploadedBy: { select: { name: true } } } });
  if (!photo) notFound();
  if (!can(user, "photo:edit", { ownerId: photo.uploadedById })) redirect("/admin/photos");

  // Neighbours follow the same filters as the list the admin came from.
  const where = buildPhotoWhere(user, filters);
  const [newer, older, categories] = await Promise.all([
    db.photo.findFirst({
      where: { ...where, OR: [{ createdAt: { gt: photo.createdAt } }, { createdAt: photo.createdAt, id: { gt: photo.id } }] },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true },
    }),
    db.photo.findFirst({
      where: { ...where, OR: [{ createdAt: { lt: photo.createdAt } }, { createdAt: photo.createdAt, id: { lt: photo.id } }] },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true },
    }),
    db.category.findMany({ orderBy: [{ order: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
  ]);
  const carry = filtersToQuery(filters);
  const link = (pid: string | undefined) => (pid ? `/admin/photos/${pid}${carry ? `?${carry}` : ""}` : null);
  const backHref = `/admin/photos${carry ? `?${carry}` : ""}`;

  return (
    <div className="space-y-5">
      <Link href={backHref} className="inline-flex items-center gap-1 text-sm font-medium text-pink-700 hover:underline">
        <Icon name="arrowLeft" className="h-4 w-4" /> Back to photos
      </Link>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="self-start overflow-hidden rounded-2xl bg-neutral-200 shadow-sm" style={{ backgroundColor: photo.dominantColor ?? undefined }}>
          <Image
            src={photo.url}
            alt={photo.title ?? "Photo"}
            width={photo.width}
            height={photo.height}
            sizes="(min-width:1024px) 60vw, 100vw"
            priority
            placeholder={photo.blurDataUrl ? "blur" : "empty"}
            blurDataURL={photo.blurDataUrl ?? undefined}
            className="h-auto max-h-[75vh] w-full object-contain"
          />
        </div>
        <Card className="space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-sm text-neutral-600">
            <Badge tone={photo.status === "PUBLISHED" ? "green" : "amber"}>{photo.status === "PUBLISHED" ? "Live on site" : "Draft"}</Badge>
            <span>{photo.width}×{photo.height}</span>
            <span>· by {photo.uploadedBy.name}</span>
            <span>· {photo.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
          </div>
          <PhotoEditor
            key={photo.id}
            photo={{ id: photo.id, title: photo.title, caption: photo.caption, categoryId: photo.categoryId, featured: photo.featured, status: photo.status }}
            categories={categories}
            canPublish={can(user, "photo:publish")}
            canDelete={can(user, "photo:delete", { ownerId: photo.uploadedById })}
            prevHref={link(newer?.id)}
            nextHref={link(older?.id)}
          />
        </Card>
      </div>
    </div>
  );
}
