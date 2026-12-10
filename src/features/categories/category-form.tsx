"use client";

import { useActionState, useState } from "react";
import { useToast } from "@/components/admin/toast";
import { button, field } from "@/components/admin/ui";
import { saveCategory, type FormState } from "./actions";

type Props = { category?: { id: string; name: string; accentFrom: string; accentTo: string } };

export function CategoryForm({ category }: Props) {
  const toast = useToast();
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const r = await saveCategory(prev, fd);
    if (r?.ok) toast.show(r.ok);
    return r;
  }, undefined);
  const [from, setFrom] = useState(category?.accentFrom ?? "#f97316");
  const [to, setTo] = useState(category?.accentTo ?? "#ec4899");
  const color = "h-10 w-12 cursor-pointer rounded-lg border border-neutral-300 bg-white p-1";

  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      {category && <input type="hidden" name="id" value={category.id} />}
      <label className="min-w-48 flex-1 text-sm font-semibold">
        {category ? "Name" : "New category name"}
        <input name="name" required maxLength={40} defaultValue={category?.name} placeholder="e.g. Sunset" className={`${field} mt-1 font-normal`} />
      </label>
      <label className="text-sm font-semibold">Colour from<input type="color" name="accentFrom" value={from} onChange={(e) => setFrom(e.target.value)} className={`${color} mt-1 block`} /></label>
      <label className="text-sm font-semibold">to<input type="color" name="accentTo" value={to} onChange={(e) => setTo(e.target.value)} className={`${color} mt-1 block`} /></label>
      <span aria-hidden className="h-10 w-24 rounded-xl shadow-inner" style={{ background: `linear-gradient(135deg, ${from}, ${to})` }} />
      <button disabled={pending} className={button("primary")}>{pending ? "Saving…" : category ? "Save" : "Add category"}</button>
      {state?.error && <p role="alert" className="w-full text-sm font-medium text-red-700">{state.error}</p>}
    </form>
  );
}
