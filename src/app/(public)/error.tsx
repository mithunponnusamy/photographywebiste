"use client";

export default function PublicError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold">Something went wrong</h1>
      <p className="mt-3 text-neutral-600 dark:text-neutral-400">We couldn&apos;t load this page. Please try again.</p>
      <button onClick={reset} className="mt-6 rounded-full bg-gradient-to-r from-orange-600 to-pink-600 px-6 py-3 font-semibold text-white">
        Try again
      </button>
    </div>
  );
}
