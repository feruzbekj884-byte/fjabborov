import { loadData, send } from "./_lib/core.js";

// Ochiq Telegram kanalining so'nggi postlari (t.me/s/<kanal> sahifasidan).
// Kanal admin paneldagi "Telegram kanal" maydonidan olinadi.
// Javob CDN'da 10 daqiqa saqlanadi, shuning uchun Telegram'ga kam murojaat qilinadi.

const channelName = (v) => {
  const s = String(v || "").trim().replace(/^https?:\/\/(www\.)?(t|telegram)\.me\/(s\/)?/i, "").replace(/^@/, "").split(/[/?#]/)[0];
  return /^[A-Za-z0-9_]{4,64}$/.test(s) ? s : "";
};

// Admin panelda kanal kiritilmagan bo'lsa shu kanal ishlatiladi
const DEFAULT_CHANNEL = "tuprokkalaTTB";

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === "#") {
    const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return Number.isFinite(n) ? String.fromCodePoint(n) : m;
  }
  return ENT[e.toLowerCase()] ?? m;
});
const toText = (html) => decode(html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, ""))
  .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

export function parsePosts(html, channel) {
  const marks = [...html.matchAll(/data-post="([^"/]+)\/(\d+)"/g)];
  const posts = [];
  marks.forEach((m, i) => {
    const chunk = html.slice(m.index, i + 1 < marks.length ? marks[i + 1].index : html.length);
    const t = chunk.match(/class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/);
    const text = t ? toText(t[1]) : "";
    const img = (chunk.match(/class="(?:tgme_widget_message_photo_wrap|tgme_widget_message_video_thumb|link_preview_image)[^"]*"[^>]*style="[^"]*background-image:url\('(https:\/\/[^']+)'\)/) || [])[1] || "";
    const date = (chunk.match(/<time[^>]*datetime="([^"]+)"/) || [])[1] || "";
    if (!text && !img) return;
    posts.push({ id: Number(m[2]), text, image: img, date, link: `https://t.me/${channel}/${m[2]}` });
  });
  // Bir post bir necha marta uchrashi mumkin (albom) — birinchisini qoldiramiz
  const seen = new Set();
  return posts.filter((p) => !seen.has(p.id) && seen.add(p.id)).sort((a, b) => b.id - a.id);
}

export default async function handler(req, res) {
  try {
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      return send(res, 405, { error: "Method not allowed" });
    }
    const D = await loadData();
    const channel = channelName(D?.site?.contacts?.telegramChannel) || DEFAULT_CHANNEL;
    if (!channel || D?.site?.newsFromTelegram === false) {
      return send(res, 200, { channel: "", posts: [] }, { "Cache-Control": "public, s-maxage=60" });
    }
    const r = await fetch(`https://t.me/s/${channel}`, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; site-news/1.0)", "Accept-Language": "uz,ru;q=0.8,en;q=0.5" },
      signal: AbortSignal.timeout(8000)
    });
    if (!r.ok) return send(res, 200, { channel, posts: [], error: "Kanal ochilmadi" }, { "Cache-Control": "public, s-maxage=120" });
    const posts = parsePosts(await r.text(), channel).slice(0, 20);
    return send(res, 200, { channel, posts }, { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" });
  } catch (e) {
    console.error(e);
    return send(res, 200, { channel: "", posts: [], error: "Xatolik" }, { "Cache-Control": "public, s-maxage=60" });
  }
}
