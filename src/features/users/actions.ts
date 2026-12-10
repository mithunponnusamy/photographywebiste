"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guard";
import { createUserSchema } from "./schemas";

export type FormState = { error?: string; ok?: string } | undefined;

export async function createUser(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser("user:manage");

  const parsed = createUserSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, password, role } = parsed.data;

  if (await db.user.findUnique({ where: { email } })) {
    return { error: "A user with that email already exists." };
  }
  await db.user.create({
    data: { name, email, role, passwordHash: await bcrypt.hash(password, 12) },
  });
  revalidatePath("/admin/users");
  return { ok: `${email} created.` };
}

export type ActionResult = { ok: boolean; message: string };

/** Rules: no self-changes, and never leave the system without an active super admin. */
async function checkRules(actorId: string, targetId: string): Promise<string | null> {
  if (actorId === targetId) return "You can't change your own account here.";
  const target = await db.user.findUnique({ where: { id: targetId } });
  if (!target) return "That user no longer exists.";
  if (target.role === "SUPER_ADMIN" && target.active) {
    const others = await db.user.count({ where: { role: "SUPER_ADMIN", active: true, id: { not: targetId } } });
    if (others === 0) return "At least one active super admin is required.";
  }
  return null;
}

const idSchema = z.string().min(1);
const roleSchema = z.enum(["ADMIN", "EDITOR", "SUPER_ADMIN"]);

export async function setUserActive(formData: FormData): Promise<ActionResult> {
  const actor = await requireUser("user:manage");
  const id = idSchema.parse(formData.get("id"));
  const active = formData.get("active") === "true";
  // Re-enabling is always safe (except for yourself); disabling must pass the safety rules.
  const problem = active ? (actor.id === id ? "You can't change your own account here." : null) : await checkRules(actor.id, id);
  if (problem) return { ok: false, message: problem };
  const user = await db.user.update({ where: { id }, data: { active } });
  revalidatePath("/admin/users");
  return { ok: true, message: `${user.name} ${active ? "can sign in again" : "has been disabled and can no longer sign in"}.` };
}

export async function setUserRole(formData: FormData): Promise<ActionResult> {
  const actor = await requireUser("user:manage");
  const id = idSchema.parse(formData.get("id"));
  const role = roleSchema.parse(formData.get("role"));
  const problem = await checkRules(actor.id, id);
  if (problem) return { ok: false, message: problem };
  const user = await db.user.update({ where: { id }, data: { role } });
  revalidatePath("/admin/users");
  return { ok: true, message: `${user.name} is now ${role === "SUPER_ADMIN" ? "a super admin" : role === "ADMIN" ? "an admin" : "an editor"}.` };
}
