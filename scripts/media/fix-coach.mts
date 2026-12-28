import { writeFileSync } from "node:fs";
const KEY = process.env.PEXELS_API_KEY!;
const res = await fetch("https://api.pexels.com/v1/search?query=personal%20trainer%20gym%20coaching&per_page=12&orientation=portrait", { headers: { Authorization: KEY } });
const data = await res.json() as any;
// Pick the first candidate whose cropped file actually comes back small.
for (const p of data.photos) {
  const r = await fetch(`${p.src.original}?auto=compress&cs=tinysrgb&fit=crop&w=720&h=900`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 160 * 1024) {
    writeFileSync("apps/web/public/media/examples/fitness/coach.jpg", buf);
    console.log(`replaced with id=${p.id} by=${p.photographer} ${(buf.length/1024).toFixed(0)} KB`);
    console.log(JSON.stringify({ photographer: p.photographer, photographerUrl: p.photographer_url, sourceUrl: p.url, alt: p.alt }));
    break;
  }
}