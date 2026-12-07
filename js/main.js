/* Sayt ma'lumotlari /api/data dan olinadi (admin panelda tahrirlanadi). */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (v) => Number(v) || 0;
const fmt = (n) => num(n).toLocaleString("ru-RU").replace(/[ ,]/g, " ");
const icon = (v) => esc(String(v || "fa-circle").replace(/[^a-z0-9- ]/gi, ""));
const safeUrl = (u) => (/^(https?:|mailto:|tel:)/i.test(String(u || "").trim()) ? String(u).trim() : "#");
const stat = (v, l) => `<div class="stat reveal"><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
const arr = (v) => (Array.isArray(v) ? v : []);
const EMPTY = "Hozircha ma'lumot kiritilmagan.";
const emptyNote = `<p class="note">${EMPTY}</p>`;

const DAYS = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];
const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

/* ---------- Tabs / chips ---------- */
function bindTabs(name, onChange) {
  const box = $(`[data-tabs="${name}"]`);
  box.addEventListener("click", (e) => {
    const b = e.target.closest(".tab");
    if (!b) return;
    $$(".tab", box).forEach((t) => t.classList.toggle("active", t === b));
    onChange(b.dataset.tab);
  });
}
function bindChips(container, attr, onChange) {
  container.addEventListener("click", (e) => {
    const c = e.target.closest(".chip");
    if (!c) return;
    $$(".chip", container).forEach((x) => x.classList.toggle("active", x === c));
    onChange(c.dataset[attr]);
  });
}

/* ---------- Sahifalar (router) ---------- */
const PAGES = [
  { id: "yangiliklar", title: "Yangiliklar", icon: "fa-newspaper" },
  { id: "yangi-baholash", title: "Yangi baholash tizimi", icon: "fa-star" },
  { id: "directions", title: "Asosiy yo'nalishlar", icon: "fa-compass" },
  { id: "rasmiy", title: "Olimpiadalar ro'yxati", icon: "fa-list-check" },
  { id: "hududiy", title: "Hududiy bosqich natijalari", icon: "fa-ranking-star" },
  { id: "hujjatlar", title: "Ta'limga oid rasmiy hujjatlar", icon: "fa-file-contract" },
  { id: "goliblar", title: "G'oliblar va ustozlar", icon: "fa-trophy" },
  { id: "olimpiada", title: "Olimpiada natijalari", icon: "fa-square-poll-vertical" },
  { id: "grafik", title: "Olimpiada grafigi", icon: "fa-calendar-days" },
  { id: "otm", title: "OTMga kirish tahlili", icon: "fa-graduation-cap" },
  { id: "baholash", title: "Onlayn ChSB grafigi", icon: "fa-laptop-code" },
  { id: "chorak-tahlil", title: "Chorak tahlili", icon: "fa-chart-pie" },
  { id: "akkreditatsiya", title: "Akkreditatsiya", icon: "fa-file-signature" },
  { id: "haqida", title: "Men haqimda", icon: "fa-user" }
];
// Alohida HTML sahifalar
const EXTRA_PAGES = [
  { href: "/olimpiada-tahlil.html", title: "Olimpiada natijalari tahlili" },
  { href: "/taqsimot.html", title: "Dars soatlari taqsimoti" }
];
const VIEW_IDS = new Set(["home", "news", "xizmatlar", ...PAGES.map((p) => p.id)]);
let DATA = null;

// "#/goliblar", "#goliblar", "#/news/abc" -> { view, arg }
function parseHash() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
  const [view, arg] = h.split("/");
  if (!view) return { view: "home" };
  if (view === "news" && arg) return { view: "news", arg };
  return VIEW_IDS.has(view) ? { view } : { view: "home" };
}
function route() {
  const { view, arg } = parseHash();
  $$(".view").forEach((v) => { v.hidden = v.dataset.view !== view; });
  $$("#sideNav a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#/" + (view === "home" ? "" : view)));
  if (view === "news") renderArticle(arg);
  if (view === "hujjatlar" && window.Hujjatlar) window.Hujjatlar.mount($("#hujjatlarApp"));
  if (view === "hududiy" && window.Hududiy) window.Hududiy.mount($("#hududiyApp"), { district: hdDistrict() });
  const page = PAGES.find((p) => p.id === view);
  const S = (DATA && DATA.site) || {};
  document.title = (view === "home" ? "" : (page ? page.title : view === "news" ? "Yangilik" : "Barcha xizmatlar") + " | ") + (S.portalName || S.author || "Ta'lim portali");
  closeSide();
  scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  initReveal();
  applyTranslit();
}
const isExternal = (u) => /^https?:\/\//i.test(String(u || ""));
// Admin kiritgan havolani xavfsiz href ga aylantiradi: ichki sahifa nomi, #/..., https://..., tel:, mailto:
function href(u) {
  u = String(u || "").trim();
  if (!u) return "#/";
  if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
  if (u.startsWith("#")) return "#/" + u.replace(/^#\/?/, "");
  if (u.startsWith("/api/") || /\.html$/.test(u)) return u;
  return "#/" + u.replace(/^\/+/, "");
}
const linkAttrs = (u) => `href="${esc(href(u))}"${isExternal(u) ? ' target="_blank" rel="noopener"' : ""}`;
const imgUrl = (u) => (/^(\/api\/(photo|img)\?k=|https:\/\/)/.test(String(u || "")) ? String(u) : "");

/* ---------- Yon menyu va sarlavha ---------- */
function closeSide() { $("#sidebar").classList.remove("open"); $("#backdrop").classList.remove("show"); }
function initChrome() {
  $("#burger").addEventListener("click", () => { $("#sidebar").classList.add("open"); $("#backdrop").classList.add("show"); });
  $("#backdrop").addEventListener("click", closeSide);
  let ticking = false;
  addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; $("#toTop").classList.toggle("show", scrollY > 700); });
  }, { passive: true });
  $("#toTop").addEventListener("click", () => scrollTo({ top: 0 }));
  addEventListener("hashchange", route);

  // Shrift o'lchami (ko'rish imkoniyatlari)
  let a11y = 0;
  try { a11y = Number(localStorage.getItem("a11y")) || 0; } catch {}
  const setA11y = () => { document.documentElement.classList.remove("a11y-1", "a11y-2"); if (a11y) document.documentElement.classList.add("a11y-" + a11y); };
  setA11y();
  $("#a11yBtn").addEventListener("click", () => { a11y = (a11y + 1) % 3; setA11y(); try { localStorage.setItem("a11y", a11y); } catch {} });

  // Lotin / Kirill
  try { const m = localStorage.getItem("yozuv"); if (MODES.includes(m)) MODE = m; } catch {}
  // Kirill rejimida keyin chizilgan matnlar ham o'giriladi
  let pending = false;
  new MutationObserver(() => {
    if (applying || pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; applyTranslit(); });
  }).observe(document.body, { childList: true, subtree: true });
  $("#translitBtn").addEventListener("click", () => {
    MODE = MODES[(MODES.indexOf(MODE) + 1) % MODES.length];
    try { localStorage.setItem("yozuv", MODE); } catch {}
    applyTranslit();
  });
}

function renderChrome(D) {
  const S = D.site || {}, H = D.home || {}, C = S.contacts || {};
  const name = S.portalName || S.author || "Ta'lim portali";
  const mark = esc((name.match(/[A-Za-zЀ-ӿ]/) || ["T"])[0].toUpperCase());
  const logoHtml = `<span class="logo-mark">${mark}</span><span>${esc(name)}</span>`;
  $$("[data-logo]").forEach((el) => { el.innerHTML = el.classList.contains("logo") ? logoHtml : `<span class="logo">${logoHtml}</span>`; });

  // Yon menyu: asosiy sahifalar + admin qo'shgan guruhlar
  const counts = { yangiliklar: arr(D.news).length, goliblar: arr(D.winners).length, akkreditatsiya: arr(D.accreditation?.orgs).length, hujjatlar: 105 };
  let html = `<div class="side-group">Bo'limlar</div><a href="#/">Bosh sahifa</a>` +
    PAGES.map((p) => `<a href="#/${p.id}">${esc(p.title)}${counts[p.id] ? `<span class="cnt">${counts[p.id]}</span>` : ""}</a>`).join("");
  html += `<div class="side-group">Xizmatlar</div>` + EXTRA_PAGES.map((p) => `<a href="${p.href}">${esc(p.title)}</a>`).join("");
  const groups = {};
  arr(H.menu).filter((m) => m && m.title).forEach((m) => { (groups[m.group || "Qo'shimcha"] ||= []).push(m); });
  for (const [g, items] of Object.entries(groups)) {
    html += `<div class="side-group">${esc(g)}</div>` + items.map((m) => `<a ${linkAttrs(m.link)}>${esc(m.title)}${m.badge ? `<span class="cnt">${esc(m.badge)}</span>` : ""}</a>`).join("");
  }
  $("#sideNav").innerHTML = html;

  // Sarlavha
  if (!S.headerLine1 && !S.headerLine2) { S.headerLine1 = S.district ? `${S.district} ta'lim bo'limi` : name; S.headerLine2 = [S.position, "Ta'lim portali"].filter(Boolean).join(" · "); }
  if (S.liveUrl) { $("#liveLink").href = safeUrl(S.liveUrl); $("#liveLabel").textContent = (S.liveLabel || "Jonli").toUpperCase(); $("#liveLink").classList.remove("hidden"); }
  if (C.phone) { $("#topPhone").href = "tel:" + String(C.phone).replace(/[^\d+]/g, ""); $("#topPhoneText").textContent = C.phone; $("#topPhone").classList.remove("hidden"); }
  const tg = C.telegramChannel || C.telegram || "https://t.me/tuprokkalaTTB";
  if (tg) { $("#tgBtn").href = safeUrl(tg); $("#tgBtn").classList.remove("hidden"); }
  if (C.telegram || C.email) $("#writeMe").href = C.telegram ? safeUrl(C.telegram) : "mailto:" + C.email; else $("#writeMe").classList.add("hidden");

  // Footer
  const socials = [["fa-brands fa-telegram", tg], ["fa-brands fa-instagram", C.instagram], ["fa-brands fa-facebook-f", C.facebook], ["fa-brands fa-youtube", C.youtube]]
    .filter(([, u]) => u).map(([i, u]) => `<a href="${esc(safeUrl(u))}" target="_blank" rel="noopener" aria-label="${i.split("-").pop()}"><i class="${i}"></i></a>`).join("");
  $("#footerSocials").innerHTML = socials;
  $("#profileSocials").innerHTML = socials;
  const cols = {};
  arr(H.footerLinks).filter((l) => l && l.title).forEach((l) => { (cols[l.column || "Ma'lumot"] ||= []).push(l); });
  if (!Object.keys(cols).length) {
    cols["Ma'lumot"] = [{ title: "Bosh sahifa", link: "#/" }, { title: "Men haqimda", link: "haqida" }, { title: "G'oliblar va ustozlar", link: "goliblar" }, { title: "Chorak tahlili", link: "chorak-tahlil" }, { title: "OTMga kirish tahlili", link: "otm" }];
    cols["Foydalanuvchilar uchun"] = [...EXTRA_PAGES.map((p) => ({ title: p.title, link: p.href })), { title: "Olimpiada grafigi", link: "grafik" }, { title: "Akkreditatsiya", link: "akkreditatsiya" }];
  }
  const contact = [
    tg && `<a href="${esc(safeUrl(tg))}" target="_blank" rel="noopener">Telegram</a>`,
    C.phone && `<a href="tel:${esc(String(C.phone).replace(/[^\d+]/g, ""))}">${esc(C.phone)}</a>`,
    C.email && `<a href="mailto:${esc(C.email)}">${esc(C.email)}</a>`
  ].filter(Boolean).join("");
  $("#footerCols").innerHTML = Object.entries(cols).slice(0, 2).map(([c, ls]) => `<div><h4>${esc(c)}</h4>${ls.map((l) => `<a ${linkAttrs(l.link)}>${esc(l.title)}</a>`).join("")}</div>`).join("") +
    (contact ? `<div><h4>Aloqa va qo'llab-quvvatlash</h4>${contact}</div>` : "");
  $("#year").textContent = new Date().getFullYear();

  // Muallif rasmi
  const photo = imgUrl(S.photo);
  const initials = String(S.author || "").split(/[\s.]+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  for (const el of [$("#avatar"), $("#profilePhoto")]) {
    if (photo) { el.style.backgroundImage = `url("${photo}")`; el.textContent = ""; } else el.textContent = initials;
  }
  $("#profileAbout").textContent = H.about?.text || S.about || "";
}

/* ---------- Bosh sahifa bandlari ---------- */
const show = (el, on) => el.classList.toggle("hidden", !on);
const COLORS = ["amber", "blue", "sky", "orange", "green", "indigo", "teal", "purple", "red"];

function renderHome(D) {
  const H = D.home || {};
  // Xizmat kartalari
  const own = [
    { title: "Hududiy bosqich natijalari", icon: "fa-medal", color: "amber", badge: "Yangi", link: "hududiy" },
    { title: "Ta'limga oid rasmiy hujjatlar", icon: "fa-file-contract", color: "blue", badge: "105 ta", link: "hujjatlar" },
    { title: "G'oliblar va ustozlar", icon: "fa-trophy", color: "orange", link: "goliblar" },
    { title: "Olimpiada grafigi", icon: "fa-calendar-days", color: "sky", link: "grafik" },
    { title: "Dars soatlari taqsimoti", icon: "fa-table-cells", color: "purple", link: "/taqsimot.html" },
    { title: "Yangi baholash tizimi", icon: "fa-star", color: "teal", link: "yangi-baholash" },
    { title: "OTMga kirish tahlili", icon: "fa-graduation-cap", color: "red", link: "otm" }
  ];
  const heroList = [...arr(H.heroCards).filter((c) => c && c.title), ...own.filter((o) => !arr(H.heroCards).some((c) => c && href(c.link) === href(o.link)))];
  $("#heroCards").innerHTML = heroList.map((c, i) => `
    <a class="hcard c-${COLORS.includes(c.color) ? c.color : COLORS[i % COLORS.length]}" ${linkAttrs(c.link)}>
      ${c.badge ? `<em class="pill">${esc(c.badge)}</em>` : ""}<span class="hc-ic"><i class="fa-solid ${icon(c.icon || "fa-folder-open")}"></i></span>${esc(c.title)}</a>`).join("");
  show($("#heroCards"), heroList.length);

  // Banner
  const B = H.banner || {};
  show($("#banner"), B.title || B.number);
  if (B.title || B.number) {
    $("#banner").setAttribute("href", href(B.link || "goliblar"));
    $("#bnEyebrow").textContent = B.eyebrow || "";
    $("#bnTitle").textContent = B.title || "";
    $("#bnSub").textContent = B.subtitle || "";
    $("#bnNum").textContent = B.number || "";
    $("#bnLabel").textContent = B.numberLabel || "";
    $("#bnBadge").textContent = B.badge || "";
    show($("#bnBadge"), B.badge);
  }

  renderNews(D);

  // Promo kartalar
  $("#promos").innerHTML = arr(H.promos).filter((p) => p && p.title).slice(0, 2).map((p, i) => `
    <a class="promo ${p.color === "green" || (!p.color && i === 1) ? "green" : ""}" ${linkAttrs(p.link)}>
      <h3>${esc(p.title)}</h3><p>${esc(p.text)}</p><span class="lnk">${esc(p.linkLabel || "Batafsil ma'lumot")}</span>
      <span class="art"><i class="fa-solid ${icon(p.icon || (i ? "fa-bullhorn" : "fa-file-lines"))}"></i></span></a>`).join("");
  show($("#promos"), arr(H.promos).length);

  // Sohalar
  const cats = arr(H.categories).filter((c) => c && c.title).map((c, i) => `
    <div class="cat reveal"><h3>${esc(c.title)}</h3><ul>${parseLinks(c.links).map((l) => `<li><a ${linkAttrs(l.link)}>${esc(l.title)}</a></li>`).join("")}</ul>
      <div class="cat-foot"><a ${linkAttrs(c.link || "xizmatlar")}>Barchasi</a><span class="dot ic-${i % 6}"><i class="fa-solid ${icon(c.icon || "fa-layer-group")}"></i></span></div></div>`).join("");
  $("#catGrid").innerHTML = cats;
  $("#catAll").innerHTML = cats || emptyNote;
  show($("#catBlock"), cats);

  // Tezkor xizmatlar
  const quick = arr(H.quickServices).filter((q) => q && q.title).map((q) => `
    <a class="quick reveal" ${linkAttrs(q.link)}><span class="q-ic"><i class="fa-solid ${icon(q.icon || "fa-arrow-right")}"></i></span><span>${esc(q.title)}${q.badge ? ` <span class="badge-new">${esc(q.badge)}</span>` : ""}</span></a>`).join("");
  $("#quickGrid").innerHTML = quick;
  $("#quickAll").innerHTML = quick;
  show($("#quickBlock"), quick);

  // Portal imkoniyatlari
  $("#featGrid").innerHTML = arr(H.features).filter((f) => f && f.title).map((f) => `
    <div class="feat reveal">${f.icon ? `<span class="f-ic"><i class="fa-solid ${icon(f.icon)}"></i></span>` : ""}<h4>${esc(f.title)}</h4><p>${esc(f.text)}</p></div>`).join("");
  show($("#featBlock"), arr(H.features).length);

  // Raqamlar bloki
  const ST = H.stats || {};
  $("#stTitle").textContent = ST.title || "";
  $("#stText").textContent = ST.text || "";
  $("#stChips").innerHTML = arr(ST.chips).filter((c) => c && c.label).map((c) => `<span class="chip-stat">${esc(c.label)}: <b class="${c.green ? "g" : ""}">${esc(c.value)}</b></span>`).join("");
  const TC = ["slate", "green", "blue", "navy", "amber", "purple"];
  $("#stTiles").innerHTML = arr(ST.tiles).filter((t) => t && (t.value || t.label)).slice(0, 4).map((t, i) => `
    <div class="tile t-${TC.includes(t.color) ? t.color : TC[i % TC.length]}"><b>${esc(t.value)}</b><span>${esc(t.label)}</span></div>`).join("");
  show($("#statsBlock"), ST.title || arr(ST.tiles).length);

  // Ommabop xizmatlar
  $("#popGrid").innerHTML = arr(H.popular).filter((p) => p && p.title).map((p, i) => `
    <a class="pop reveal" ${linkAttrs(p.link)}>${p.tag ? `<span class="tag">#${esc(String(p.tag).replace(/^#/, ""))}</span>` : ""}
      <span class="p-ic ic-${i % 6}"><i class="fa-solid ${icon(p.icon || "fa-star")}"></i></span>
      <span><h4>${esc(p.title)}</h4><span class="meta">${p.rating ? `<span><i class="fa-solid fa-star"></i>${esc(p.rating)}</span>` : ""}${p.meta1 ? `<span>${esc(p.meta1)}</span>` : ""}${p.meta2 ? `<span>${esc(p.meta2)}</span>` : ""}</span></span></a>`).join("");
  show($("#popBlock"), arr(H.popular).length);

  // Portal haqida + muallif
  const A = H.about || {}, S = D.site || {};
  $("#abTitle").textContent = A.title || "Raqamli ta'lim portali";
  $("#abLead").innerHTML = A.lead ? esc(A.lead) : `<a href="#/">${esc(S.portalName || "")}</a>${S.portalName ? " — " : ""}Barcha ta'lim xizmatlari bitta portalda`;
  $("#abText").textContent = A.text || S.about || "";
  const dirs = arr(A.directions).map((d) => (typeof d === "object" ? d.name : d)).filter(Boolean);
  $("#abDirs").innerHTML = dirs.map((d) => `<div><i class="fa-solid fa-check"></i>${esc(d)}</div>`).join("");
  show($("#abDirTitle"), dirs.length);

  $("#updatedAt").textContent = D.updatedAt ? "Oxirgi o'zgartirilgan sana: " + new Date(D.updatedAt).toLocaleDateString("ru-RU") : "";
}

// "Matn | havola" qatorlari -> [{title, link}]
function parseLinks(text) {
  return String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
    const [t, u] = l.split("|").map((x) => x.trim());
    return { title: t, link: u || "" };
  });
}

/* ---------- Hududiy bosqich natijalari ---------- */
const hdDistrict = () => String((DATA && DATA.site && DATA.site.regionDistrict) || "Tuproqqal'a");
async function hdBanner() {
  if (!window.Hududiy) return;
  try {
    const x = await window.Hududiy.summary(hdDistrict());
    const sub = $("#hdBannerSub"); if (!sub) return;
    sub.textContent = (x.fresh ? `Yangi (${x.last}): ${x.grades.join(", ")}-sinf · ${x.fresh} ta fan natijasi · ` : "") + `${x.tumans} ta tuman kesimida · jami ${x.blocks} ta fan/sinf · ${x.total} nafar o'quvchi` + (x.me ? ` · ${hdDistrict()}: ${x.me} nafar` : "");
  } catch { /* banner oddiy matn bilan qoladi */ }
}

/* ---------- Yangiliklar ---------- */
const newsId = (n, i) => String(n.id || "n" + i);
function sortedNews(D) {
  return [...arr(D.news).map((n, i) => ({ ...n, _id: newsId(n, i) })), ...arr(D._tg)].filter((n) => n.title)
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}
function renderNews(D) {
  const news = sortedNews(D);
  $("#newsList").innerHTML = news.slice(0, 5).map(newsCard).join("");
  $("#newsAll").innerHTML = news.map(newsCard).join("") || emptyNote;
  show($("#newsBlock"), news.length);
}

/* Telegram kanal postlari (admin panelda "Telegram kanal" kiritilgan bo'lsa) */
function tgToNews(p) {
  const text = String(p.text || "").trim();
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const cut = (v, n) => (v.length > n ? v.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : v);
  const first = lines[0] || "";
  const title = cut(first || "Telegram kanaldagi yangilik", 110);
  const rest = first.length <= 110 ? lines.slice(1).join("\n") : text;
  return {
    _id: "tg-" + p.id, title, summary: cut(rest.replace(/\s+/g, " "), 170), body: rest,
    image: p.image, date: String(p.date || "").slice(0, 10), link: p.link, tg: true
  };
}
async function loadTelegram(D) {
  try {
    const r = await fetch("/api/telegram");
    if (!r.ok) return;
    const j = await r.json();
    const own = new Set(arr(D.news).map((n) => n.link).filter(Boolean));
    D._tg = arr(j.posts).filter((p) => !own.has(p.link)).map(tgToNews);
    if (!D._tg.length) return;
    renderNews(D);
    initReveal();
    if (location.hash.startsWith("#/news/tg-")) route();
  } catch (e) { console.warn(e); /* Telegram ochilmasa, faqat admin yangiliklari ko'rinadi */ }
}
const fmtDate = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d || "") ? d.split("-").reverse().join(".") : esc(d || ""));
function newsCard(n) {
  const img = imgUrl(n.image);
  return `<a class="news reveal" href="#/news/${encodeURIComponent(n._id)}">
    <div class="news-img" ${img ? `style="background-image:url('${esc(img)}')"` : ""}>${img ? "" : '<i class="fa-regular fa-newspaper"></i>'}</div>
    <div class="news-body"><div class="news-date">${fmtDate(n.date)}</div><h3>${esc(n.title)}</h3><p>${esc(n.summary || "")}</p><span class="read">Batafsil →</span></div></a>`;
}
function renderArticle(id) {
  const n = DATA && sortedNews(DATA).find((x) => x._id === id);
  if (!n) { $("#article").innerHTML = `<div class="article-body">${emptyNote}</div>`; return; }
  const img = imgUrl(n.image);
  // Matn: oddiy matn, havolalar avtomatik bosiladigan bo'ladi
  const body = esc(n.body || n.summary || "").replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  $("#article").innerHTML = `${img ? `<img src="${esc(img)}" alt="">` : ""}<div class="article-body"><div class="news-date">${fmtDate(n.date)}</div><h1>${esc(n.title)}</h1><div class="content">${body}</div>
    ${n.link ? `<p style="margin-top:20px"><a class="btn btn-primary" ${linkAttrs(n.link)}>${n.tg ? '<i class="fa-brands fa-telegram"></i> Telegramda ochish' : "Batafsil ma'lumot"}</a></p>` : ""}</div>`;
}

/* ---------- Qidiruv ---------- */
function initSearch(D) {
  const H = D.home || {};
  const idx = [
    ...PAGES.map((p) => ({ t: p.title, u: "#/" + p.id, k: "Bo'lim" })),
    ...EXTRA_PAGES.map((p) => ({ t: p.title, u: p.href, k: "Sahifa" })),
    ...arr(H.heroCards).map((c) => ({ t: c.title, u: href(c.link), k: "Xizmat" })),
    ...arr(H.quickServices).map((c) => ({ t: c.title, u: href(c.link), k: "Xizmat" })),
    ...arr(H.popular).map((c) => ({ t: c.title, u: href(c.link), k: "Xizmat" })),
    ...arr(H.menu).map((c) => ({ t: c.title, u: href(c.link), k: "Menyu" })),
    ...arr(H.categories).flatMap((c) => parseLinks(c.links).map((l) => ({ t: l.title, u: href(l.link), k: c.title }))),
    ...sortedNews(D).map((n) => ({ t: n.title, u: "#/news/" + encodeURIComponent(n._id), k: "Yangilik" }))
  ].filter((x) => x.t);
  const input = $("#searchInput"), box = $("#searchResults");
  let sel = -1;
  const norm = (s) => toLat(String(s)).toLowerCase();
  const draw = () => {
    const q = norm(input.value.trim());
    if (!q) { box.classList.add("hidden"); return; }
    const res = idx.filter((x) => norm(x.t).includes(q)).slice(0, 10);
    sel = -1;
    box.innerHTML = res.map((r) => `<a href="${esc(r.u)}"${isExternal(r.u) ? ' target="_blank" rel="noopener"' : ""}>${esc(r.t)}<small>${esc(r.k)}</small></a>`).join("") || `<div class="none">Hech narsa topilmadi</div>`;
    box.classList.remove("hidden");
  };
  input.addEventListener("input", draw);
  input.addEventListener("focus", draw);
  input.addEventListener("keydown", (e) => {
    const items = $$("a", box);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + items.length) % Math.max(items.length, 1);
      items.forEach((a, i) => a.classList.toggle("sel", i === sel));
    } else if (e.key === "Enter") {
      (items[sel] || items[0])?.click();
    } else if (e.key === "Escape") box.classList.add("hidden");
  });
  box.addEventListener("click", () => { box.classList.add("hidden"); input.value = ""; });
  document.addEventListener("click", (e) => { if (!e.target.closest(".search")) box.classList.add("hidden"); });
}

/* ---------- Ob-havo (open-meteo.com, kalitsiz) ---------- */
function initWeather(S) {
  const lat = parseFloat(S.weatherLat), lon = parseFloat(S.weatherLon);
  if (!isFinite(lat) || !isFinite(lon)) return;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`;
  fetch(url).then((r) => r.json()).then((w) => {
    const code = w.current?.weather_code ?? 0;
    const ic = code === 0 ? "fa-sun" : code <= 3 ? "fa-cloud-sun" : code <= 48 ? "fa-smog" : code <= 67 || (code >= 80 && code <= 82) ? "fa-cloud-rain" : code <= 77 || code >= 85 && code <= 86 ? "fa-snowflake" : "fa-cloud-bolt";
    $("#wIcon").className = "fa-solid " + ic;
    $("#wNow").textContent = Math.round(w.current.temperature_2m) + "°";
    $("#wRange").textContent = `↑ ${Math.round(w.daily.temperature_2m_max[0])}° — ↓ ${Math.round(w.daily.temperature_2m_min[0])}°`;
    $("#wPlace").textContent = S.weatherPlace || "";
    show($("#wPlace"), S.weatherPlace);
    $("#weather").classList.remove("hidden");
  }).catch(() => {});
}

/* ---------- Yozuv: yangi alifbo (ş ç ö ğ ʼ) / eski lotin (sh ch o' g') / kirill ---------- */
const MODES = ["new", "lat", "cyr"];
const MODE_LABEL = { new: "Ş · Ç · Ö · Ğ", lat: "Sh · Ch · O' · G'", cyr: "Кирилл" };
let MODE = "new";
const ORIG = new WeakMap();
// Har qanday lotin matnni eski lotin ko'rinishiga keltiradi
function toLat(t) {
  return t.replace(/Ş/g, "Sh").replace(/ş/g, "sh").replace(/Ç/g, "Ch").replace(/ç/g, "ch")
    .replace(/Ö/g, "O'").replace(/ö/g, "o'").replace(/Ğ/g, "G'").replace(/ğ/g, "g'")
    .replace(/[ʻ‘ʼ’]/g, "'");
}
// Eski lotin -> yangi alifbo
function toNew(t) {
  return t.replace(/([OoGg])'/g, (m, c) => ({ O: "Ö", o: "ö", G: "Ğ", g: "ğ" }[c]))
    .replace(/S[Hh]/g, "Ş").replace(/sh/g, "ş")
    .replace(/C[Hh]/g, "Ç").replace(/ch/g, "ç")
    .replace(/([A-Za-zÀ-ž])'(?=[A-Za-zÀ-ž])/g, "$1ʼ");
}
function toCyr(t) {
  const W = [["sh", "ш"], ["ch", "ч"], ["yo'", "йў"], ["o'", "ў"], ["g'", "ғ"], ["ya", "я"], ["yo", "ё"], ["yu", "ю"], ["ye", "е"], ["ts", "ц"]];
  const L = { a: "а", b: "б", d: "д", e: "е", f: "ф", g: "г", h: "ҳ", i: "и", j: "ж", k: "к", l: "л", m: "м", n: "н", o: "о", p: "п", q: "қ", r: "р", s: "с", t: "т", u: "у", v: "в", x: "х", y: "й", z: "з", "'": "ъ" };
  let out = "";
  for (let i = 0; i < t.length;) {
    const rest = t.slice(i, i + 3).toLowerCase();
    const w = W.find(([lat]) => rest.startsWith(lat));
    let lat, cyr;
    if (w) { [lat, cyr] = w; } else { lat = t[i]; cyr = L[lat.toLowerCase()]; }
    const src = t.slice(i, i + lat.length);
    if (cyr === undefined) { out += src; i += 1; continue; }
    if (lat === "e" && (i === 0 || !/[a-zA-Z']/.test(t[i - 1]))) cyr = "э";
    const up = src[0] !== src[0].toLowerCase();
    const allUp = up && src.length > 1 && /[A-Z]/.test(src[1]);
    out += up ? (allUp ? cyr.toUpperCase() : cyr[0].toUpperCase() + cyr.slice(1)) : cyr;
    i += lat.length;
  }
  return out;
}
const SKIP_RE = /https?:|www\.|@|\.uz\b|\.com\b/;
function convert(t) {
  if (SKIP_RE.test(t)) return t;
  const lat = toLat(t);
  return MODE === "lat" ? lat : MODE === "cyr" ? toCyr(lat) : toNew(lat);
}
let applying = false;
function applyTranslit() {
  applying = true;
  const btn = $("#translitBtn");
  btn.textContent = MODE_LABEL[MODES[(MODES.indexOf(MODE) + 1) % MODES.length]];
  btn.title = "Yozuvni almashtirish";
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement.closest("script,style,input,textarea,.no-tr,#translitBtn") || !n.nodeValue.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    let o = ORIG.get(n);
    if (!o || n.nodeValue !== o.out) { o = { src: n.nodeValue, out: null, mode: null }; ORIG.set(n, o); }
    if (o.mode !== MODE) { o.out = convert(o.src); o.mode = MODE; }
    if (n.nodeValue !== o.out) n.nodeValue = o.out;
  }
  for (const el of $$("input[placeholder]")) {
    if (el.dataset.ph === undefined) el.dataset.ph = el.placeholder;
    el.placeholder = convert(el.dataset.ph);
  }
  applying = false;
}

/* ---------- Fikr-mulohaza ---------- */
function initFeedback() {
  let voted = false;
  try { voted = localStorage.getItem("fb") === "1"; } catch {}
  if (voted) $("#fbMsg").textContent = "Fikringiz uchun rahmat!";
  $(".fb-btns").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-vote]");
    if (!b || voted) return;
    voted = true;
    $$(".fb-btns .btn").forEach((x) => x.classList.toggle("on", x === b));
    $("#fbMsg").textContent = "Fikringiz uchun rahmat!";
    try { localStorage.setItem("fb", "1"); } catch {}
    fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vote: b.dataset.vote }) }).catch(() => {});
  });
}

/* ---------- Umumiy render ---------- */
function render(D) {
  DATA = D;
  const S = D.site || {};
  renderChrome(D);
  $$("[data-bind]").forEach((el) => { el.textContent = S[el.dataset.bind] ?? ""; });
  renderHome(D);

  const NA = D.newAssessment || {};
  $("#naStats").innerHTML = arr(NA.stats).map((s) => stat(s.value, s.label)).join("");
  $("#naCards").innerHTML = arr(NA.cards).map((c) => `
    <div class="card reveal"><div class="ic"><i class="fa-solid ${icon(c.icon)}"></i></div><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></div>`).join("") || (arr(NA.stats).length ? "" : emptyNote);
  $("#dirCards").innerHTML = arr(D.directions).map((d) => `
    <div class="card reveal"><div class="ic"><i class="fa-solid ${icon(d.icon)}"></i></div><span class="tag">${esc(d.tag)}</span><h3>${esc(d.title)}</h3><p>${esc(d.text)}</p></div>`).join("") || emptyNote;

  const O = D.official || {};
  $("#cntOly").textContent = arr(O.olympiads).length;
  $("#cntCon").textContent = arr(O.contests).length;
  const renderOfficial = (k) => {
    const list = arr(O[k]);
    $("#officialList").innerHTML = list.map((x) => `<li>${esc(typeof x === "object" ? x.name : x)}</li>`).join("");
    $("#officialSource").textContent = list.length ? O.source || "" : EMPTY;
    applyTranslit();
  };
  renderOfficial("olympiads");
  bindTabs("official", renderOfficial);

  renderWinners(arr(D.winners));
  renderResults(S.resultsUrl);
  renderSchedule(D.schedule || {});
  renderUniversity(D.university || {});
  renderChsb(D.chsb || {});
  renderQuarter(D.quarter || {});
  renderAccreditation(D.accreditation || {});
  initSearch(D);
  initWeather(S);
  route();
}

/* ---------- G'oliblar ---------- */
function photo(src, alt) { const u = imgUrl(src); return u ? `<img class="ph" src="${esc(u)}" alt="${esc(alt)}" loading="lazy" width="66" height="88">` : ""; }

function renderWinners(W) {
  const st = { mode: "students", subject: "", grade: "", place: "", limit: 8 };
  const subjects = [...new Set(W.map((w) => w.subject).filter(Boolean))].sort();
  const grades = [...new Set(W.map((w) => String(w.grade)).filter(Boolean))].sort((a, b) => a - b);
  $("#winSubject").innerHTML = `<option value="">Barcha fanlar</option>` + subjects.map((s) => `<option>${esc(s)}</option>`).join("");
  $("#winGrade").innerHTML = `<option value="">Barcha sinflar</option>` + grades.map((g) => `<option value="${esc(g)}">${esc(g)}-sinf</option>`).join("");
  $("#winStats").innerHTML = [
    stat(W.length, "sovrinli o'rin"),
    stat(new Set(W.map((w) => w.school)).size, "maktab"),
    stat(new Set(W.map((w) => w.teacher).filter(Boolean)).size, "fan o'qituvchisi"),
    stat(subjects.length, "fan")
  ].join("");

  const draw = () => {
    let list = W.filter((w) =>
      (!st.subject || w.subject === st.subject) &&
      (!st.grade || String(w.grade) === st.grade) &&
      (!st.place || String(w.place) === st.place));
    let html;
    if (st.mode === "teachers") {
      const map = {};
      list.filter((w) => w.teacher).forEach((w) => {
        const t = (map[w.teacher] ||= { name: w.teacher, school: w.school, subjects: new Set(), count: 0, best: 3, photo: "" });
        if (!t.photo && w.teacherPhoto) t.photo = w.teacherPhoto;
        t.subjects.add(w.subject); t.count++; t.best = Math.min(t.best, num(w.place) || 3);
      });
      list = Object.values(map).sort((a, b) => b.count - a.count);
      html = list.slice(0, st.limit).map((t) => `
        <div class="win">${photo(t.photo, t.name)}<div class="medal p${t.best}">${t.count}</div><div>
          <h4>${esc(t.name)}</h4><p>${esc(t.school)} · ${t.count} ta g'olib tayyorlagan</p>
          <span class="subj">${esc([...t.subjects].join(", "))}</span></div></div>`).join("");
    } else {
      list = [...list].sort((a, b) => num(a.place) - num(b.place));
      html = list.slice(0, st.limit).map((w) => {
        const p = [1, 2, 3].includes(num(w.place)) ? num(w.place) : 3;
        return `
        <div class="win">${photo(w.photo, w.student)}<div class="medal p${p}">${["I", "II", "III"][p - 1]}</div><div>
          <h4>${esc(w.student)}</h4><p>${esc(w.school)}${w.grade ? ` · ${esc(w.grade)}-sinf` : ""}</p>
          ${w.teacher ? `<p class="tch">${imgUrl(w.teacherPhoto) ? `<img class="tph" src="${esc(imgUrl(w.teacherPhoto))}" alt="${esc(w.teacher)}" loading="lazy">` : `<i class="fa-solid fa-chalkboard-user"></i>`} Ustozi: ${esc(w.teacher)}</p>` : ""}
          <span class="subj">${esc(w.subject)}</span></div></div>`;
      }).join("");
    }
    $("#winList").innerHTML = html || (W.length ? `<p class="note">Tanlangan filtr bo'yicha ma'lumot topilmadi.</p>` : emptyNote);
    $("#winMore").classList.toggle("hidden", list.length <= st.limit);
  };
  bindTabs("winners", (m) => { st.mode = m; st.limit = 8; draw(); });
  bindChips($("#winChips"), "place", (p) => { st.place = p; st.limit = 8; draw(); });
  $("#winSubject").addEventListener("change", (e) => { st.subject = e.target.value; st.limit = 8; draw(); });
  $("#winGrade").addEventListener("change", (e) => { st.grade = e.target.value; st.limit = 8; draw(); });
  $("#winMore").addEventListener("click", () => { st.limit += 8; draw(); });
  draw();
}

/* ---------- Olimpiada natijalari ---------- */
function renderResults(url) {
  if (url && /^https:\/\//i.test(url)) {
    $("#resultsFrame").innerHTML = `<iframe src="${esc(url)}" loading="lazy" title="Olimpiada natijalari"></iframe>`;
  }
}

/* ---------- Olimpiada grafigi ---------- */
function renderSchedule(SC) {
  $("#schTitle").textContent = SC.title || "";
  $("#schPeriod").textContent = SC.period || "";
  $("#schRule").textContent = SC.rule || "";
  const exams = arr(SC.items).map((e) => {
    const s = new Date(`${e.date}T${e.start || "00:00"}:00`), f = new Date(`${e.date}T${e.end || e.start || "00:00"}:00`);
    return { ...e, s, f, mins: Math.max(0, Math.round((f - s) / 60000)) };
  }).filter((e) => !isNaN(e.s)).sort((a, b) => a.s - b.s);

  const st = { grade: "", q: "", day: "" };
  const status = (e, now = new Date()) => now < e.s ? ["upcoming", "Kutilmoqda"] : now <= e.f ? ["live", "Jarayonda"] : ["done", "Yakunlangan"];
  const dayLabel = (d) => `${d.getDate()}-${MONTHS[d.getMonth()]}`;

  const grades = [...new Set(exams.map((e) => String(e.grade)).filter(Boolean))].sort((a, b) => a - b);
  $("#gradeChips").innerHTML = `<button class="chip active" data-grade="">Barcha sinflar</button>` + grades.map((g) => `<button class="chip" data-grade="${esc(g)}">${esc(g)}-sinf</button>`).join("");

  const uniqueDays = [...new Set(exams.map((e) => e.date))];
  $("#dateStripTrack").innerHTML = `<button class="date-pill active" data-day=""><b>•</b><span>Barchasi</span></button>` +
    uniqueDays.map((d) => { const x = new Date(d + "T00:00:00"); return `<button class="date-pill" data-day="${esc(d)}"><b>${x.getDate()}</b><span>${MONTHS[x.getMonth()].slice(0, 3)}, ${DAYS[x.getDay()].slice(0, 3)}</span></button>`; }).join("");
  $("#dateStripTrack").addEventListener("click", (e) => {
    const p = e.target.closest(".date-pill"); if (!p) return;
    $$(".date-pill").forEach((x) => x.classList.toggle("active", x === p));
    st.day = p.dataset.day; draw();
  });

  function draw() {
    const q = st.q.toLowerCase();
    const list = exams.filter((e) => (!st.grade || String(e.grade) === st.grade) && (!st.day || e.date === st.day) && String(e.subject || "").toLowerCase().includes(q));
    $("#cardsDeckContainer").innerHTML = list.map((e) => {
      const [cls, txt] = status(e);
      return `<div class="exam ${cls}"><span class="status ${cls}">${txt}</span><h4>${esc(e.subject)}</h4>
        <div class="row"><span>Sana</span><b>${dayLabel(e.s)}, ${DAYS[e.s.getDay()]}</b></div>
        <div class="row"><span>Sinf / smena</span><b>${esc(e.grade)}-sinf, ${esc(e.shift)}-smena</b></div>
        <div class="row"><span>Vaqt</span><b>${esc(e.start)} – ${esc(e.end)}</b></div>
        <div class="row"><span>Savollar / ball</span><b>${esc(e.questions)}</b></div></div>`;
    }).join("") || (exams.length ? `<p class="note">Hech narsa topilmadi.</p>` : emptyNote);
    $("#masterTableBody").innerHTML = list.map((e) => {
      const [cls, txt] = status(e);
      return `<tr><td>${dayLabel(e.s)}</td><td>${DAYS[e.s.getDay()]}</td><td><b>${esc(e.subject)}</b></td><td>${esc(e.shift)}-smena, ${esc(e.grade)}-sinf</td><td>${esc(e.start)} – ${esc(e.end)}</td><td>${e.mins} daqiqa</td><td>${esc(e.questions)}</td><td><span class="status ${cls}">${txt}</span></td></tr>`;
    }).join("") || `<tr><td colspan="8">${exams.length ? "Hech narsa topilmadi." : EMPTY}</td></tr>`;
  }
  bindChips($("#gradeChips"), "grade", (g) => { st.grade = g; draw(); });
  $("#subjectSearchInput").addEventListener("input", (e) => { st.q = e.target.value; draw(); });
  bindTabs("view", (v) => {
    $("#cardsDeckContainer").classList.toggle("hidden", v !== "cards");
    $("#tableDeckContainer").classList.toggle("hidden", v !== "table");
  });
  draw();

  // Taymer: faqat matn yangilanadi, sahifa ko'rinmayotganda to'xtaydi
  const els = { subj: $("#nextExamSubject"), date: $("#nextExamDate"), time: $("#nextExamTime"), shift: $("#nextExamShift"), label: $("#countdownLabel"), timer: $("#liveCountdownTimer") };
  let lastKey = "";
  function tick() {
    const now = new Date();
    const live = exams.find((e) => now >= e.s && now <= e.f);
    const next = live || exams.find((e) => e.s > now);
    if (!next) {
      if (lastKey !== "end") {
        lastKey = "end";
        els.subj.textContent = exams.length ? "Barcha imtihonlar yakunlandi" : "Imtihonlar rejalashtirilmagan";
        els.date.textContent = SC.period || "—"; els.time.textContent = "—"; els.shift.textContent = "—";
        els.label.textContent = "Holat"; els.timer.textContent = exams.length ? "Yakunlangan" : "—";
      }
      return;
    }
    const key = next.date + next.start + next.subject + !!live;
    if (key !== lastKey) {
      lastKey = key;
      els.subj.textContent = next.subject;
      els.date.textContent = `${dayLabel(next.s)}, ${DAYS[next.s.getDay()]}`;
      els.time.textContent = `${next.start} – ${next.end}`;
      els.shift.textContent = `${next.grade}-sinf, ${next.shift}-smena`;
      els.label.textContent = live ? "Tugashiga" : "Boshlanishiga";
      draw(); // holatlar (Kutilmoqda/Jarayonda) yangilansin
    }
    const diff = Math.max(0, (live ? next.f : next.s) - now);
    const d = Math.floor(diff / 864e5), h = Math.floor(diff / 36e5) % 24, m = Math.floor(diff / 6e4) % 60, s = Math.floor(diff / 1e3) % 60;
    els.timer.textContent = (d ? `${d} kun ` : "") + [h, m, s].map((x) => String(x).padStart(2, "0")).join(":");
  }
  tick();
  let timer = setInterval(tick, 1000);
  document.addEventListener("visibilitychange", () => {
    clearInterval(timer);
    if (!document.hidden) { tick(); timer = setInterval(tick, 1000); }
  });
}

/* ---------- OTM ---------- */
function renderUniversity(U) {
  $("#otmCards").innerHTML = arr(U.cards).map((c) => `
    <div class="card reveal"><div class="ic"><i class="fa-solid ${icon(c.icon)}"></i></div><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></div>`).join("");
  const adm = arr(U.admissions), types = arr(U.types);
  $(".charts").classList.toggle("hidden", !adm.length && !types.length);
  if (!adm.length && !types.length) return;
  // Diagrammalar faqat ekranga yaqinlashganda chiziladi (sahifa tez ochiladi)
  const io = new IntersectionObserver((ents, obs) => {
    if (!ents.some((e) => e.isIntersecting)) return;
    obs.disconnect();
    if (!window.Chart) return;
    Chart.defaults.font.family = "Montserrat, sans-serif";
    Chart.defaults.color = "#64748b";
    new Chart($("#chartAdmit"), {
      type: "bar",
      data: { labels: adm.map((a) => a.year), datasets: [
        { label: "Grant", data: adm.map((a) => num(a.grant)), backgroundColor: "#0068e0", borderRadius: 8 },
        { label: "Shartnoma", data: adm.map((a) => num(a.contract)), backgroundColor: "#0ea5e9", borderRadius: 8 }
      ] },
      options: { responsive: true, plugins: { legend: { position: "bottom" } }, scales: { y: { beginAtZero: true, grid: { color: "#e2e8f0" } }, x: { grid: { display: false } } } }
    });
    new Chart($("#chartTypes"), {
      type: "doughnut",
      data: { labels: types.map((t) => t.label), datasets: [{ data: types.map((t) => num(t.value)), backgroundColor: ["#0068e0", "#f59e0b", "#0ea5e9", "#16a34a", "#dc2626", "#7c3aed"], borderWidth: 0 }] },
      options: { responsive: true, cutout: "62%", plugins: { legend: { position: "bottom" } } }
    });
  }, { rootMargin: "200px" });
  io.observe($("#otm"));
}

/* ---------- ChSB ---------- */
function renderChsb(C) {
  $("#chsbIntro").textContent = C.intro || "";
  $("#chsbStats").innerHTML = arr(C.stats).map((s) => stat(s.value, s.label)).join("");
  $("#tab-jadval").innerHTML = arr(C.schedule).map((r) => `
    <div class="tl reveal"><div class="g">${esc(r.grade)}</div><div><h4>${esc(r.subjects)}</h4>
    <p><i class="fa-regular fa-calendar"></i> ${esc(r.date)} · Format: onlayn</p></div></div>`).join("") || emptyNote;
  const schools = arr(C.schools).map((s, i) => ({ ...s, n: i + 1 }));
  const draw = (q = "") => {
    q = q.toLowerCase();
    const rows = schools.filter((s) => (String(s.name) + String(s.address)).toLowerCase().includes(q));
    $("#schoolsTableBody").innerHTML = rows.map((s) => `<tr><td>${s.n}</td><td><b>${esc(s.name)}</b></td><td>${esc(s.address)}</td><td>${esc(s.classes)}</td></tr>`).join("");
    $("#noSchoolMatch").textContent = schools.length ? "Hech narsa topilmadi." : EMPTY;
    $("#noSchoolMatch").classList.toggle("hidden", rows.length > 0);
  };
  draw();
  $("#schoolSearchInput").addEventListener("input", (e) => draw(e.target.value));
  bindTabs("chsb", (t) => {
    $("#tab-jadval").classList.toggle("hidden", t !== "jadval");
    $("#tab-maktablar").classList.toggle("hidden", t !== "maktablar");
  });
}

/* ---------- Chorak tahlili ---------- */
function renderQuarter(Q) {
  const pct = (a, b, c) => (num(c) ? Math.round(((num(a) + num(b)) / num(c)) * 100) : 0);
  const quality = pct(Q.excellent, Q.good, Q.graded);
  $("#qFormula").innerHTML = `
    <span class="op">(</span><span class="term">A'lo (5) <b>${fmt(Q.excellent)}</b> nafar</span><span class="op">+</span>
    <span class="term">Yaxshi (4) <b>${fmt(Q.good)}</b> nafar</span><span class="op">)</span><span class="op">÷</span>
    <span class="term">Baho olganlar <b>${fmt(Q.graded)}</b> nafar</span><span class="op">=</span>
    <span class="res">${quality}% bilim sifati</span>`;
  $("#qStats").innerHTML = [
    stat(fmt(Q.graded), "barcha fanlardan baho olgan o'quvchi"),
    stat(quality + "%", "tuman bo'yicha bilim sifati"),
    stat(num(Q.mastery) + "%", "o'zlashtirish ko'rsatkichi"),
    stat(num(Q.failed), "muvaffaqiyatsiz o'quvchi")
  ].join("");
  $("#qTable").innerHTML = arr(Q.schools)
    .map((s) => ({ ...s, q: Math.min(100, pct(s.excellent, s.good, s.graded)) }))
    .sort((a, b) => b.q - a.q)
    .map((s, i) => {
      const col = s.q >= 70 ? "#16a34a" : s.q >= 50 ? "#d97706" : "#dc2626";
      return `<tr><td>${i + 1}</td><td><b>${esc(s.name)}</b></td><td>${num(s.excellent)}</td><td>${num(s.good)}</td><td>${num(s.graded)}</td>
        <td><div class="q-cell"><div class="bar"><i style="width:${s.q}%;background:${col}"></i></div><span style="color:${col}">${s.q}%</span></div></td></tr>`;
    }).join("") || `<tr><td colspan="6">${EMPTY}</td></tr>`;
}

/* ---------- Akkreditatsiya ---------- */
function renderAccreditation(A) {
  const orgs = arr(A.orgs).map((o, i) => ({ ...o, n: i + 1 }));
  const experts = arr(A.experts).map((e, i) => ({ ...e, n: i + 1 }));
  const schCount = orgs.filter((o) => o.type === "sch").length;
  $("#accIntro").textContent = A.intro || "";
  $("#accStats").innerHTML = [
    stat(orgs.length + " ta", "tashkilot rejasi"),
    stat(schCount + " ta", "maktab"),
    stat(orgs.length - schCount + " ta", "DMTT (bog'cha)"),
    stat(experts.length + " nafar", "ekspertlar")
  ].join("");
  const drawOrgs = (q = "") => {
    q = q.toLowerCase();
    $("#orgsBody").innerHTML = orgs.filter((o) => (String(o.name) + String(o.head)).toLowerCase().includes(q))
      .map((o) => `<tr><td>${o.n}</td><td><b>${esc(o.name)}</b></td><td>${esc(o.head)}</td><td>${esc(o.internal)}</td><td><span class="status upcoming">${esc(o.external)}</span></td></tr>`).join("")
      || `<tr><td colspan="5">${orgs.length ? "Hech narsa topilmadi." : EMPTY}</td></tr>`;
  };
  const ex = { type: "", q: "" };
  const drawExperts = () => {
    const q = ex.q.toLowerCase();
    $("#expertsBody").innerHTML = experts.filter((e) => (!ex.type || e.type === ex.type) && (String(e.name) + String(e.workplace) + String(e.subject)).toLowerCase().includes(q))
      .map((e) => `<tr><td>${e.n}</td><td><b>${esc(e.name)}</b></td><td>${esc(e.workplace)}</td><td>${esc(e.subject)}</td></tr>`).join("")
      || `<tr><td colspan="4">${experts.length ? "Hech narsa topilmadi." : EMPTY}</td></tr>`;
  };
  $("#eAll").textContent = experts.length;
  $("#eSch").textContent = experts.filter((e) => e.type === "sch").length;
  $("#eMtt").textContent = experts.filter((e) => e.type === "mtt").length;
  drawOrgs(); drawExperts();
  $("#orgSearch").addEventListener("input", (e) => drawOrgs(e.target.value));
  $("#expSearch").addEventListener("input", (e) => { ex.q = e.target.value; drawExperts(); });
  bindChips($("#tab-ekspert .chips"), "exp", (t) => { ex.type = t; drawExperts(); });
  bindTabs("acc", (t) => {
    $("#tab-reja").classList.toggle("hidden", t !== "reja");
    $("#tab-ekspert").classList.toggle("hidden", t !== "ekspert");
  });
}

/* ---------- Reveal animatsiya (bir marta, faqat opacity/transform) ---------- */
function initReveal() {
  const items = $$(".reveal:not(.in)");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver((ents) => ents.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px" });
  items.forEach((el) => io.observe(el));
}

/* ---------- Ishga tushirish ---------- */
async function loadData() {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch("/api/data", { cache: "no-store" });
      if (r.ok) return await r.json();
    } catch { /* qayta urinamiz */ }
  }
  throw new Error("Ma'lumotlarni yuklab bo'lmadi");
}

initChrome();
initFeedback();
loadData()
  .then((D) => { render(D); loadTelegram(D); hdBanner(); })
  .catch((e) => {
    console.error(e);
    document.body.insertAdjacentHTML("afterbegin", `<div class="load-error">Ma'lumotlarni yuklashda xatolik. Sahifani yangilang.</div>`);
    route();
  });
