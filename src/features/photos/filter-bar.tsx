"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/admin/icons";
import { field, fieldAuto } from "@/components/admin/ui";

type Props = { categories: { id: string; name: string }[]; status?: string; category?: string; q?: string };

/** Category dropdown + title search. Keeps the status tab; resets to page 1. */
export function FilterBar({ categories, status, category, q }: Props) {
  const router = useRouter();
  const [text, setText] = useState(q ?? "");

  function go(next: { category?: string; q?: string }) {
    const p = new URLSearchParams();
    if (status) p.set("status", status);
    const c = next.category ?? category;
    const query = next.q ?? text;
    if (c) p.set("category", c);
    if (query.trim()) p.set("q", query.trim());
    const s = p.toString();
    router.push(`/admin/photos${s ? `?${s}` : ""}`);
  }

  return (
    <div className="flex flex-wrap gap-2">
      <form
        role="search"
        onSubmit={(e) => { e.preventDefault(); go({ q: text }); }}
        className="relative min-w-52 flex-1"
      >
        <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          type="search"
          placeholder="Search by title…"
          aria-label="Search photos by title"
          className={`${field} pl-9`}
        />
      </form>
      <select
        value={category ?? ""}
        onChange={(e) => go({ category: e.target.value })}
        aria-label="Filter by category"
        className={`${fieldAuto} min-w-44`}
      >
        <option value="">All categories</option>
        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        <option value="none">Uncategorised</option>
      </select>
    </div>
  );
}
