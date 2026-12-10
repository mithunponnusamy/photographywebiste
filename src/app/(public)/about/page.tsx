import Image from "next/image";
import Link from "next/link";
import { getFeatured, getPhotoPage } from "@/lib/gallery";
import { openGraph } from "@/lib/seo";
import { ABOUT_HEADING, ABOUT_PARAGRAPHS, SITE_NAME } from "@/lib/site";

async function pickPhoto() {
  const featured = await getFeatured();
  return featured[0] ?? (await getPhotoPage(null, null)).photos[0];
}

export async function generateMetadata() {
  const photo = await pickPhoto();
  return {
    title: "About",
    description: ABOUT_PARAGRAPHS[0],
    openGraph: openGraph({ title: `About · ${SITE_NAME}`, description: ABOUT_PARAGRAPHS[0], photo }),
  };
}

export default async function AboutPage() {
  const photo = await pickPhoto();
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-14 md:grid-cols-2">
      <div className="space-y-5">
        <h1 className="text-4xl font-extrabold tracking-tight">{ABOUT_HEADING}</h1>
        {ABOUT_PARAGRAPHS.map((p) => (
          <p key={p} className="text-lg leading-relaxed text-neutral-700 dark:text-neutral-300">{p}</p>
        ))}
        <Link href="/contact" className="inline-block rounded-full bg-gradient-to-r from-orange-600 to-pink-600 px-6 py-3 font-semibold text-white shadow transition hover:scale-105">
          Say hello →
        </Link>
      </div>
      {photo && (
        <div className="relative mx-auto aspect-[4/5] w-full max-w-sm rotate-2 overflow-hidden rounded-3xl border-8 border-white shadow-2xl dark:border-neutral-800">
          <Image src={photo.url} alt={photo.title ?? "A photograph"} fill sizes="(min-width:768px) 384px, 90vw" className="object-cover" priority />
        </div>
      )}
    </div>
  );
}
