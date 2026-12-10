import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { can, type Action } from "@/lib/permissions";

/** Active user from the DB (not the JWT), or null. Used by API routes. */
export async function getActiveUser() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await db.user.findUnique({ where: { id: session.user.id } });
  return user?.active ? user : null;
}

/**
 * Server-side gate for pages and actions. Re-reads the user from the DB so a
 * deactivated or demoted admin loses access immediately (not at JWT expiry).
 * Middleware alone is never trusted.
 */
export async function requireUser(action?: Action) {
  const user = await getActiveUser();
  if (!user) redirect("/admin/login");
  if (action && !can(user, action)) redirect("/admin?denied=1");
  return user;
}
