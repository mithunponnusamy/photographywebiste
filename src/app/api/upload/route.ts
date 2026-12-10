import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/guard";
import { can } from "@/lib/permissions";
import { InvalidImageError, MAX_UPLOAD_BYTES, processImage } from "@/lib/process-image";
import { storage } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const user = await getActiveUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (!can(user, "photo:upload")) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file provided." }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "File is larger than 15 MB." }, { status: 413 });
  }

  let processed;
  try {
    processed = await processImage(Buffer.from(await file.arrayBuffer()));
  } catch (e) {
    if (e instanceof InvalidImageError) return NextResponse.json({ error: e.message }, { status: 415 });
    throw e;
  }

  const categoryId = form?.get("categoryId");
  const category =
    typeof categoryId === "string" && categoryId
      ? await db.category.findUnique({ where: { id: categoryId }, select: { id: true } })
      : null;

  const saved = await storage.save(processed.data);
  try {
    const photo = await db.photo.create({
      data: {
        publicId: saved.publicId,
        url: saved.url,
        width: processed.width,
        height: processed.height,
        blurDataUrl: processed.blurDataUrl,
        dominantColor: processed.dominantColor,
        categoryId: category?.id,
        uploadedById: user.id,
        status: "DRAFT",
      },
      select: { id: true, url: true },
    });
    return NextResponse.json(photo, { status: 201 });
  } catch (e) {
    await storage.remove(saved.publicId); // don't orphan the file if the DB write fails
    throw e;
  }
}
