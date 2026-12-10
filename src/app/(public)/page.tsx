import Image from "next/image";
import Link from "next/link";
import { GalleryGrid } from "@/features/gallery/gallery-grid";
import { getCategories, getFeatured, getPhotoPage } from "@/lib/gallery";
import { openGraph } from "@/lib/seo";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export async function generateMetadata() {
  const featured = await getFeatured();
  const photo = featured[0] ?? (await getPhotoPage(null, null)).photos[0];
  return { title: { absolute: `${SITE_NAME} — ${SITE_TAGLINE.split(" — ")[0]}` }, openGraph: openGraph({ title: SITE_NAME, photo }) };
}

export default async function Home() {
  const [featured, categories] = await Promise.all([getFeatured(), getCategories()]);
  const collage = featured.slice(0, 3);
  const tilt = ["-rotate-6 translate-y-4", "rotate-2 z-10 scale-110", "rotate-6 translate-y-6"];

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-orange-600 via-pink-600 to-purple-700 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
          <div className="space-y-6">
            <h1 className="text-5xl font-extrabold leading-tight tracking-tight sm:text-6xl">
              Moments,<br />collected.
            </h1>
            <p className="max-w-md text-lg text-white">{SITE_TAGLINE}</p>
            <Link href="/gallery" className="inline-block rounded-full bg-white px-6 py-3 font-semibold text-pink-700 shadow-lg transition hover:scale-105">
              Browse the gallery →
            </Link>
          </div>
          {collage.length > 0 && (
            <div className="flex items-center justify-center gap-0 py-6" aria-hidden>
              {collage.map((p, i) => (
                <div key={p.id} className={`relative -mx-3 h-56 w-40 shrink-0 overflow-hidden rounded-2xl border-4 border-white shadow-2xl sm:h-72 sm:w-52 ${tilt[i]}`}>
                  <Image src={p.url} alt="" fill sizes="208px" priority className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-14">
          <h2 className="mb-6 text-2xl font-bold">Explore by mood</h2>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {categories.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/c/${c.slug}`}
                  className="group relative block aspect-[4/5] overflow-hidden rounded-2xl"
                  style={{ background: `linear-gradient(135deg, ${c.accentFrom}, ${c.accentTo})` }}
                >
                  {c.cover && (
                    <Image src={c.cover.url} alt="" fill sizes="(min-width:768px) 25vw, 50vw" className="object-cover opacity-90 mix-blend-multiply transition duration-500 group-hover:scale-110" />
                  )}
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4 text-white">
                    <span className="block text-lg font-bold">{c.name}</span>
                    <span className="text-xs opacity-90">{c.count} photo{c.count === 1 ? "" : "s"}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-16">
          <h2 className="mb-6 text-2xl font-bold">Featured</h2>
          <GalleryGrid initial={featured} nextCursor={null} category={null} fixed />
        </section>
      )}

      {featured.length === 0 && categories.length === 0 && (
        <section className="mx-auto max-w-7xl px-4 py-24 text-center text-neutral-500 dark:text-neutral-400">
          The gallery is being curated — photos coming soon.
        </section>
      )}
    </>
  );
}
