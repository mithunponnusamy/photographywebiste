import type { Prisma } from "@prisma/client";
import type { Role } from "@/lib/permissions";

export type PhotoFilters = { status?: string; category?: string; q?: string };

/** Filters shared by the photo list and the prev/next navigation on the edit page. */
export function buildPhotoWhere(user: { id: string; role: Role }, f: PhotoFilters, opts: { withStatus?: boolean } = {}) {
  const { withStatus = true } = opts;
  const where: Prisma.PhotoWhereInput = {
    ...(user.role === "EDITOR" && { uploadedById: user.id }), // editors only ever see their own
    ...(withStatus && (f.status === "DRAFT" || f.status === "PUBLISHED") && { status: f.status }),
    ...(f.category === "none" ? { categoryId: null } : f.category ? { categoryId: f.category } : {}),
    ...(f.q?.trim() && { title: { contains: f.q.trim(), mode: "insensitive" } }),
  };
  return where;
}

export function filtersToQuery(f: PhotoFilters) {
  const p = new URLSearchParams();
  if (f.status) p.set("status", f.status);
  if (f.category) p.set("category", f.category);
  if (f.q) p.set("q", f.q);
  return p.toString();
}
