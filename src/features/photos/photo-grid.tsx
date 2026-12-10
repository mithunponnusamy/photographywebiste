"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Icon } from "@/components/admin/icons";
import { useToast } from "@/components/admin/toast";
import { button, cx, fieldAuto } from "@/components/admin/ui";
import { deletePhotos, publishPhotos, setPhotosCategory, unpublishPhotos, type ActionResult } from "./actions";

export type GridPhoto = {
  id: string;
  url: string;
  title: string | null;
  status: "DRAFT" | "PUBLISHED";
  featured: boolean;
  blurDataUrl: string | null;
  dominantColor: string | null;
  categoryName: string | null;
};

type Props = {
  photos: GridPhoto[];
  categories: { id: string; name: string }[];
  canPublish: boolean;
  /** Query string carried to the edit page so Prev/Next follow the same filters. */
  carry: string;
};

export function PhotoGrid({ photos, categories, canPublish, carry }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const toast = useToast();

  const count = selected.size;
  const allSelected = count === photos.length;

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  function run(action: (f: FormData) => Promise<ActionResult>, extra?: Record<string, string>) {
    const fd = new FormData();
    selected.forEach((id) => fd.append("ids", id));
    Object.entries(extra ?? {}).forEach(([k, v]) => fd.set(k, v));
    start(async () => {
      const r = await action(fd);
      toast.show(r.message, r.ok ? "success" : "error");
      if (r.ok) setSelected(new Set());
    });
  }

  return (
    <>
      <div className="mb-3 flex items-center justify-between text-sm">
        <button type="button" onClick={() => setSelected(allSelected ? new Set() : new Set(photos.map((p) => p.id)))} className="font-medium text-pink-700 hover:underline">
          {allSelected ? "Clear selection" : `Select all ${photos.length} on this page`}
        </button>
        <span className="text-neutral-600">Tick photos to publish, move or delete them together.</span>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {photos.map((p) => {
          const on = selected.has(p.id);
          return (
            <li
              key={p.id}
              className={cx("group relative overflow-hidden rounded-2xl bg-neutral-200 ring-2 transition", on ? "ring-pink-600" : "ring-transparent")}
              style={{ backgroundColor: p.dominantColor ?? undefined }}
            >
              <Link href={`/admin/photos/${p.id}${carry ? `?${carry}` : ""}`} className="block aspect-square" aria-label={`Edit ${p.title ?? "untitled photo"}`}>
                <Image
                  src={p.url}
                  alt={p.title ?? "Photo"}
                  fill
                  sizes="(min-width:1280px) 18vw, (min-width:768px) 24vw, (min-width:640px) 32vw, 48vw"
                  placeholder={p.blurDataUrl ? "blur" : "empty"}
                  blurDataURL={p.blurDataUrl ?? undefined}
                  className={cx("object-cover transition duration-300 group-hover:scale-105", on && "scale-95 rounded-xl")}
                />
              </Link>

              <label className="absolute left-1 top-1 grid h-11 w-11 cursor-pointer place-items-center" title="Select">
                <input
                  type="checkbox"
                  name="ids"
                  value={p.id}
                  checked={on}
                  onChange={() => toggle(p.id)}
                  aria-label={`Select ${p.title ?? "photo"}`}
                  className="h-6 w-6 cursor-pointer rounded-md accent-pink-600"
                />
              </label>

              <span className={cx("absolute right-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-bold shadow", p.status === "PUBLISHED" ? "bg-green-700 text-white" : "bg-amber-300 text-amber-950")}>
                {p.status === "PUBLISHED" ? "Live" : "Draft"}
              </span>

              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-2.5 pb-2 pt-8 text-xs text-white">
                <p className="truncate font-semibold">{p.featured && "★ "}{p.title ?? "Untitled"}</p>
                <p className="truncate text-white/85">{p.categoryName ?? "Uncategorised"}</p>
              </div>
            </li>
          );
        })}
      </ul>

      {count > 0 && (
        <div role="region" aria-label="Bulk actions" className="fixed inset-x-3 bottom-20 z-30 mx-auto flex max-w-3xl flex-wrap items-center gap-2 rounded-2xl bg-neutral-900 p-2.5 text-white shadow-2xl lg:bottom-6 lg:left-[17.5rem] lg:right-6 lg:max-w-none">
          <button onClick={() => setSelected(new Set())} aria-label="Clear selection" className="rounded-lg p-2 hover:bg-white/10"><Icon name="x" className="h-4 w-4" /></button>
          <span className="pr-1 text-sm font-semibold">{count} selected</span>
          {canPublish && (
            <>
              <button disabled={pending} onClick={() => run(publishPhotos)} className={button("success", "min-h-9 px-3")}><Icon name="check" className="h-4 w-4" /> Publish</button>
              <button disabled={pending} onClick={() => run(unpublishPhotos)} className={button("secondary", "min-h-9 px-3")}>Unpublish</button>
            </>
          )}
          <select
            value=""
            disabled={pending}
            onChange={(e) => { if (e.target.value) run(setPhotosCategory, { categoryId: e.target.value === "__none" ? "" : e.target.value }); }}
            aria-label="Move selected photos to a category"
            className={`${fieldAuto} min-h-9 py-1.5`}
          >
            <option value="">Move to…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            <option value="__none">Uncategorised</option>
          </select>
          <button
            disabled={pending}
            onClick={() => { if (window.confirm(`Delete ${count} photo${count === 1 ? "" : "s"} permanently?`)) run(deletePhotos); }}
            aria-label="Delete selected photos"
            className={button("danger", "ml-auto min-h-9 px-3")}
          >
            <Icon name="trash" className="h-4 w-4" /> <span className="hidden sm:inline">Delete</span>
          </button>
        </div>
      )}
    </>
  );
}
