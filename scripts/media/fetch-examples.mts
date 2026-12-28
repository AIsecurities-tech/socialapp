/**
 * Downloads real photography for the landing page example gallery.
 *
 *   npx tsx --env-file-if-exists=.env scripts/media/fetch-examples.mts
 *
 * Why this exists: the gallery previously showed a vector glyph on a flat
 * gradient, which is a poor advert for a product whose whole job is producing
 * good-looking social posts. These are real photos, cropped server-side by
 * Pexels to the 4:5 portrait a feed post uses.
 *
 * Pexels' licence permits commercial use without attribution, but we record and
 * display the photographer anyway. Re-running is safe: existing files are kept
 * unless --force is passed.
 */
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const KEY = process.env.PEXELS_API_KEY;
if (!KEY) throw new Error("PEXELS_API_KEY is not set in .env");

const FORCE = process.argv.includes("--force");
const OUT_DIR = join(process.cwd(), "apps", "web", "public", "media", "examples");
const MANIFEST = join(process.cwd(), "apps", "web", "src", "components", "landing", "example-media.ts");

// 4:5 feed-post crop. Pexels resizes and crops on their CDN, so we store a
// file that is already the right shape and weight.
const W = 720;
const H = 900;

interface Slot {
  slug: string;
  query: string;
  title: string;
  format: string;
  tall?: boolean;
}

const INDUSTRIES: { industry: string; slots: Slot[] }[] = [
  {
    industry: "Restaurant",
    slots: [
      { slug: "wood-fired", query: "wood fired pizza restaurant", title: "Wood-fired Fridays", format: "Feed post", tall: true },
      { slug: "brunch", query: "brunch table friends restaurant", title: "Sunday brunch is back", format: "Story" },
      { slug: "dessert", query: "tiramisu dessert plate", title: "Tiramisu, made today", format: "Carousel" },
      { slug: "family-deal", query: "family eating pizza together", title: "Family deal: 20% off", format: "Offer card" },
    ],
  },
  {
    industry: "Cafe",
    slots: [
      { slug: "latte-art", query: "latte art coffee cup barista", title: "Latte art by Riya", format: "Feed post", tall: true },
      { slug: "pastry", query: "croissant pastry cafe counter", title: "Fresh out of the oven", format: "Story" },
      { slug: "interior", query: "cosy cafe interior plants", title: "Work-from-cafe hours", format: "Google Business" },
      { slug: "cold-brew", query: "iced coffee cold brew glass", title: "Buy 5, get 1 free", format: "Offer card" },
    ],
  },
  {
    industry: "Salon",
    slots: [
      { slug: "styling", query: "hair salon stylist woman haircut", title: "Bridal season slots open", format: "Feed post", tall: true },
      { slug: "colour", query: "hair colouring salon balayage", title: "Before and after", format: "Carousel" },
      { slug: "nails", query: "manicure nail salon hands", title: "Tuesday 15% off", format: "Offer card" },
      { slug: "chair", query: "modern salon interior chair mirror", title: "We are hiring stylists", format: "Hiring post" },
    ],
  },
  {
    industry: "Fitness",
    slots: [
      { slug: "training", query: "woman lifting weights gym", title: "January transformation", format: "Feed post", tall: true },
      { slug: "class", query: "group fitness class gym", title: "6 am bootcamp", format: "Story" },
      { slug: "coach", query: "personal trainer coaching gym", title: "Coach of the month", format: "Reel cover" },
      { slug: "equipment", query: "modern gym interior equipment", title: "First month 999", format: "Offer card" },
    ],
  },
  {
    industry: "Boutique",
    slots: [
      { slug: "festive", query: "indian ethnic wear woman fashion", title: "Festive edit is live", format: "Feed post", tall: true },
      { slug: "styling", query: "clothing rack boutique store", title: "3 ways to style it", format: "Carousel" },
      { slug: "accessory", query: "jewellery accessories flatlay", title: "Flat 30% this weekend", format: "Offer card" },
      { slug: "store", query: "boutique shop front interior", title: "Visit our CG Road store", format: "Google Business" },
    ],
  },
  {
    industry: "Real estate",
    slots: [
      { slug: "living", query: "modern apartment living room interior", title: "2 BHK, ready to move", format: "Feed post", tall: true },
      { slug: "keys", query: "handing over house keys new home", title: "Zero brokerage week", format: "Offer card" },
      { slug: "balcony", query: "apartment balcony city view", title: "Site visit this Sunday", format: "Story" },
      { slug: "exterior", query: "residential building exterior architecture", title: "Floor plan walkthrough", format: "Carousel" },
    ],
  },
];

interface Entry {
  industry: string;
  slug: string;
  src: string;
  title: string;
  format: string;
  tall: boolean;
  alt: string;
  photographer: string;
  photographerUrl: string;
  sourceUrl: string;
}

async function search(query: string) {
  const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=5&orientation=portrait`;
  const res = await fetch(url, { headers: { Authorization: KEY! } });
  if (!res.ok) throw new Error(`Pexels search failed for "${query}": HTTP ${res.status}`);
  const data = (await res.json()) as {
    photos: { id: number; alt: string; photographer: string; photographer_url: string; url: string; src: { original: string } }[];
  };
  if (!data.photos?.length) throw new Error(`Pexels returned nothing for "${query}"`);
  return data.photos[0];
}

async function download(originalUrl: string, dest: string) {
  // Pexels crops and compresses on their CDN, so the stored file is already the
  // right aspect ratio and a sensible weight.
  const sized = `${originalUrl}?auto=compress&cs=tinysrgb&fit=crop&w=${W}&h=${H}`;
  const res = await fetch(sized);
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(dest, buf);
  return buf.length;
}

const entries: Entry[] = [];
let downloaded = 0;
let skipped = 0;
let bytes = 0;

for (const group of INDUSTRIES) {
  const dir = join(OUT_DIR, group.industry.toLowerCase().replace(/\s+/g, "-"));
  mkdirSync(dir, { recursive: true });

  for (const slot of group.slots) {
    const file = `${slot.slug}.jpg`;
    const dest = join(dir, file);
    const publicPath = `/media/examples/${group.industry.toLowerCase().replace(/\s+/g, "-")}/${file}`;

    let photo;
    try {
      photo = await search(slot.query);
    } catch (error) {
      console.log(`  SKIP ${group.industry}/${slot.slug}: ${(error as Error).message}`);
      continue;
    }

    if (existsSync(dest) && !FORCE) {
      skipped += 1;
    } else {
      const size = await download(photo.src.original, dest);
      bytes += size;
      downloaded += 1;
      console.log(`  ${group.industry}/${file}  ${(size / 1024).toFixed(0)} KB  by ${photo.photographer}`);
    }

    entries.push({
      industry: group.industry,
      slug: slot.slug,
      src: publicPath,
      title: slot.title,
      format: slot.format,
      tall: Boolean(slot.tall),
      alt: photo.alt || `${slot.title} — ${group.industry.toLowerCase()} example post`,
      photographer: photo.photographer,
      photographerUrl: photo.photographer_url,
      sourceUrl: photo.url,
    });

    // Stay well inside the Pexels rate limit.
    await new Promise((r) => setTimeout(r, 250));
  }
}

const header = `/**
 * GENERATED by scripts/media/fetch-examples.mts — do not edit by hand.
 *
 * Real photography for the landing page example gallery, sourced from Pexels
 * and cropped to the 4:5 a feed post uses. Re-run the script to refresh.
 *
 * Pexels' licence allows commercial use without attribution; we credit the
 * photographers anyway and link back, which the gallery renders.
 */

export interface ExampleImage {
  industry: string;
  slug: string;
  src: string;
  title: string;
  format: string;
  tall: boolean;
  alt: string;
  photographer: string;
  photographerUrl: string;
  sourceUrl: string;
}

export const EXAMPLE_IMAGES: ExampleImage[] = ${JSON.stringify(entries, null, 2)};

export const EXAMPLE_INDUSTRIES: string[] = ${JSON.stringify([...new Set(entries.map((e) => e.industry))], null, 2)};
`;

writeFileSync(MANIFEST, header, "utf8");

console.log(`\ndownloaded=${downloaded} skipped=${skipped} totalNew=${(bytes / 1024 / 1024).toFixed(2)} MB`);
console.log(`manifest: ${MANIFEST} (${entries.length} entries)`);