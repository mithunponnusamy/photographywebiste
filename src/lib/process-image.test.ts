import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { InvalidImageError, processImage } from "./process-image";

const make = (w: number, h: number, fmt: "jpeg" | "png" = "jpeg", color = { r: 255, g: 0, b: 0 }) =>
  sharp({ create: { width: w, height: h, channels: 3, background: color } })[fmt]().toBuffer();

describe("processImage", () => {
  it("downsizes large images and returns webp metadata", async () => {
    const out = await processImage(await make(4000, 3000));
    expect(out.width).toBe(2560);
    expect(out.height).toBe(1920);
    expect((await sharp(out.data).metadata()).format).toBe("webp");
    expect(out.blurDataUrl.startsWith("data:image/webp;base64,")).toBe(true);
    expect(out.dominantColor).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("does not upscale small images", async () => {
    const out = await processImage(await make(300, 200, "png"));
    expect([out.width, out.height]).toEqual([300, 200]);
  });

  it("applies EXIF rotation", async () => {
    const rotated = await sharp(await make(400, 200)).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const out = await processImage(rotated);
    expect([out.width, out.height]).toEqual([200, 400]);
  });

  it("strips EXIF metadata", async () => {
    const withExif = await sharp(await make(100, 100)).withExif({ IFD0: { Copyright: "secret" } }).jpeg().toBuffer();
    expect((await sharp(withExif).metadata()).exif).toBeDefined();
    expect((await sharp((await processImage(withExif)).data).metadata()).exif).toBeUndefined();
  });

  it("rejects non-images", async () => {
    await expect(processImage(Buffer.from("not an image"))).rejects.toBeInstanceOf(InvalidImageError);
  });

  it("rejects unsupported formats (gif)", async () => {
    const gif = await sharp(await make(10, 10)).gif().toBuffer();
    await expect(processImage(gif)).rejects.toBeInstanceOf(InvalidImageError);
  });
});
