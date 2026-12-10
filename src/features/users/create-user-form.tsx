"use client";

import { useActionState } from "react";
import { useToast } from "@/components/admin/toast";
import { button, field } from "@/components/admin/ui";
import { createUser, type FormState } from "./actions";

export function CreateUserForm() {
  const toast = useToast();
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const r = await createUser(prev, fd);
    if (r?.ok) toast.show(r.ok);
    return r;
  }, undefined);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-semibold">Name<input name="name" required autoComplete="off" className={`${field} mt-1 font-normal`} /></label>
      <label className="text-sm font-semibold">Email<input name="email" type="email" required autoComplete="off" className={`${field} mt-1 font-normal`} /></label>
      <label className="text-sm font-semibold">Temporary password
        <input name="password" type="password" required minLength={10} autoComplete="new-password" placeholder="At least 10 characters" className={`${field} mt-1 font-normal`} />
      </label>
      <label className="text-sm font-semibold">Role
        <select name="role" defaultValue="ADMIN" className={`${field} mt-1 font-normal`}>
          <option value="ADMIN">Admin</option>
          <option value="EDITOR">Editor</option>
          <option value="SUPER_ADMIN">Super admin</option>
        </select>
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button disabled={pending} className={button("primary")}>{pending ? "Adding…" : "Add user"}</button>
        {state?.error && <p role="alert" className="text-sm font-medium text-red-700">{state.error}</p>}
      </div>
    </form>
  );
}
