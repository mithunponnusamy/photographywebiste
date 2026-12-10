"use client";

import { createContext, useCallback, useContext, useState } from "react";

type Tone = "success" | "error";
type Toast = { id: number; message: string; tone: Tone };
const Ctx = createContext<{ show: (message: string, tone?: Tone) => void }>({ show() {} });

export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const show = useCallback((message: string, tone: Tone = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  return (
    <Ctx.Provider value={{ show }}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6">
        {toasts.map((t) => (
          <p
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={`pointer-events-auto max-w-md rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${t.tone === "error" ? "bg-red-700" : "bg-neutral-900"}`}
          >
            {t.tone === "success" ? "✓ " : "⚠ "}
            {t.message}
          </p>
        ))}
      </div>
    </Ctx.Provider>
  );
}
