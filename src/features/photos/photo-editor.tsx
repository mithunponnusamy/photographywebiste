"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useTransition } from "react";
import { Icon } from "@/components/admin/icons";
import { useToast } from "@/components/admin/toast";
import { button, field } from "@/components/admin/ui";
import { deleteOnePhoto, publishPhotos, unpublishPhotos, updatePhoto, type FormState } from "./actions";

type Props = {
  photo: { id: string; title: string | null; caption: string | null; categoryId: string | null; featured: boolean; status: "DRAFT" | "PUBLISHED" };
  categories: { id: string; name: string }[];
  canPublish: boolean;
  canDelete: boolean;
  prevHref: string | null;
  nextHref: string | null;
};

export function PhotoEditor({ photo, categories, canPublish, canDelete, prevHref, nextHref }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();

  const [state, save, saving] = useActionState<FormState, FormData>(async (prev, fd) => {
    const r = await updatePhoto(prev, fd);
    if (r?.ok) toast.show("Changes saved.");
    return r;
  }, undefined);

  // ← / → move between photos (ignored while typing in a field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowLeft" && prevHref) router.push(prevHref);
      if (e.key === "ArrowRight" && nextHref) router.push(nextHref);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, prevHref, nextHref]);

  const idForm = () => {
    const fd = new FormData();
    fd.set("ids", photo.id);
    return fd;
  };

  function setStatus(publish: boolean, thenNext = false) {
    start(async () => {
      const r = await (publish ? publishPhotos : unpublishPhotos)(idForm());
      toast.show(r.message, r.ok ? "success" : "error");
      if (r.ok && thenNext && nextHref) router.push(nextHref);
      else router.refresh();
    });
  }

  const published = photo.status === "PUBLISHED";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {prevHref ? <Link href={prevHref} className={button("secondary")} aria-label="Previous photo"><Icon name="arrowLeft" className="h-4 w-4" /> Prev</Link>
            : <button type="button" disabled className={button("secondary")}><Icon name="arrowLeft" className="h-4 w-4" /> Prev</button>}
          {nextHref ? <Link href={nextHref} className={button("secondary")} aria-label="Next photo">Next <Icon name="arrowRight" className="h-4 w-4" /></Link>
            : <button type="button" disabled className={button("secondary")}>Next <Icon name="arrowRight" className="h-4 w-4" /></button>}
        </div>
        <p className="hidden text-xs text-neutral-600 sm:block">Tip: use the ← → arrow keys to flip through photos.</p>
      </div>

      <form action={save} className="space-y-4">
        <input type="hidden" name="id" value={photo.id} />
        <label className="block text-sm font-semibold">Title
          <input name="title" defaultValue={photo.title ?? ""} maxLength={120} placeholder="e.g. Golden hour at the beach" className={`${field} mt-1 font-normal`} />
        </label>
        <label className="block text-sm font-semibold">Caption <span className="font-normal text-neutral-600">(optional)</span>
          <textarea name="caption" defaultValue={photo.caption ?? ""} maxLength={1000} rows={3} placeholder="A sentence about this moment" className={`${field} mt-1 font-normal`} />
        </label>
        <label className="block text-sm font-semibold">Category
          <select name="categoryId" defaultValue={photo.categoryId ?? ""} className={`${field} mt-1 font-normal`}>
            <option value="">Uncategorised</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        {canPublish ? (
          <label className="flex items-center gap-3 rounded-xl bg-neutral-50 p-3 text-sm">
            <input type="checkbox" name="featured" defaultChecked={photo.featured} className="h-5 w-5 accent-pink-600" />
            <span><strong>Feature on the home page</strong><span className="block text-neutral-600">Featured photos appear in the home-page hero and highlights.</span></span>
          </label>
        ) : photo.featured ? <input type="hidden" name="featured" value="on" /> : null}

        {state?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{state.error}</p>}
        <button disabled={saving} className={button("primary", "w-full sm:w-auto")}>{saving ? "Saving…" : "Save changes"}</button>
      </form>

      <div className="flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-5">
        {canPublish && !published && (
          <>
            <button disabled={pending} onClick={() => setStatus(true)} className={button("success")}><Icon name="check" className="h-4 w-4" /> Publish</button>
            {nextHref && <button disabled={pending} onClick={() => setStatus(true, true)} className={button("secondary")}>Publish &amp; next →</button>}
          </>
        )}
        {canPublish && published && <button disabled={pending} onClick={() => setStatus(false)} className={button("secondary")}>Unpublish</button>}
        {canDelete && (
          <form
            action={deleteOnePhoto}
            className="ml-auto"
            onSubmit={(e) => { if (!window.confirm("Delete this photo permanently?")) e.preventDefault(); }}
          >
            <input type="hidden" name="ids" value={photo.id} />
            <button className={button("danger")}><Icon name="trash" className="h-4 w-4" /> Delete</button>
          </form>
        )}
      </div>
    </div>
  );
}
