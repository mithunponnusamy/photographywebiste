import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const ALLOWED = new Set(["jpeg", "png", "webp"]);

export class InvalidImageError extends Error {}

export type ProcessedImage = {
  data: Buffer;
  width: number;
  height: number;
  blurDataUrl: string;
  dominantColor: string;
};

/**
 * Validates the bytes are really an image, applies EXIF rotation, strips all
 * metadata (incl. GPS), caps size at 2560px, and returns WebP + placeholders.
 */
export async function processImage(input: Buffer): Promise<ProcessedImage> {
  let format: string | undefined;
  try {
    format = (await sharp(input).metadata()).format;
  } catch {
    throw new InvalidImageError("That file isn't a readable image.");
  }
  if (!format || !ALLOWED.has(format)) {
    throw new InvalidImageError("Only JPEG, PNG and WebP images are supported.");
  }

  const { data, info } = await sharp(input)
    .rotate()
    .resize({ width: 2560, height: 2560, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 85 })
    .toBuffer({ resolveWithObject: true });

  const blur = await sharp(data).resize(16).webp({ quality: 40 }).toBuffer();
  const { dominant } = await sharp(data).stats();
  const hex = [dominant.r, dominant.g, dominant.b]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("");

  return {
    data,
    width: info.width,
    height: info.height,
    blurDataUrl: `data:image/webp;base64,${blur.toString("base64")}`,
    dominantColor: `#${hex}`,
  };
}
