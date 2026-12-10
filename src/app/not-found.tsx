import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-gradient-to-br from-orange-600 via-pink-600 to-purple-700 p-6 text-center text-white">
      <p className="text-7xl font-extrabold">404</p>
      <h1 className="text-2xl font-semibold">This page wandered off.</h1>
      <Link href="/" className="rounded-full bg-white px-6 py-3 font-semibold text-pink-700 shadow-lg">Back to the gallery</Link>
    </main>
  );
}
