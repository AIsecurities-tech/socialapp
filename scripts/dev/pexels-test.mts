const key = process.env.PEXELS_API_KEY;
if (!key) { console.log("NO KEY"); process.exit(1); }
const r = await fetch("https://api.pexels.com/v1/search?query=wood%20fired%20pizza&per_page=2&orientation=portrait", { headers: { Authorization: key } });
console.log("status", r.status);
const d = await r.json();
console.log("total", d.total_results);
for (const p of d.photos ?? []) {
  console.log(` id=${p.id} ${p.width}x${p.height} by=${p.photographer} url=${p.src.large}`);
}