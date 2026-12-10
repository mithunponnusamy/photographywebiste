"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import Lightbox from "yet-another-react-lightbox";
import Captions from "yet-another-react-lightbox/plugins/captions";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/captions.css";
import { imgSrc } from "@/lib/image-url";
import type { GalleryPhoto, PhotoPage } from "@/lib/gallery";

type Props = {
  initial: GalleryPhoto[];
  nextCursor: string | null;
  /** Category slug to keep paginating within; null = all photos. */
  category: string | null;
  /** Disable infinite scroll (e.g. the featured strip). */
  fixed?: boolean;
};

export function GalleryGrid({ initial, nextCursor, category, fixed }: Props) {
  const [photos, setPhotos] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<number>(-1);
  const sentinel = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  // Reset when the server hands us a different list (e.g. after a revalidation).
  useEffect(() => {
    setPhotos(initial);
    setCursor(nextCursor);
  }, [initial, nextCursor]);

  const loadMore = useCallback(async () => {
    if (busy.current || !cursor || fixed) return;
    busy.current = true;
    setLoading(true);
    setFailed(false);
    try {
      const qs = new URLSearchParams({ cursor });
      if (category) qs.set("category", category);
      const res = await fetch(`/api/photos?${qs}`);
      if (!res.ok) throw new Error(String(res.status));
      const page: PhotoPage = await res.json();
      setPhotos((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...page.photos.filter((p) => !seen.has(p.id))];
      });
      setCursor(page.nextCursor);
    } catch {
      setFailed(true);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [cursor, category, fixed]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !cursor || fixed || failed) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && loadMore(), { rootMargin: "800px" });
    io.observe(el);
    return () => io.disconnect();
  }, [cursor, fixed, failed, loadMore]);

  if (photos.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-neutral-300 p-12 text-center text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
        Nothing here yet — check back soon.
      </p>
    );
  }

  return (
    <>
      <ul className="columns-2 gap-3 md:columns-3 lg:columns-4">
        {photos.map((p, i) => (
          <li key={p.id} className="mb-3 break-inside-avoid">
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={`Open ${p.title ?? "photo"}`}
              className="group relative block w-full overflow-hidden rounded-xl outline-offset-2 focus-visible:outline-2 focus-visible:outline-pink-500"
              style={{ aspectRatio: `${p.width} / ${p.height}`, backgroundColor: p.dominantColor ?? "#e5e5e5" }}
            >
              <Image
                src={p.url}
                alt={p.title ?? p.category?.name ?? "Photograph"}
                fill
                sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw"
                priority={i < 4}
                placeholder={p.blurDataUrl ? "blur" : "empty"}
                blurDataURL={p.blurDataUrl ?? undefined}
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <span
                className="absolute inset-0 flex items-end bg-gradient-to-t p-3 text-left opacity-0 transition duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
                style={{
                  backgroundImage: p.category
                    ? `linear-gradient(to top, ${p.category.accentFrom}d9, ${p.category.accentTo}33 60%, transparent)`
                    : "linear-gradient(to top, #000000a0, transparent 60%)",
                }}
              >
                <span className="text-sm font-semibold text-white drop-shadow">{p.title ?? p.category?.name}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {!fixed && cursor && <div ref={sentinel} aria-hidden className="h-10" />}
      {loading && <p role="status" className="py-6 text-center text-sm text-neutral-500 dark:text-neutral-400">Loading more…</p>}
      {failed && (
        <p className="py-6 text-center text-sm">
          Couldn&apos;t load more photos.{" "}
          <button onClick={loadMore} className="font-medium text-pink-600 underline dark:text-pink-400">Try again</button>
        </p>
      )}

      <Lightbox
        open={open >= 0}
        close={() => setOpen(-1)}
        index={Math.max(open, 0)}
        plugins={[Captions]}
        slides={photos.map((p) => ({
          src: imgSrc(p.url, 1920),
          width: p.width,
          height: p.height,
          alt: p.title ?? "Photograph",
          title: p.title ?? undefined,
          description: p.caption ?? undefined,
        }))}
        carousel={{ finite: false, preload: 2 }}
        animation={{ swipe: 250 }}
        controller={{ closeOnBackdropClick: true }}
      />
    </>
  );
}
