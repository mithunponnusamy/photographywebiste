import { expect, it } from "vitest";
import { imgSrc } from "./image-url";

it("builds an optimizer URL with an encoded source", () => {
  expect(imgSrc("/media/a b.webp", 1920)).toBe("/_next/image?url=%2Fmedia%2Fa%20b.webp&w=1920&q=80");
});
