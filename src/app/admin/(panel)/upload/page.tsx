import { PageHeader } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guard";
import { can } from "@/lib/permissions";
import { UploadForm } from "@/features/photos/upload-form";

export const metadata = { title: "Upload photos" };

export default async function UploadPage() {
  const user = await requireUser("photo:upload");
  const categories = await db.category.findMany({ orderBy: [{ order: "asc" }, { name: "asc" }], select: { id: true, name: true } });
  return (
    <div>
      <PageHeader title="Upload photos" description="Add photos from your phone or computer. They're resized automatically, and location data is removed for privacy." />
      <UploadForm categories={categories} canPublish={can(user, "photo:publish")} />
    </div>
  );
}
