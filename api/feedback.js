import { readJSON, writeJSON, currentUser, send, readBody, sameOriginJson } from "./_lib/core.js";

const KEY = "site/feedback.json";

// POST {vote:"yes"|"no"} -> ovoz; GET (admin) -> natijalar
export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      if (!(await currentUser(req))) return send(res, 401, { error: "Avval tizimga kiring" });
      return send(res, 200, (await readJSON(KEY)) || { yes: 0, no: 0 });
    }
    if (req.method === "POST") {
      if (!sameOriginJson(req)) return send(res, 403, { error: "Ruxsat etilmagan so'rov" });
      if (/(^|;\s*)fb_voted=1/.test(String(req.headers.cookie || ""))) return send(res, 200, { ok: true, again: true });
      const body = await readBody(req, 1024);
      const vote = body.vote === "yes" ? "yes" : body.vote === "no" ? "no" : null;
      if (!vote) return send(res, 400, { error: "Noto'g'ri ovoz" });
      const cur = (await readJSON(KEY)) || { yes: 0, no: 0 };
      cur[vote] = (Number(cur[vote]) || 0) + 1;
      await writeJSON(KEY, cur);
      return send(res, 200, { ok: true }, { "Set-Cookie": "fb_voted=1; Path=/; Max-Age=2592000; SameSite=Lax; Secure" });
    }
    res.setHeader("Allow", "GET, POST");
    return send(res, 405, { error: "Method not allowed" });
  } catch (e) {
    console.error(e);
    return send(res, e.status || 500, { error: e.status ? e.message : "Server xatosi" });
  }
}
