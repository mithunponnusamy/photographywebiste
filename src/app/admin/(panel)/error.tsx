"use client";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="space-y-4 rounded-xl border border-red-200 bg-red-50 p-6">
      <h1 className="text-xl font-bold text-red-800">Something went wrong</h1>
      <p className="text-red-700">The action failed. Your data wasn&apos;t changed unless you saw a success message.</p>
      <button onClick={reset} className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white">Try again</button>
    </div>
  );
}
