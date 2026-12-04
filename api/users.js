import { loadUsers, saveUsers, hashPassword, currentUser, superUser, send, readBody, sameOriginJson } from "./_lib/core.js";

const NAME_RE = /^[a-zA-Z0-9_.-]{3,32}$/;
const ROLES = ["admin", "editor"];

// Faqat "admin" roli foydalanuvchilarni boshqaradi.
// GET -> ro'yxat; POST {username,password,role,name} -> qo'shish/yangilash; DELETE {username} -> o'chirish
export default async function handler(req, res) {
  try {
    const me = await currentUser(req);
    if (!me) return send(res, 401, { error: "Avval tizimga kiring" });
    if (me.role !== "admin") return send(res, 403, { error: "Faqat admin foydalanuvchilarni boshqara oladi" });
    const users = await loadUsers();

    if (req.method === "GET") {
      return send(res, 200, {
        users: [{ username: superUser(), role: "admin", name: "Bosh admin", super: true },
          ...users.map(({ username, role, name, createdAt }) => ({ username, role, name, createdAt }))]
      });
    }
    if (!sameOriginJson(req)) return send(res, 403, { error: "Ruxsat etilmagan so'rov" });
    const body = await readBody(req);
    const username = String(body.username || "").trim();
    if (username === superUser()) return send(res, 400, { error: "Bosh admin parolini faqat Vercel sozlamalarida o'zgartirish mumkin" });

    if (req.method === "POST") {
      if (!NAME_RE.test(username)) return send(res, 400, { error: "Login 3–32 belgi: lotin harflari, raqam, _ . -" });
      const role = ROLES.includes(body.role) ? body.role : "editor";
      const existing = users.find((u) => u.username === username);
      const password = String(body.password || "");
      if (!existing && password.length < 8) return send(res, 400, { error: "Parol kamida 8 belgi bo'lsin" });
      if (existing && password && password.length < 8) return send(res, 400, { error: "Parol kamida 8 belgi bo'lsin" });
      if (existing) {
        existing.role = role;
        existing.name = String(body.name || existing.name || "").slice(0, 80);
        if (password) { existing.hash = hashPassword(password); existing.v = (existing.v || 0) + 1; }
      } else {
        users.push({ username, role, name: String(body.name || "").slice(0, 80), hash: hashPassword(password), v: 0, createdAt: new Date().toISOString() });
      }
      await saveUsers(users);
      return send(res, 200, { ok: true });
    }
    if (req.method === "DELETE") {
      const next = users.filter((u) => u.username !== username);
      if (next.length === users.length) return send(res, 404, { error: "Foydalanuvchi topilmadi" });
      await saveUsers(next);
      return send(res, 200, { ok: true });
    }
    res.setHeader("Allow", "GET, POST, DELETE");
    return send(res, 405, { error: "Method not allowed" });
  } catch (e) {
    console.error(e);
    return send(res, e.status || 500, { error: e.status ? e.message : "Server xatosi" });
  }
}
