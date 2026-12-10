"use client";

import imageCompression from "browser-image-compression";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { Icon } from "@/components/admin/icons";
import { useToast } from "@/components/admin/toast";
import { button, cx, field } from "@/components/admin/ui";
import { publishPhotos } from "./actions";

type Item = {
  id: string;
  file: File;
  preview: string;
  status: "queued" | "uploading" | "done" | "error";
  progress: number;
  photoId?: string;
  error?: string;
};

const CONCURRENCY = 3;

function send(file: Blob, name: string, categoryId: string, onProgress: (p: number) => void) {
  return new Promise<string>((resolve, reject) => {
    const body = new FormData();
    body.set("file", file, name);
    if (categoryId) body.set("categoryId", categoryId);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      if (xhr.status === 201) {
        try { return resolve(JSON.parse(xhr.responseText).id); } catch { return resolve(""); }
      }
      let msg = `Upload failed (${xhr.status})`;
      try { msg = JSON.parse(xhr.responseText).error ?? msg; } catch {}
      reject(new Error(msg));
    };
    xhr.onerror = () => reject(new Error("Network error"));
    xhr.send(body);
  });
}

export function UploadForm({ categories, canPublish }: { categories: { id: string; name: string }[]; canPublish: boolean }) {
  const [items, setItems] = useState<Item[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [dragging, setDragging] = useState(false);
  const [published, setPublished] = useState(false);
  const [publishing, startPublish] = useTransition();
  const toast = useToast();
  const running = useRef(false);
  const itemsRef = useRef<Item[]>([]);

  const patch = (id: string, p: Partial<Item>) => {
    itemsRef.current = itemsRef.current.map((i) => (i.id === id ? { ...i, ...p } : i));
    setItems(itemsRef.current);
  };

  async function uploadOne(item: Item) {
    patch(item.id, { status: "uploading", progress: 0, error: undefined });
    try {
      // Shrink on the phone first: ~8 MB photo -> ~1 MB, saving mobile data.
      const small = await imageCompression(item.file, {
        maxWidthOrHeight: 2560,
        maxSizeMB: 2,
        initialQuality: 0.85,
        useWebWorker: false, // the default worker is fetched from a public CDN; stay self-contained
        fileType: "image/jpeg",
      }).catch(() => item.file); // fall back to the original if compression fails
      const photoId = await send(small, item.file.name, categoryId, (progress) => patch(item.id, { progress }));
      patch(item.id, { status: "done", progress: 100, photoId });
    } catch (e) {
      patch(item.id, { status: "error", error: e instanceof Error ? e.message : "Failed" });
    }
  }

  async function pump() {
    if (running.current) return;
    running.current = true;
    const worker = async () => {
      for (;;) {
        const next = itemsRef.current.find((i) => i.status === "queued");
        if (!next) return;
        patch(next.id, { status: "uploading" }); // claim before awaiting
        await uploadOne(next);
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    running.current = false;
  }

  function add(files: FileList | File[]) {
    const imgs = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (imgs.length === 0) return;
    setPublished(false);
    const added: Item[] = imgs.map((file) => ({ id: crypto.randomUUID(), file, preview: URL.createObjectURL(file), status: "queued", progress: 0 }));
    itemsRef.current = [...itemsRef.current, ...added];
    setItems(itemsRef.current);
    void pump();
  }

  function retry(id: string) {
    patch(id, { status: "queued", error: undefined });
    void pump();
  }

  function publishAll() {
    const fd = new FormData();
    items.forEach((i) => i.status === "done" && i.photoId && fd.append("ids", i.photoId));
    startPublish(async () => {
      const r = await publishPhotos(fd);
      toast.show(r.message, r.ok ? "success" : "error");
      if (r.ok) setPublished(true);
    });
  }

  const done = items.filter((i) => i.status === "done").length;
  const failed = items.filter((i) => i.status === "error").length;
  const busy = items.some((i) => i.status === "queued" || i.status === "uploading");

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
        <label className="block text-sm font-semibold">
          1. Choose a category <span className="font-normal text-neutral-600">(optional — you can change it later)</span>
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={`${field} mt-1 max-w-sm font-normal`}>
            <option value="">Uncategorised</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
      </div>

      <label
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); add(e.dataTransfer.files); }}
        className={cx(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-10 text-center transition focus-within:ring-2 focus-within:ring-pink-300",
          dragging ? "border-pink-600 bg-pink-50" : "border-neutral-300 bg-white hover:border-pink-500",
        )}
      >
        <span className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-pink-600 to-purple-600 text-white"><Icon name="upload" className="h-7 w-7" /></span>
        <span className="text-lg font-bold">2. Tap to choose photos</span>
        <span className="text-sm text-neutral-600">or drag and drop them here · JPEG, PNG or WebP · select as many as you like</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ""; }}
        />
      </label>

      {items.length > 0 && (
        <div className="space-y-4">
          <p aria-live="polite" className="text-sm font-medium text-neutral-700">
            {done} of {items.length} uploaded{failed > 0 && ` · ${failed} failed`}
            {busy && " …"}
          </p>
          <div className="h-2 overflow-hidden rounded-full bg-neutral-200" aria-hidden>
            <div className="h-full bg-gradient-to-r from-pink-600 to-purple-600 transition-all" style={{ width: `${(done / items.length) * 100}%` }} />
          </div>

          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8">
            {items.map((i) => (
              <li key={i.id} className="relative aspect-square overflow-hidden rounded-xl bg-neutral-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i.preview} alt="" className={cx("h-full w-full object-cover", i.status !== "done" && "opacity-60")} />
                {i.status === "done" && <span className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-green-600 text-white"><Icon name="check" className="h-4 w-4" /></span>}
                {i.status === "uploading" && (
                  <div className="absolute inset-x-1 bottom-1 h-1.5 overflow-hidden rounded bg-white/70">
                    <div className="h-full bg-pink-600" style={{ width: `${i.progress}%` }} />
                  </div>
                )}
                {i.status === "queued" && <span className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-center text-[11px] text-white">Waiting…</span>}
                {i.status === "error" && (
                  <button onClick={() => retry(i.id)} title={i.error} className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-red-900/80 p-1 text-center text-[11px] font-semibold text-white">
                    <span className="line-clamp-2">{i.error}</span>
                    <span className="underline">Retry</span>
                  </button>
                )}
              </li>
            ))}
          </ul>

          {done > 0 && !busy && (
            <div className="rounded-2xl border border-green-200 bg-green-50 p-5">
              <p className="font-bold text-green-900">{published ? "Published! They're live on your site." : `${done} photo${done === 1 ? "" : "s"} uploaded as drafts.`}</p>
              <p className="mb-4 text-sm text-green-900/80">
                {published ? "You can still edit titles and categories any time." : "Drafts aren't visible to visitors yet. Publish them now, or review them one by one first."}
              </p>
              <div className="flex flex-wrap gap-2">
                {canPublish && !published && (
                  <button disabled={publishing} onClick={publishAll} className={button("success")}>
                    <Icon name="check" className="h-4 w-4" /> {publishing ? "Publishing…" : `Publish all ${done}`}
                  </button>
                )}
                <Link href="/admin/photos?status=DRAFT" className={button("secondary")}>Review {done} draft{done === 1 ? "" : "s"} →</Link>
                {published && <Link href="/" target="_blank" className={button("secondary")}>View site ↗</Link>}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
