"use client";

import { useState, useTransition } from "react";
import { useToast } from "@/components/admin/toast";
import { Badge, button, fieldAuto } from "@/components/admin/ui";
import { setUserActive, setUserRole, type ActionResult } from "./actions";

type Props = {
  user: { id: string; name: string; email: string; role: "SUPER_ADMIN" | "ADMIN" | "EDITOR"; active: boolean };
  self: boolean;
};

export function UserRow({ user, self }: Props) {
  const [role, setRole] = useState(user.role);
  const [pending, start] = useTransition();
  const toast = useToast();

  function run(action: (f: FormData) => Promise<ActionResult>, extra: Record<string, string>, onFail?: () => void) {
    const fd = new FormData();
    fd.set("id", user.id);
    Object.entries(extra).forEach(([k, v]) => fd.set(k, v));
    start(async () => {
      const r = await action(fd);
      toast.show(r.message, r.ok ? "success" : "error");
      if (!r.ok) onFail?.();
    });
  }

  return (
    <li className="flex flex-wrap items-center gap-3 py-4 first:pt-0 last:pb-0">
      <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-orange-500 to-pink-600 font-bold text-white">
        {user.name.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <p className="truncate font-semibold">{user.name} {self && <Badge tone="pink">You</Badge>}</p>
        <p className="truncate text-sm text-neutral-600">{user.email}</p>
      </div>
      <label className="text-sm">
        <span className="sr-only">Role for {user.name}</span>
        <select
          value={role}
          disabled={self || pending}
          onChange={(e) => {
            const next = e.target.value as Props["user"]["role"];
            const prev = role;
            setRole(next);
            run(setUserRole, { role: next }, () => setRole(prev));
          }}
          className={fieldAuto}
        >
          <option value="SUPER_ADMIN">Super admin</option>
          <option value="ADMIN">Admin</option>
          <option value="EDITOR">Editor</option>
        </select>
      </label>
      <div className="flex min-w-32 items-center justify-end gap-2">
        <Badge tone={user.active ? "green" : "neutral"}>{user.active ? "Active" : "Disabled"}</Badge>
        {!self && (
          <button
            disabled={pending}
            onClick={() => run(setUserActive, { active: String(!user.active) })}
            className={button(user.active ? "danger" : "secondary", "min-h-9 px-3")}
          >
            {user.active ? "Disable" : "Enable"}
          </button>
        )}
      </div>
    </li>
  );
}
