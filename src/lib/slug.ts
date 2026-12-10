/** "Golden Hour & Sunsets!" -> "golden-hour-sunsets" */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Returns `base`, or `base-2`, `base-3`… until `exists` says it's free. */
export async function uniqueSlug(base: string, exists: (s: string) => Promise<boolean>) {
  const root = base || "category";
  let candidate = root;
  for (let n = 2; await exists(candidate); n++) candidate = `${root}-${n}`;
  return candidate;
}
