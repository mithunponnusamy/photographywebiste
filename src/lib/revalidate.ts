import { revalidateTag } from "next/cache";

export const GALLERY_TAG = "gallery";

/** Call after anything that changes what visitors see (publish, edit, delete, categories). */
export function revalidateGallery() {
  revalidateTag(GALLERY_TAG);
}
