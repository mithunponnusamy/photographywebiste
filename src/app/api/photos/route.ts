import { NextResponse } from "next/server";
import { z } from "zod";
import { getPhotoPage } from "@/lib/gallery";

const query = z.object({
  category: z.string().max(80).optional(),
  cursor: z.string().max(40).optional(),
});

// Public, read-only: published photos only (enforced in getPhotoPage).
export async function GET(req: Request) {
  const parsed = query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const { category, cursor } = parsed.data;
  return NextResponse.json(await getPhotoPage(category ?? null, cursor ?? null));
}
