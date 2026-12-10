import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/** Storage abstraction: local disk for development, Cloudinary when configured. */
export interface Storage {
  save(data: Buffer): Promise<{ publicId: string; url: string }>;
  remove(publicId: string): Promise<void>;
}

const NAME_RE = /^[a-f0-9-]{36}\.webp$/;
export const isValidMediaName = (n: string) => NAME_RE.test(n);

const dir = () => process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads");

export const localStorage_: Storage = {
  async save(data) {
    await mkdir(dir(), { recursive: true });
    const publicId = `${randomUUID()}.webp`;
    await writeFile(path.join(dir(), publicId), data);
    return { publicId, url: `/media/${publicId}` };
  },
  async remove(publicId) {
    if (!isValidMediaName(publicId)) return; // never touch arbitrary paths
    await unlink(path.join(dir(), publicId)).catch(() => {});
  },
};

export async function readLocal(name: string) {
  if (!isValidMediaName(name)) return null;
  return readFile(path.join(dir(), name)).catch(() => null);
}

// ---- Cloudinary (signed REST calls; no SDK needed) -------------------------

const FOLDER = "golden-hour";
const PUBLIC_ID_RE = /^golden-hour\/[a-f0-9-]{36}$/;

/** Cloudinary signature: sha1 of sorted "k=v&k=v" params + API secret. */
export function signParams(params: Record<string, string | number>, secret: string) {
  const base = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(base + secret).digest("hex");
}

function cloudinaryConfig() {
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  return cloud && key && secret ? { cloud, key, secret } : null;
}

export const cloudinaryStorage: Storage = {
  async save(data) {
    const c = cloudinaryConfig()!;
    const publicId = `${FOLDER}/${randomUUID()}`;
    const timestamp = Math.floor(Date.now() / 1000);
    const signed = { public_id: publicId, timestamp };
    const form = new FormData();
    form.set("file", new Blob([new Uint8Array(data)], { type: "image/webp" }));
    form.set("api_key", c.key);
    form.set("timestamp", String(timestamp));
    form.set("public_id", publicId);
    form.set("signature", signParams(signed, c.secret));
    const res = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/image/upload`, { method: "POST", body: form });
    if (!res.ok) throw new Error(`Cloudinary upload failed (${res.status})`);
    const json = (await res.json()) as { public_id: string; secure_url: string };
    return { publicId: json.public_id, url: json.secure_url };
  },
  async remove(publicId) {
    const c = cloudinaryConfig();
    if (!c || !PUBLIC_ID_RE.test(publicId)) return;
    const timestamp = Math.floor(Date.now() / 1000);
    const form = new URLSearchParams({
      public_id: publicId,
      timestamp: String(timestamp),
      api_key: c.key,
      signature: signParams({ public_id: publicId, timestamp }, c.secret),
    });
    await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/image/destroy`, { method: "POST", body: form }).catch(() => {});
  },
};

/** Routes by publicId shape, so photos stored locally keep working after switching to Cloudinary. */
const router: Storage = {
  save: (data) => (cloudinaryConfig() ? cloudinaryStorage : localStorage_).save(data),
  remove: (publicId) => (publicId.includes("/") ? cloudinaryStorage : localStorage_).remove(publicId),
};

export const storage: Storage = router;
