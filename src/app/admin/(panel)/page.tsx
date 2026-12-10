import Image from "next/image";
import Link from "next/link";
import { Icon, type IconName } from "@/components/admin/icons";
import { Badge, button, Card, PageHeader } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guard";
import { can } from "@/lib/permissions";

export const metadata = { title: "Dashboard" };

function Stat({ label, value, href, icon, tone }: { label: string; value: number; href: string; icon: IconName; tone: string }) {
  return (
    <Link href={href} className="group rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm transition hover:border-pink-300 hover:shadow">
      <span className={`mb-3 grid h-10 w-10 place-items-center rounded-xl ${tone}`}><Icon name={icon} /></span>
      <p className="text-3xl font-extrabold tracking-tight">{value}</p>
      <p className="text-sm text-neutral-600">{label}</p>
    </Link>
  );
}

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const { denied } = await searchParams;
  const own = user.role === "EDITOR" ? { uploadedById: user.id } : {};

  const [live, drafts, categoryCount, recent, byCategory] = await Promise.all([
    db.photo.count({ where: { ...own, status: "PUBLISHED" } }),
    db.photo.count({ where: { ...own, status: "DRAFT" } }),
    db.category.count(),
    db.photo.findMany({ where: own, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 8, select: { id: true, url: true, title: true, status: true, blurDataUrl: true, dominantColor: true } }),
    db.category.findMany({
      orderBy: [{ order: "asc" }, { name: "asc" }],
      select: { id: true, name: true, accentFrom: true, accentTo: true, _count: { select: { photos: { where: { ...own, status: "PUBLISHED" } } } } },
    }),
  ]);

  const total = live + drafts;
  const canPublish = can(user, "photo:publish");
  const maxInCat = Math.max(1, ...byCategory.map((c) => c._count.photos));

  return (
    <div className="space-y-6">
      {denied && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          You don&apos;t have permission to open that page.
        </p>
      )}
      <PageHeader
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        description="Here's what's happening with your gallery."
        actions={can(user, "photo:upload") && <Link href="/admin/upload" className={button("primary")}><Icon name="upload" className="h-4 w-4" /> Upload photos</Link>}
      />

      {canPublish && drafts > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-amber-100 to-pink-100 p-5">
          <div>
            <p className="font-bold text-neutral-900">{drafts} photo{drafts === 1 ? " is" : "s are"} waiting for review</p>
            <p className="text-sm text-neutral-700">Drafts are only visible to admins until you publish them.</p>
          </div>
          <Link href="/admin/photos?status=DRAFT" className={button("primary")}>Review &amp; publish</Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Live on site" value={live} href="/admin/photos?status=PUBLISHED" icon="eye" tone="bg-green-100 text-green-800" />
        <Stat label="Drafts" value={drafts} href="/admin/photos?status=DRAFT" icon="photos" tone="bg-amber-100 text-amber-900" />
        <Stat label="All photos" value={total} href="/admin/photos" icon="star" tone="bg-pink-100 text-pink-800" />
        <Stat label="Categories" value={categoryCount} href={can(user, "category:manage") ? "/admin/categories" : "/admin/photos"} icon="tag" tone="bg-purple-100 text-purple-800" />
      </div>

      {total === 0 ? (
        <Card>
          <h2 className="mb-3 text-lg font-bold">Getting started</h2>
          <ol className="space-y-3 text-sm">
            {[
              ["Create a few categories", "like Sunset or Aesthetic, with their own colours.", can(user, "category:manage") ? "/admin/categories" : null],
              ["Upload your photos", "pick many at once from your phone or computer.", "/admin/upload"],
              ["Review and publish", "choose which ones go live on the website.", "/admin/photos"],
            ].map(([t, d, href], i) => (
              <li key={t as string} className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-pink-100 text-sm font-bold text-pink-800">{i + 1}</span>
                <span>
                  {href ? <Link href={href as string} className="font-semibold text-pink-700 hover:underline">{t}</Link> : <strong>{t}</strong>}
                  <span className="text-neutral-600"> — {d}</span>
                </span>
              </li>
            ))}
          </ol>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">Recent uploads</h2>
              <Link href="/admin/photos" className="text-sm font-semibold text-pink-700 hover:underline">See all</Link>
            </div>
            <ul className="grid grid-cols-4 gap-2">
              {recent.map((p) => (
                <li key={p.id} className="relative aspect-square overflow-hidden rounded-xl bg-neutral-200" style={{ backgroundColor: p.dominantColor ?? undefined }}>
                  <Link href={`/admin/photos/${p.id}`} aria-label={`Edit ${p.title ?? "untitled photo"}`}>
                    <Image src={p.url} alt={p.title ?? "Photo"} fill sizes="12vw" placeholder={p.blurDataUrl ? "blur" : "empty"} blurDataURL={p.blurDataUrl ?? undefined} className="object-cover" />
                  </Link>
                  {p.status === "DRAFT" && <span className="absolute left-1 top-1"><Badge tone="amber">Draft</Badge></span>}
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <h2 className="mb-3 text-lg font-bold">Live photos by category</h2>
            {byCategory.length === 0 ? (
              <p className="text-sm text-neutral-600">No categories yet.</p>
            ) : (
              <ul className="space-y-3">
                {byCategory.map((c) => (
                  <li key={c.id}>
                    <div className="mb-1 flex justify-between text-sm"><span className="font-medium">{c.name}</span><span className="text-neutral-600">{c._count.photos}</span></div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-neutral-100">
                      <div className="h-full rounded-full" style={{ width: `${(c._count.photos / maxInCat) * 100}%`, background: `linear-gradient(90deg, ${c.accentFrom}, ${c.accentTo})` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
