// Shared admin building blocks (server-safe: no hooks here).
import type { ReactNode } from "react";

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");

const base =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-600 disabled:cursor-not-allowed disabled:opacity-50";
const variants = {
  primary: "bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-sm hover:brightness-110",
  secondary: "border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50",
  danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
  success: "bg-green-700 text-white hover:bg-green-800",
  ghost: "text-neutral-700 hover:bg-neutral-100",
};
export const button = (variant: keyof typeof variants = "secondary", extra?: string) => cx(base, variants[variant], extra);

const fieldBase =
  "rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-pink-600 focus:outline-none focus:ring-2 focus:ring-pink-200 disabled:bg-neutral-100";
export const field = `w-full ${fieldBase}`;
/** For selects/inputs that should size to their content (toolbars, table rows). */
export const fieldAuto = `w-auto ${fieldBase}`;

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-neutral-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx("rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5", className)}>{children}</section>;
}

const tones = {
  green: "bg-green-100 text-green-800",
  amber: "bg-amber-100 text-amber-900",
  neutral: "bg-neutral-100 text-neutral-700",
  pink: "bg-pink-100 text-pink-800",
  purple: "bg-purple-100 text-purple-800",
};
export function Badge({ tone = "neutral", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={cx("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-12 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-md text-sm text-neutral-600">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
