// Umumiy yordamchi funksiyalar: saqlash, sessiya, parol xeshlash.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { buildDefaults } from "./defaults.js";

const DATA_KEY = "site/data.json";
const USERS_KEY = "site/users.json";
const SESSION_HOURS = 12;
const MAX_BODY = 2 * 1024 * 1024; // 2 MB

/* ---------------- Saqlash (Vercel Blob yoki lokal fayl) ---------------- */
const LOCAL_DIR = process.env.LOCAL_DATA_DIR; // faqat lokal test uchun

async function readJSON(key) {
  if (LOCAL_DIR) {
    const f = path.join(LOCAL_DIR, key.replace("/", "_"));
    return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
  }
  const { get } = await import("@vercel/blob");
  const r = await get(key, { access: "private", useCache: false }).catch((e) => {
    if (e && e.name === "BlobNotFoundError") return null;
    throw e;
  });
  if (!r || r.statusCode !== 200) return null;
  return JSON.parse(await new Response(r.stream).text());
}

async function writeJSON(key, value) {
  const body = JSON.stringify(value);
  if (LOCAL_DIR) {
    fs.mkdirSync(LOCAL_DIR, { recursive: true });
    fs.writeFileSync(path.join(LOCAL_DIR, key.replace("/", "_")), body);
    return;
  }
  const { put } = await import("@vercel/blob");
  await put(key, body, {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60
  });
}

export const defaultData = buildDefaults;

// Saqlangan ma'lumotga yangi qo'shilgan bandlarni (bo'sh holda) qo'shib beradi
export async function loadData() {
  const def = defaultData();
  const stored = await readJSON(DATA_KEY);
  if (!stored) return def;
  for (const k of Object.keys(def)) if (!(k in stored)) stored[k] = def[k];
  return stored;
}
export { readJSON, writeJSON };

/* ---------------- Fayllar (rasmlar) ---------------- */
export async function putFile(key, buffer, contentType) {
  if (LOCAL_DIR) {
    fs.mkdirSync(LOCAL_DIR, { recursive: true });
    fs.writeFileSync(path.join(LOCAL_DIR, key.replace("/", "_")), buffer);
    return;
  }
  const { put } = await import("@vercel/blob");
  await put(key, buffer, { access: "private", addRandomSuffix: false, allowOverwrite: false, contentType, cacheControlMaxAge: 31536000 });
}
export async function getFile(key) {
  if (LOCAL_DIR) {
    const f = path.join(LOCAL_DIR, key.replace("/", "_"));
    return fs.existsSync(f) ? { body: fs.readFileSync(f) } : null;
  }
  const { get } = await import("@vercel/blob");
  const r = await get(key, { access: "private" }).catch((e) => {
    if (e && e.name === "BlobNotFoundError") return null;
    throw e;
  });
  if (!r || r.statusCode !== 200) return null;
  return { body: Buffer.from(await new Response(r.stream).arrayBuffer()), contentType: r.blob.contentType };
}
export const saveData = (d) => writeJSON(DATA_KEY, d);
export async function loadUsers() {
  return (await readJSON(USERS_KEY)) || [];
}
export const saveUsers = (u) => writeJSON(USERS_KEY, u);

/* ---------------- HTTP yordamchilari ---------------- */
export function send(res, status, obj, headers = {}) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(obj));
}

export async function readBody(req, limit = MAX_BODY) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body || "{}");
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw Object.assign(new Error("Ma'lumot hajmi juda katta"), { status: 413 });
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

// CSRF himoyasi: o'zgartiruvchi so'rovlar faqat JSON va shu saytdan bo'lishi kerak
export function sameOriginJson(req) {
  const ct = String(req.headers["content-type"] || "");
  if (!ct.includes("application/json")) return false;
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

/* ---------------- Parollar ---------------- */
export function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pw, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
export function verifyPassword(pw, stored) {
  const [salt, hash] = String(stored).split(":");
  if (!salt || !hash) return false;
  const h = crypto.scryptSync(pw, salt, 64);
  const s = Buffer.from(hash, "hex");
  return s.length === h.length && crypto.timingSafeEqual(h, s);
}
function safeEqual(a, b) {
  const x = crypto.createHash("sha256").update(String(a)).digest();
  const y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

/* ---------------- Sessiya (imzolangan cookie) ---------------- */
function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET o'rnatilmagan");
  return s;
}
const sign = (p) => crypto.createHmac("sha256", secret()).update(p).digest("base64url");

export function makeSessionCookie(user) {
  const payload = Buffer.from(JSON.stringify({ u: user.username, r: user.role, v: user.v || 0, exp: Date.now() + SESSION_HOURS * 3600e3 })).toString("base64url");
  const token = `${payload}.${sign(payload)}`;
  return `fj_session=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}`;
}
export const clearSessionCookie = "fj_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";

function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export async function currentUser(req) {
  const token = parseCookies(req).fj_session;
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig || !safeEqual(sign(payload), sig)) return null;
  let s;
  try {
    s = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!s.exp || s.exp < Date.now()) return null;
  if (s.u === superUser()) return { username: s.u, role: "admin", super: true };
  // Qo'shimcha foydalanuvchi hali mavjudmi va paroli o'zgarmaganmi?
  const u = (await loadUsers()).find((x) => x.username === s.u);
  if (!u || (u.v || 0) !== s.v) return null;
  return { username: u.username, role: u.role, name: u.name || "" };
}

export const superUser = () => process.env.ADMIN_USER || "admin";

export async function authenticate(username, password) {
  username = String(username || "").trim();
  password = String(password || "");
  if (!username || !password) return null;
  if (username === superUser()) {
    const p = process.env.ADMIN_PASSWORD;
    return p && safeEqual(p, password) ? { username, role: "admin", super: true } : null;
  }
  const u = (await loadUsers()).find((x) => x.username === username);
  return u && verifyPassword(password, u.hash) ? u : null;
}
