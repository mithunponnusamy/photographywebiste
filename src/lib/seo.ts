import { imgSrc } from "@/lib/image-url";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

/**
 * Full Open Graph block for a page. Next.js replaces (does not merge) the parent's
 * `openGraph`, so every page that sets one must repeat the site-wide fields.
 */
export function openGraph(opts: {
  title: string;
  description?: string;
  photo?: { url: string; title?: string | null };
}) {
  const { title, description = SITE_TAGLINE, photo } = opts;
  return {
    title,
    description,
    siteName: SITE_NAME,
    type: "website" as const,
    images: photo ? [{ url: imgSrc(photo.url, 1200), width: 1200, alt: photo.title ?? title }] : undefined,
  };
}
