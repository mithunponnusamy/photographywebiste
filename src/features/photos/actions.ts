"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guard";
import { can, type Action } from "@/lib/permissions";
import { revalidateGallery } from "@/lib/revalidate";
import { storage } from "@/lib/storage";
import { photoEditSchema } from "./schemas";

export type FormState = { error?: string; ok?: string } | undefined;

export type ActionResult = { ok: boolean; message: string };

const MAX_IDS = 200;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

function idsFrom(formData: FormData) {
  return formData.getAll("ids").map(String).filter(Boolean).slice(0, MAX_IDS);
}

function refresh() {
  revalidatePath("/admin", "layout");
  revalidateGallery(); // public pages are cached until something changes
}

/** Photos from `ids` that the current user may perform `action` on. */
async function permitted(user: Awaited<ReturnType<typeof requireUser>>, ids: string[], action: Action) {
  const photos = await db.photo.findMany({ where: { id: { in: ids } }, select: { id: true, uploadedById: true, publicId: true } });
  return photos.filter((p) => can(user, action, { ownerId: p.uploadedById }));
}

async function setStatus(formData: FormData, status: "PUBLISHED" | "DRAFT"): Promise<ActionResult> {
  await requireUser("photo:publish");
  const ids = idsFrom(formData);
  if (ids.length === 0) return { ok: false, message: "Select at least one photo first." };
  const { count } = await db.photo.updateMany({ where: { id: { in: ids } }, data: { status } });
  refresh();
  return { ok: true, message: `${plural(count, "photo")} ${status === "PUBLISHED" ? "published — now live on the site" : "moved back to drafts"}.` };
}
export async function publishPhotos(formData: FormData) {
  return setStatus(formData, "PUBLISHED");
}
export async function unpublishPhotos(formData: FormData) {
  return setStatus(formData, "DRAFT");
}

export async function setPhotosCategory(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const ids = idsFrom(formData);
  if (ids.length === 0) return { ok: false, message: "Select at least one photo first." };
  const categoryId = String(formData.get("categoryId") ?? "") || null;
  const category = categoryId ? await db.category.findUnique({ where: { id: categoryId } }) : null;
  if (categoryId && !category) return { ok: false, message: "That category no longer exists." };
  const allowed = await permitted(user, ids, "photo:edit");
  await db.photo.updateMany({ where: { id: { in: allowed.map((p) => p.id) } }, data: { categoryId } });
  refresh();
  return { ok: true, message: `${plural(allowed.length, "photo")} moved to ${category ? category.name : "Uncategorised"}.` };
}

export async function deletePhotos(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const ids = idsFrom(formData);
  if (ids.length === 0) return { ok: false, message: "Select at least one photo first." };
  const allowed = await permitted(user, ids, "photo:delete");
  await db.photo.deleteMany({ where: { id: { in: allowed.map((p) => p.id) } } });
  await Promise.all(allowed.map((p) => storage.remove(p.publicId)));
  refresh();
  return { ok: true, message: `${plural(allowed.length, "photo")} deleted.` };
}

/** Single-photo delete from the edit page: returns to the list afterwards. */
export async function deleteOnePhoto(formData: FormData) {
  await deletePhotos(formData);
  redirect("/admin/photos");
}

export async function updatePhoto(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = photoEditSchema.safeParse({
    id: formData.get("id"),
    title: formData.get("title") ?? undefined,
    caption: formData.get("caption") ?? undefined,
    categoryId: formData.get("categoryId") || undefined,
    featured: formData.get("featured") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, title, caption, categoryId, featured } = parsed.data;

  const photo = await db.photo.findUnique({ where: { id } });
  if (!photo || !can(user, "photo:edit", { ownerId: photo.uploadedById })) return { error: "You can't edit this photo." };

  // Featuring changes what visitors see, so it needs publish rights.
  if (featured !== photo.featured && !can(user, "photo:publish")) return { error: "Only admins can feature photos." };

  if (categoryId && !(await db.category.findUnique({ where: { id: categoryId } }))) {
    return { error: "That category no longer exists." };
  }
  await db.photo.update({
    where: { id },
    data: { title: title || null, caption: caption || null, categoryId: categoryId ?? null, featured },
  });
  refresh();
  return { ok: "Saved." };
}
