import { describe, expect, it } from "vitest";
import { can, type Action, type Role } from "./permissions";

const actor = (role: Role) => ({ id: "u1", role });
const all: Action[] = [
  "user:manage", "category:manage", "photo:upload",
  "photo:publish", "photo:edit", "photo:delete",
];

describe("can()", () => {
  it("SUPER_ADMIN can do everything", () => {
    for (const a of all) expect(can(actor("SUPER_ADMIN"), a)).toBe(true);
  });

  it("ADMIN can do everything except manage users", () => {
    expect(can(actor("ADMIN"), "user:manage")).toBe(false);
    for (const a of all.filter((x) => x !== "user:manage")) {
      expect(can(actor("ADMIN"), a)).toBe(true);
    }
  });

  it("EDITOR can upload but not publish, manage categories or users", () => {
    expect(can(actor("EDITOR"), "photo:upload")).toBe(true);
    expect(can(actor("EDITOR"), "photo:publish")).toBe(false);
    expect(can(actor("EDITOR"), "category:manage")).toBe(false);
    expect(can(actor("EDITOR"), "user:manage")).toBe(false);
  });

  it("EDITOR can edit/delete only own photos", () => {
    for (const a of ["photo:edit", "photo:delete"] as const) {
      expect(can(actor("EDITOR"), a, { ownerId: "u1" })).toBe(true);
      expect(can(actor("EDITOR"), a, { ownerId: "other" })).toBe(false);
      expect(can(actor("EDITOR"), a)).toBe(false);
    }
  });
});
