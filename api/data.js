import { loadData, saveData, send, readBody, currentUser, sameOriginJson, defaultData } from "./_lib/core.js";

const KEYS = Object.keys(defaultData());

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      return send(res, 200, await loadData());
    }
    if (req.method === "PUT") {
      const user = await currentUser(req);
      if (!user) return send(res, 401, { error: "Avval tizimga kiring" });
      if (!sameOriginJson(req)) return send(res, 403, { error: "Ruxsat etilmagan so'rov" });
      const body = await readBody(req, 4 * 1024 * 1024);
      if (!body || typeof body !== "object" || Array.isArray(body)) return send(res, 400, { error: "Noto'g'ri ma'lumot" });
      if (!body.site || typeof body.site !== "object") return send(res, 400, { error: "Noto'g'ri ma'lumot" });
      const def = defaultData();
      const clean = {};
      for (const k of KEYS) clean[k] = k in body ? body[k] : def[k];
      clean.updatedAt = new Date().toISOString();
      clean.updatedBy = user.username;
      await saveData(clean);
      return send(res, 200, { ok: true, updatedAt: clean.updatedAt });
    }
    res.setHeader("Allow", "GET, PUT");
    return send(res, 405, { error: "Method not allowed" });
  } catch (e) {
    console.error(e);
    return send(res, e.status || 500, { error: e.status ? e.message : "Server xatosi" });
  }
}
