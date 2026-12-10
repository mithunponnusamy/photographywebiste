import { unstable_cache } from "next/cache";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { GALLERY_TAG } from "@/lib/revalidate";

export const PAGE_SIZE = 24;

const photoSelect = {
  id: true,
  url: true,
  width: true,
  height: true,
  blurDataUrl: true,
  dominantColor: true,
  title: true,
  caption: true,
  category: { select: { name: true, slug: true, accentFrom: true, accentTo: true } },
} satisfies Prisma.PhotoSelect;

export type GalleryPhoto = Prisma.PhotoGetPayload<{ select: typeof photoSelect }>;
export type PhotoPage = { photos: GalleryPhoto[]; nextCursor: string | null };

const published = { status: "PUBLISHED" } as const;
const cache = <A extends unknown[], R>(fn: (...a: A) => Promise<R>, key: string) =>
  unstable_cache(fn, [key], { tags: [GALLERY_TAG] });

/** Published photos, newest first, cursor-paginated. `categorySlug` null = all. */
export const getPhotoPage = cache(async (categorySlug: string | null, cursor: string | null): Promise<PhotoPage> => {
  const rows = await db.photo.findMany({
    where: { ...published, ...(categorySlug && { category: { slug: categorySlug } }) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
    ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    select: photoSelect,
  });
  const more = rows.length > PAGE_SIZE;
  const photos = more ? rows.slice(0, PAGE_SIZE) : rows;
  return { photos, nextCursor: more ? photos[photos.length - 1].id : null };
}, "photo-page");

export const getFeatured = cache(async (): Promise<GalleryPhoto[]> => {
  return db.photo.findMany({
    where: { ...published, featured: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 12,
    select: photoSelect,
  });
}, "featured");

/** Categories that have at least one published photo, with a cover image and count. */
export const getCategories = cache(async () => {
  const cats = await db.category.findMany({
    where: { photos: { some: published } },
    orderBy: [{ order: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      accentFrom: true,
      accentTo: true,
      photos: {
        where: published,
        orderBy: [{ createdAt: "desc" }],
        take: 1,
        select: { url: true, blurDataUrl: true, dominantColor: true },
      },
      _count: { select: { photos: { where: published } } },
    },
  });
  return cats.map(({ photos, _count, ...c }) => ({ ...c, cover: photos[0] ?? null, count: _count.photos }));
}, "categories");

export const getCategory = cache(async (slug: string) => {
  return db.category.findUnique({
    where: { slug },
    select: { name: true, slug: true, accentFrom: true, accentTo: true },
  });
}, "category");
