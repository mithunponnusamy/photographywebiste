import { notFound } from "next/navigation";
import { CategoryChips } from "@/features/gallery/category-chips";
import { GalleryGrid } from "@/features/gallery/gallery-grid";
import { getCategory, getPhotoPage } from "@/lib/gallery";
import { openGraph } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const slug = (await params).slug;
  const category = await getCategory(slug);
  if (!category) return { title: "Not found" };
  const { photos } = await getPhotoPage(slug, null);
  return {
    title: category.name,
    description: `${category.name} photographs.`,
    openGraph: openGraph({ title: category.name, description: `${category.name} photographs.`, photo: photos[0] }),
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) notFound();
  const page = await getPhotoPage(slug, null);

  return (
    <div>
      <div className="text-white" style={{ background: `linear-gradient(135deg, ${category.accentFrom}, ${category.accentTo})` }}>
        <div className="mx-auto max-w-7xl px-4 py-14">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{category.name}</h1>
        </div>
      </div>
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10">
        <CategoryChips active={slug} />
        <GalleryGrid initial={page.photos} nextCursor={page.nextCursor} category={slug} />
      </div>
    </div>
  );
}
