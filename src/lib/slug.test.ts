import { describe, expect, it } from "vitest";
import { slugify, uniqueSlug } from "./slug";

describe("slugify", () => {
  it("normalizes text", () => {
    expect(slugify("Golden Hour & Sunsets!")).toBe("golden-hour-sunsets");
    expect(slugify("  Café   Nights ")).toBe("cafe-nights");
  });
  it("returns empty for symbols only", () => {
    expect(slugify("!!!")).toBe("");
  });
});

describe("uniqueSlug", () => {
  it("appends a counter on collision", async () => {
    const taken = new Set(["sunset", "sunset-2"]);
    expect(await uniqueSlug("sunset", async (s) => taken.has(s))).toBe("sunset-3");
  });
  it("falls back to 'category' for empty base", async () => {
    expect(await uniqueSlug("", async () => false)).toBe("category");
  });
});
