import { readLocal } from "@/lib/storage";

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const file = await readLocal(name);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "image/webp",
      // Filenames are random UUIDs and never reused, so this is safe to cache forever.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
