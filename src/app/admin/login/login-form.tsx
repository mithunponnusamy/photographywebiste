"use client";

import { useActionState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(login, undefined);
  const input =
    "w-full rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-white placeholder-white/50 outline-none focus:border-white/60";
  return (
    <form action={action} className="space-y-4">
      <input name="email" type="email" required autoComplete="username" placeholder="Email" className={input} />
      <input name="password" type="password" required autoComplete="current-password" placeholder="Password" className={input} />
      {error && <p role="alert" className="rounded-lg bg-red-950/60 px-3 py-2 text-sm font-medium text-white">{error}</p>}
      <button
        disabled={pending}
        className="w-full rounded-lg bg-white py-2 font-semibold text-pink-700 transition hover:bg-pink-50 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
