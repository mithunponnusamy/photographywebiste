import { CategoryChips } from "@/features/gallery/category-chips";
import { GalleryGrid } from "@/features/gallery/gallery-grid";
import { getPhotoPage } from "@/lib/gallery";
import { openGraph } from "@/lib/seo";

export async function generateMetadata() {
  const { photos } = await getPhotoPage(null, null);
  return { title: "Gallery", description: "Every photograph, newest first.", openGraph: openGraph({ title: "Gallery", description: "Every photograph, newest first.", photo: photos[0] }) };
}

export default async function GalleryPage() {
  const page = await getPhotoPage(null, null);
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10">
      <h1 className="text-4xl font-extrabold tracking-tight">Gallery</h1>
      <CategoryChips active={null} />
      <GalleryGrid initial={page.photos} nextCursor={page.nextCursor} category={null} />
    </div>
  );
}
