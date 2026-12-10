/**
 * Fills the site with generated demo "photos" so you can see the gallery.
 *   npm run db:demo                 -> add demo data (refuses if photos already exist)
 *   npm run db:demo -- --clear --yes -> delete ALL photos + categories (and their files)
 */
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import { processImage } from "../src/lib/process-image";
import { storage } from "../src/lib/storage";

const db = new PrismaClient();

// Deterministic PRNG so the demo looks the same every run.
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length)];
const grain = (w: number, h: number) =>
  `<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/><feColorMatrix type="saturate" values="0"/></filter><rect width="${w}" height="${h}" filter="url(#n)" opacity="0.07"/>`;

function ridge(r: () => number, w: number, h: number, base: number, amp: number, color: string, op = 1) {
  const pts: string[] = [`M0 ${h}`];
  const steps = 8;
  let y = base + (r() - 0.5) * amp;
  for (let i = 0; i <= steps; i++) {
    const x = (w / steps) * i;
    const ny = base + (r() - 0.5) * amp;
    pts.push(`Q${x - w / steps / 2} ${y} ${x} ${(y + ny) / 2}`);
    y = ny;
  }
  pts.push(`L${w} ${h} Z`);
  return `<path d="${pts.join(" ")}" fill="${color}" opacity="${op}"/>`;
}

const scenes: Record<string, (r: () => number, w: number, h: number) => string> = {
  sunset(r, w, h) {
    const [a, b, c] = pick(r, [["#ffb347", "#ff5e7e", "#5b2a86"], ["#ffd194", "#ff6a88", "#3a1c71"], ["#f6d365", "#fd6585", "#7f53ac"]]);
    const sy = h * (0.5 + r() * 0.15), sx = w * (0.3 + r() * 0.4), sr = Math.min(w, h) * (0.08 + r() * 0.06);
    return `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient>
      <radialGradient id="g"><stop offset="0" stop-color="#fff6d5"/><stop offset=".35" stop-color="#ffe08a"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient></defs>
      <rect width="${w}" height="${h}" fill="url(#s)"/><circle cx="${sx}" cy="${sy}" r="${sr * 4}" fill="url(#g)" opacity=".8"/><circle cx="${sx}" cy="${sy}" r="${sr}" fill="#fff4cc"/>
      ${ridge(r, w, h, h * 0.72, h * 0.06, "#6b2d6b", 0.7)}${ridge(r, w, h, h * 0.82, h * 0.06, "#3d1a4f", 0.9)}${ridge(r, w, h, h * 0.92, h * 0.04, "#1f0d2e")}${grain(w, h)}`;
  },
  aesthetic(r, w, h) {
    const [a, b, c] = pick(r, [["#fde2e4", "#e2ece9", "#bee1e6"], ["#ffd6e0", "#e0c3fc", "#c7ceea"], ["#fff1e6", "#fad2e1", "#cddafd"]]);
    const aw = w * 0.42, ax = w * (0.25 + r() * 0.3), ay = h * 0.22;
    return `<defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>
      <rect width="${w}" height="${h}" fill="url(#s)"/>
      <path d="M${ax} ${h * 0.85} V${ay + aw / 2} A${aw / 2} ${aw / 2} 0 0 1 ${ax + aw} ${ay + aw / 2} V${h * 0.85} Z" fill="#fff" opacity=".55"/>
      <circle cx="${w * (0.2 + r() * 0.6)}" cy="${h * 0.2}" r="${w * 0.09}" fill="#f4a261" opacity=".75"/>
      <circle cx="${w * 0.75}" cy="${h * 0.62}" r="${w * 0.14}" fill="#e9c1d4" opacity=".7"/><circle cx="${w * 0.22}" cy="${h * 0.7}" r="${w * 0.07}" fill="#a2d2ff" opacity=".8"/>
      <rect x="0" y="${h * 0.85}" width="${w}" height="${h * 0.15}" fill="#fff" opacity=".4"/>${grain(w, h)}`;
  },
  nature(r, w, h) {
    const pines = Array.from({ length: 9 }, () => {
      const x = r() * w, ph = h * (0.12 + r() * 0.14), pw = ph * 0.45, y = h * (0.86 + r() * 0.1);
      return `<path d="M${x} ${y - ph} L${x + pw} ${y} L${x - pw} ${y} Z" fill="#0f3d2e"/>`;
    }).join("");
    return `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5aa9e6"/><stop offset="1" stop-color="#fdf3c7"/></linearGradient></defs>
      <rect width="${w}" height="${h}" fill="url(#s)"/><circle cx="${w * (0.2 + r() * 0.6)}" cy="${h * 0.2}" r="${w * 0.06}" fill="#fffbe6"/>
      ${ridge(r, w, h, h * 0.5, h * 0.18, "#7aa6c2", 0.8)}${ridge(r, w, h, h * 0.64, h * 0.12, "#3f7d6b", 0.95)}${ridge(r, w, h, h * 0.8, h * 0.07, "#1f5c46")}${pines}${grain(w, h)}`;
  },
  street(r, w, h) {
    let b = ""; let x = -10;
    while (x < w) {
      const bw = w * (0.08 + r() * 0.1), bh = h * (0.25 + r() * 0.5), y = h * 0.9 - bh;
      b += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="${pick(r, ["#111827", "#1f2937", "#172033"])}"/>`;
      for (let wy = y + 20; wy < h * 0.88; wy += 34) for (let wx = x + 12; wx < x + bw - 14; wx += 26)
        if (r() > 0.55) b += `<rect x="${wx}" y="${wy}" width="12" height="18" fill="${pick(r, ["#fde68a", "#fbbf24", "#fca5a5", "#93c5fd"])}" opacity=".85"/>`;
      x += bw + 4;
    }
    const neon = pick(r, ["#ff2e93", "#22d3ee", "#a3e635"]);
    return `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1026"/><stop offset="1" stop-color="#5b2a6e"/></linearGradient>
      <linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${neon}" stop-opacity=".5"/><stop offset="1" stop-color="#05060f"/></linearGradient></defs>
      <rect width="${w}" height="${h}" fill="url(#s)"/>${b}<rect y="${h * 0.9}" width="${w}" height="${h * 0.1}" fill="url(#r)"/>
      <rect x="${w * 0.15}" y="${h * 0.3}" width="${w * 0.3}" height="10" rx="5" fill="${neon}"/>${grain(w, h)}`;
  },
  night(r, w, h) {
    const stars = Array.from({ length: 140 }, () => `<circle cx="${r() * w}" cy="${r() * h * 0.7}" r="${0.6 + r() * 2}" fill="#fff" opacity="${0.4 + r() * 0.6}"/>`).join("");
    const mx = w * (0.2 + r() * 0.6), my = h * 0.2, mr = w * 0.07;
    return `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#020617"/><stop offset=".7" stop-color="#312e81"/><stop offset="1" stop-color="#6d28d9"/></linearGradient></defs>
      <rect width="${w}" height="${h}" fill="url(#s)"/>${stars}<circle cx="${mx}" cy="${my}" r="${mr}" fill="#fef9c3"/><circle cx="${mx + mr * 0.35}" cy="${my - mr * 0.1}" r="${mr * 0.9}" fill="#1e1b4b" opacity=".55"/>
      ${ridge(r, w, h, h * 0.75, h * 0.1, "#1e1b4b", 0.9)}${ridge(r, w, h, h * 0.88, h * 0.06, "#0b0a24")}${grain(w, h)}`;
  },
};

const CATEGORIES = [
  { slug: "sunset", name: "Sunset", from: "#f97316", to: "#ec4899", titles: ["Golden Hour", "Last Light", "Dusk Over the Hills", "Burning Sky", "Evening Glow", "Horizon Fire", "Soft Amber", "Day's End"] },
  { slug: "aesthetic", name: "Aesthetic", from: "#a78bfa", to: "#f0abfc", titles: ["Pastel Arch", "Quiet Corner", "Soft Shapes", "Peach Morning", "Dreamy Blocks", "Calm Colours", "Blush Wall", "Minimal Mood"] },
  { slug: "nature", name: "Nature", from: "#22c55e", to: "#06b6d4", titles: ["Pine Valley", "Mountain Haze", "Green Ridge", "Morning Peaks", "Forest Edge", "Blue Range", "Still Hills", "Alpine Light"] },
  { slug: "street", name: "Street", from: "#ec4899", to: "#22d3ee", titles: ["Neon Alley", "City After Dark", "Lit Windows", "Downtown Hum", "Night Shift", "Rooftop Glow", "Late Bus", "Urban Pulse"] },
  { slug: "night", name: "Night Sky", from: "#6366f1", to: "#a855f7", titles: ["Moonrise", "Starfield", "Midnight Ridge", "Quiet Night", "Crescent Hour", "Under the Stars", "Deep Blue", "Silent Sky"] },
];
const SIZES: [number, number][] = [[1200, 1600], [1600, 1000], [1400, 1400], [1600, 1200], [1100, 1650], [1800, 1100]];
const CAPTIONS = ["Shot on my phone, no edits.", "One of those moments you just have to stop for.", "Caught this on the way home.", "The light lasted about two minutes.", "Demo photo — generated for preview."];

async function clearAll() {
  const photos = await db.photo.findMany({ select: { publicId: true } });
  await db.photo.deleteMany();
  await db.category.deleteMany();
  await Promise.all(photos.map((p) => storage.remove(p.publicId)));
  console.log(`Cleared ${photos.length} photos and all categories.`);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--clear")) {
    if (!args.includes("--yes")) throw new Error("This deletes ALL photos and categories. Re-run with --clear --yes to confirm.");
    return clearAll();
  }
  if ((await db.photo.count()) > 0) throw new Error("Photos already exist — refusing to add demo data. (Use --clear --yes first if you really want to start over.)");

  const admin = await db.user.findFirst({ where: { role: "SUPER_ADMIN", active: true } });
  if (!admin) throw new Error("No super admin found. Run `npm run db:seed` first.");

  const cats = [];
  for (const [i, c] of CATEGORIES.entries()) {
    cats.push(await db.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: { slug: c.slug, name: c.name, accentFrom: c.from, accentTo: c.to, order: i },
    }));
  }

  const total = CATEGORIES.length * 8;
  let k = 0;
  for (let i = 0; i < 8; i++) {
    for (const [ci, c] of CATEGORIES.entries()) {
      const r = rng(ci * 1000 + i * 17 + 5);
      const [w, h] = SIZES[(i + ci) % SIZES.length];
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${scenes[c.slug === "night" ? "night" : c.slug](r, w, h)}</svg>`;
      const jpeg = await sharp(Buffer.from(svg)).jpeg({ quality: 90 }).toBuffer();
      const img = await processImage(jpeg);
      const saved = await storage.save(img.data);
      await db.photo.create({
        data: {
          publicId: saved.publicId, url: saved.url, width: img.width, height: img.height,
          blurDataUrl: img.blurDataUrl, dominantColor: img.dominantColor,
          title: c.titles[i], caption: CAPTIONS[(i + ci) % CAPTIONS.length],
          categoryId: cats[ci].id, uploadedById: admin.id, status: "PUBLISHED",
          featured: i === 0 || (i === 3 && ci % 2 === 0),
          // Spread over time, interleaving categories, newest last.
          createdAt: new Date(Date.now() - (total - k) * 3_600_000),
        },
      });
      k++;
    }
    process.stdout.write(`\r${k}/${total} photos`);
  }
  console.log("\nDemo data ready.");
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
