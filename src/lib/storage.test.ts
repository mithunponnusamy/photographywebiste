import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { signParams } from "./storage";

describe("signParams", () => {
  it("signs sorted key=value pairs with the secret appended (sha1)", () => {
    const expected = createHash("sha1").update("public_id=sample&timestamp=1315060510abcd").digest("hex");
    expect(signParams({ timestamp: 1315060510, public_id: "sample" }, "abcd")).toBe(expected);
  });
  it("is independent of key order", () => {
    expect(signParams({ b: 2, a: 1 }, "s")).toBe(signParams({ a: 1, b: 2 }, "s"));
  });
});
