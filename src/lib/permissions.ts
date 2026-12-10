export type Role = "SUPER_ADMIN" | "ADMIN" | "EDITOR";

export type Action =
  | "user:manage"
  | "category:manage"
  | "photo:upload"
  | "photo:publish"
  | "photo:edit"
  | "photo:delete";

type Actor = { id: string; role: Role };
type Resource = { ownerId?: string };

/** Single source of truth for authorization. Used by every server action. */
export function can(actor: Actor, action: Action, resource?: Resource): boolean {
  switch (actor.role) {
    case "SUPER_ADMIN":
      return true;
    case "ADMIN":
      return action !== "user:manage";
    case "EDITOR":
      if (action === "photo:upload") return true;
      if (action === "photo:edit" || action === "photo:delete") {
        return resource?.ownerId === actor.id;
      }
      return false;
    default:
      return false;
  }
}
