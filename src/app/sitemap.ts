import type { MetadataRoute } from "next";
import { getCategories } from "@/lib/gallery";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const categories = await getCategories();
  return [
    { url: SITE_URL, priority: 1 },
    { url: `${SITE_URL}/gallery`, priority: 0.9 },
    ...categories.map((c) => ({ url: `${SITE_URL}/c/${c.slug}`, priority: 0.7 })),
    { url: `${SITE_URL}/about`, priority: 0.5 },
    { url: `${SITE_URL}/contact`, priority: 0.4 },
  ];
}
