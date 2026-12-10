/**
 * Bulk-import photos from a folder on this computer.
 *   npm run import -- <folder> [--publish] [--category <slug>] [--user <email>]
 *
 * - Sub-folders are categories:  <folder>/sunset/*.jpg  -> category "sunset" (created if missing)
 * - Files directly in <folder> go to --category, or stay uncategorised.
 * - Photos are imported as DRAFTS unless you pass --publish.
 * Every file goes through the same validation/processing as the upload page
 * (real-image check, EXIF stripped, resized, blur placeholder).
 */
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { InvalidImageError, MAX_UPLOAD_BYTES, processImage } from "../src/lib/process-image";
import { slugify } from "../src/lib/slug";
import { storage } from "../src/lib/storage";

const db = new PrismaClient();
const IMAGE_RE = /\.(jpe?g|png|webp)$/i;

function flag(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? undefined : (process.argv[i + 1]?.startsWith("--") ? "" : process.argv[i + 1] ?? "");
}

async function categoryFor(name: string, cache: Map<string, string>) {
  const slug = slugify(name);
  if (!slug) return null;
  if (cache.has(slug)) return cache.get(slug)!;
  const existing = await db.category.findUnique({ where: { slug } });
  const cat =
    existing ??
    (await db.category.create({
      data: { slug, name: name.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), order: await db.category.count() },
    }));
  cache.set(slug, cat.id);
  return cat.id;
}

async function main() {
  const folder = process.argv[2];
  if (!folder || folder.startsWith("--")) throw new Error("Usage: npm run import -- <folder> [--publish] [--category <slug>] [--user <email>]");
  const publish = process.argv.includes("--publish");

  const email = flag("user");
  const uploader = await db.user.findFirst({
    where: { active: true, ...(email ? { email } : { role: "SUPER_ADMIN" }) },
  });
  if (!uploader) throw new Error("No matching active user found.");

  const cache = new Map<string, string>();
  const jobs: { file: string; categoryId: string | null }[] = [];
  const defaultCat = flag("category");
  const defaultCatId = defaultCat ? await categoryFor(defaultCat, cache) : null;

  for (const entry of (await readdir(folder, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))) {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      const categoryId = await categoryFor(entry.name, cache);
      for (const f of (await readdir(full)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })))
        if (IMAGE_RE.test(f)) jobs.push({ file: path.join(full, f), categoryId });
    } else if (IMAGE_RE.test(entry.name)) {
      jobs.push({ file: full, categoryId: defaultCatId });
    }
  }
  if (jobs.length === 0) throw new Error("No .jpg/.png/.webp files found.");

  let ok = 0, skipped = 0;
  for (const [i, job] of jobs.entries()) {
    try {
      if ((await stat(job.file)).size > MAX_UPLOAD_BYTES) throw new InvalidImageError("larger than 15 MB");
      const img = await processImage(await readFile(job.file));
      const saved = await storage.save(img.data);
      await db.photo.create({
        data: {
          publicId: saved.publicId, url: saved.url, width: img.width, height: img.height,
          blurDataUrl: img.blurDataUrl, dominantColor: img.dominantColor,
          categoryId: job.categoryId, uploadedById: uploader.id,
          status: publish ? "PUBLISHED" : "DRAFT",
          // Keep file order: later files are slightly newer so the first file ends up first on the site.
          createdAt: new Date(Date.now() - (jobs.length - i) * 1000),
        },
      });
      ok++;
    } catch (e) {
      skipped++;
      console.warn(`\nSkipped ${path.basename(job.file)}: ${e instanceof Error ? e.message : e}`);
    }
    process.stdout.write(`\r${ok + skipped}/${jobs.length}`);
  }
  console.log(`\nImported ${ok} photo${ok === 1 ? "" : "s"} as ${publish ? "PUBLISHED" : "drafts"}${skipped ? `, skipped ${skipped}` : ""}.`);
  console.log("Restart/rebuild the production server (or just use `npm run dev`) to see them on the public site.");
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
