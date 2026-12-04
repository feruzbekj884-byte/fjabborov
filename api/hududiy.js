import { send } from "./_lib/core.js";

// Xorazm viloyati fan olimpiadasi hududiy bosqichi natijalari (barcha tumanlar).
// Manba ochiq JSON; javob CDN'da 30 daqiqa saqlanadi. Manba ochilmasa,
// sayt /data/hududiy-natijalar.json dagi saqlangan nusxani ko'rsatadi.
const SOURCE = "https://umamatov.uz/hududiy-natijalar.json";

const okRow = (r) => Array.isArray(r) && r.length >= 7 && typeof r[1] === "string" && typeof r[2] === "string";
const okBlock = (b) => b && typeof b.fan === "string" && Number.isFinite(Number(b.sinf)) && Array.isArray(b.rows);

export default async function handler(req, res) {
  try {
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      return send(res, 405, { error: "Method not allowed" });
    }
    const r = await fetch(SOURCE, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error("source " + r.status);
    const d = await r.json();
    if (!d || !Array.isArray(d.results)) throw new Error("bad shape");
    const results = d.results.filter(okBlock).map((b) => ({
      fan: b.fan, sinf: Number(b.sinf), sana: String(b.sana || ""), cols: Array.isArray(b.cols) ? b.cols.map(String) : undefined,
      max: Number(b.max) || undefined, note: b.note ? String(b.note) : undefined, holat: b.holat ? String(b.holat) : undefined,
      ustoz: b.ustoz && typeof b.ustoz === "object" ? b.ustoz : undefined,
      rows: b.rows.filter(okRow)
    }));
    return send(res, 200, { updated: String(d.updated || ""), results }, { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400" });
  } catch (e) {
    console.error(e);
    return send(res, 502, { error: "Manba ochilmadi" }, { "Cache-Control": "public, s-maxage=60" });
  }
}
