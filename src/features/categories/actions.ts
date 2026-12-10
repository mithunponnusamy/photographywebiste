"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guard";
import { revalidateGallery } from "@/lib/revalidate";
import { slugify, uniqueSlug } from "@/lib/slug";
import { categorySchema } from "./schemas";

export type FormState = { error?: string; ok?: string } | undefined;

export async function saveCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser("category:manage");

  const raw = Object.fromEntries(formData);
  if (!raw.id) delete raw.id;
  const parsed = categorySchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, name, accentFrom, accentTo } = parsed.data;

  if (id) {
    // Slug stays stable on rename so public URLs don't break.
    await db.category.update({ where: { id }, data: { name, accentFrom, accentTo } });
  } else {
    const slug = await uniqueSlug(slugify(name), async (s) => !!(await db.category.findUnique({ where: { slug: s } })));
    const last = await db.category.aggregate({ _max: { order: true } });
    await db.category.create({
      data: { name, slug, accentFrom, accentTo, order: (last._max.order ?? -1) + 1 },
    });
  }
  revalidatePath("/admin/categories");
  revalidateGallery();
  return { ok: id ? "Saved." : `"${name}" created.` };
}

export async function deleteCategory(formData: FormData) {
  await requireUser("category:manage");
  const id = z.string().min(1).parse(formData.get("id"));
  // Photos in this category become uncategorised (onDelete: SetNull).
  await db.category.delete({ where: { id } });
  revalidatePath("/admin/categories");
  revalidateGallery();
}

export async function moveCategory(formData: FormData) {
  await requireUser("category:manage");
  const id = z.string().min(1).parse(formData.get("id"));
  const dir = z.enum(["up", "down"]).parse(formData.get("dir"));

  const list = await db.category.findMany({ orderBy: [{ order: "asc" }, { name: "asc" }], select: { id: true } });
  const i = list.findIndex((c) => c.id === id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) return;

  [list[i], list[j]] = [list[j], list[i]];
  // Rewrite contiguous order values so ties/gaps can never cause a no-op swap.
  await db.$transaction(list.map((c, order) => db.category.update({ where: { id: c.id }, data: { order } })));
  revalidatePath("/admin/categories");
  revalidateGallery();
}
