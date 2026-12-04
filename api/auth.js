import { authenticate, currentUser, makeSessionCookie, clearSessionCookie, send, readBody, sameOriginJson } from "./_lib/core.js";

// GET  /api/auth  -> joriy foydalanuvchi
// POST /api/auth  {action:"login", username, password} | {action:"logout"}
export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const u = await currentUser(req);
      return u ? send(res, 200, { user: u }) : send(res, 401, { error: "Tizimga kirilmagan" });
    }
    if (req.method === "POST") {
      if (!sameOriginJson(req)) return send(res, 403, { error: "Ruxsat etilmagan so'rov" });
      const body = await readBody(req);
      if (body.action === "logout") return send(res, 200, { ok: true }, { "Set-Cookie": clearSessionCookie });
      const u = await authenticate(body.username, body.password);
      if (!u) {
        await new Promise((r) => setTimeout(r, 800)); // parol tanlashni sekinlashtirish
        return send(res, 401, { error: "Login yoki parol noto'g'ri" });
      }
      return send(res, 200, { user: { username: u.username, role: u.role, super: !!u.super } }, { "Set-Cookie": makeSessionCookie(u) });
    }
    res.setHeader("Allow", "GET, POST");
    return send(res, 405, { error: "Method not allowed" });
  } catch (e) {
    console.error(e);
    return send(res, e.status || 500, { error: e.status ? e.message : "Server xatosi" });
  }
}
