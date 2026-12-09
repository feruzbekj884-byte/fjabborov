/* OTMga kirish ballari 2026: grant va shartnoma o'tish ballari, "ballim qayerga yetadi" kalkulyatori.
   window.OtmBallari.mount(el) — sahifa ochilganda chaqiriladi, ma'lumot birinchi ochilishda yuklanadi. */
(function () {
  const MAX = 189, PAGE = 24;
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s || "").toLowerCase()
    .replace(/([og])[ʼʻ’‘`´']/g, "$1").replace(/[ʼʻ’‘`´'"]/g, "")
    .replace(/ö/g, "o").replace(/ğ/g, "g").replace(/ş|sh/g, "s").replace(/ç|ch/g, "c").replace(/\s+/g, " ");
  const f1 = (n) => (n == null ? "—" : n.toFixed(1).replace(".", ","));
  const sum = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " so'm";
  const thin = (n) => n.toLocaleString("ru-RU").replace(/\s/g, " ");

  let D = null, R = [], root = null, loading = null;
  const S = { q: "", o: "", l: "", s: -1, t: "all", sort: "auto", ball: null, fit: false, shown: PAGE };

  function prep(J) {
    D = J;
    R = J.r.map(([di, oi, s, l, g, k, m]) => {
      const [y, c] = J.d[di];
      return { y, c, oi, o: J.o[oi], s, l, g, k, m, h: norm(y + " " + c + " " + J.o[oi]) };
    });
  }

  const okG = (r) => S.ball != null && r.g != null && S.ball >= r.g;
  const okK = (r) => S.ball != null && r.k != null && S.ball >= r.k;

  function filtered() {
    const toks = norm(S.q).split(" ").filter(Boolean);
    return R.filter((r) => (S.o === "" || r.oi === +S.o) && (S.l === "" || r.l === +S.l) && (S.s < 0 || r.s === S.s) &&
      toks.every((t) => r.h.includes(t)));
  }
  function sorter() {
    let s = S.sort;
    if (s === "auto") s = S.t === "k" ? "kd" : S.t === "g" ? "gd" : "md";
    const by = (f, dir) => (a, b) => { const x = f(a), y = f(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return dir * (y - x); };
    const top = (r) => Math.max(r.g ?? -1, r.k ?? -1);
    return ({
      md: by(top, 1), gd: by((r) => r.g, 1), ga: by((r) => r.g, -1), kd: by((r) => r.k, 1), ka: by((r) => r.k, -1),
      az: (a, b) => a.y.localeCompare(b.y, "uz") || a.o.localeCompare(b.o, "uz"),
      otm: (a, b) => a.o.localeCompare(b.o, "uz") || a.y.localeCompare(b.y, "uz"),
      pul: (a, b) => a.m - b.m || a.y.localeCompare(b.y, "uz")
    })[s];
  }

  function verdict(r) {
    if (S.ball == null) return "";
    if (okG(r)) return `<p class="ob-vd ok"><i class="fa-solid fa-circle-check"></i> Grantga yetadi · ${f1(S.ball - r.g)} ball zaxira</p>`;
    if (okK(r)) return `<p class="ob-vd mid"><i class="fa-solid fa-circle-check"></i> Shartnomaga yetadi${r.g != null ? ` · grantga ${f1(r.g - S.ball)} ball kam` : ""}</p>`;
    const need = Math.min(r.g ?? Infinity, r.k ?? Infinity);
    return `<p class="ob-vd no"><i class="fa-solid fa-circle-xmark"></i> Yetmaydi · yana ${f1(need - S.ball)} ball kerak</p>`;
  }
  function card(r) {
    const st = S.ball == null ? "" : okG(r) ? " is-g" : okK(r) ? " is-k" : " is-n";
    const box = (v, cls, lab, ok) => `<div class="ob-sc ${v == null ? "none" : cls}${S.ball != null && v != null && !ok ? " miss" : ""}"><small>${lab}</small><b>${v == null ? (cls === "g" ? "grant yo'q" : "—") : f1(v)}</b></div>`;
    return `<article class="ob-card${st}">
      <div class="ob-main">
        <h3>${esc(r.y)} <span class="ob-code">${esc(r.c)}</span></h3>
        <p class="ob-otm"><i class="fa-solid fa-building-columns"></i> ${esc(r.o)}</p>
        <div class="ob-tags"><span>${esc(D.s[r.s])}</span><span>${esc(D.l[r.l])}</span><span class="pul"><i class="fa-solid fa-wallet"></i> ${sum(r.m)}</span></div>
        ${verdict(r)}
      </div>
      <div class="ob-scores">${box(r.g, "g", "Grant", okG(r))}${box(r.k, "k", "Shartnoma", okK(r))}</div>
    </article>`;
  }

  function draw() {
    const base = filtered();
    const bg = base.filter((r) => r.g != null), bk = base.filter((r) => r.k != null);
    let a = S.t === "g" ? bg : S.t === "k" ? bk : base;
    if (S.fit && S.ball != null) a = a.filter((r) => (S.t === "g" ? okG(r) : S.t === "k" ? okK(r) : okG(r) || okK(r)));
    a = a.slice().sort(sorter());
    const $ = (id) => root.querySelector(id);
    $("#obCntA").textContent = thin(base.length); $("#obCntG").textContent = thin(bg.length); $("#obCntK").textContent = thin(bk.length);
    let info = `Topildi: <b>${thin(a.length)}</b> ta variant`;
    if (S.ball != null) {
      const g = base.filter(okG).length, k = base.filter((r) => !okG(r) && okK(r)).length;
      info += ` · <span class="ok">${thin(g)} grant</span> · <span class="mid">${thin(k)} faqat shartnoma</span>`;
    }
    $("#obInfo").innerHTML = info;
    $("#obList").innerHTML = a.length ? a.slice(0, S.shown).map(card).join("") : `<div class="empty"><i class="fa-solid fa-magnifying-glass"></i><p>Bu shartlar bo'yicha yo'nalish topilmadi.</p></div>`;
    $("#obMore").hidden = a.length <= S.shown;
    $("#obMore").textContent = `Yana ko'rsatish (${thin(a.length - S.shown)} ta qoldi)`;
    calc();
  }

  function calc() {
    const out = root.querySelector("#obCalc");
    if (S.ball == null) { out.innerHTML = `<span>Ballingizni kiriting — qaysi yo'nalishlarga yetishini darhol ko'rasiz.</span>`; return; }
    const g = R.filter(okG), k = R.filter((r) => okK(r) && !okG(r));
    const dirs = (x) => new Set(x.map((r) => r.c)).size;
    out.innerHTML = `<div class="ob-res g"><b>${thin(dirs(g))}</b><span>ta yo'nalishda grantga yetadi<small>${thin(g.length)} ta variant</small></span></div>
      <div class="ob-res k"><b>${thin(dirs(k))}</b><span>ta yo'nalishda faqat shartnomaga<small>${thin(k.length)} ta variant</small></span></div>`;
  }

  function shell() {
    const top = (f) => R.reduce((a, r) => (r[f] != null && (!a || r[f] > a[f]) ? r : a), null);
    const tg = top("g"), tk = top("k");
    const dirN = new Set(R.map((r) => r.c)).size;
    const opt = (arr) => arr.map((t, i) => `<option value="${i}">${esc(t)}</option>`).join("");
    root.innerHTML = `
      <div class="ob-kpis">
        <div class="stat"><b>${D.o.length}</b><span>OTM va filiallar</span></div>
        <div class="stat"><b>${thin(dirN)}</b><span>Yo'nalishlar</span></div>
        <div class="stat"><b>${f1(tg.g)}</b><span>Eng yuqori grant bali · ${esc(tg.y)}</span></div>
        <div class="stat"><b>${f1(tk.k)}</b><span>Eng yuqori shartnoma bali · ${esc(tk.y)}</span></div>
      </div>
      <div class="ob-ball">
        <label for="obBall"><i class="fa-solid fa-calculator"></i> Ballingiz qancha?</label>
        <div class="ob-ball-row">
          <input id="obBall" inputmode="decimal" autocomplete="off" placeholder="Masalan: 124,5" maxlength="6">
          <span class="ob-max">maksimal — ${MAX} ball</span>
        </div>
        <div class="ob-calc" id="obCalc"></div>
      </div>
      <div class="ob-filters">
        <label class="search"><i class="fa-solid fa-magnifying-glass"></i><input id="obQ" type="search" placeholder="Yo'nalish, shifr yoki OTM nomi..."></label>
        <select id="obO" aria-label="OTM"><option value="">Barcha OTMlar</option>${opt(D.o)}</select>
        <select id="obL" aria-label="Ta'lim tili"><option value="">Barcha tillar</option>${opt(D.l)}</select>
      </div>
      <div class="ob-row">
        <div class="chips" id="obS"><button class="chip active" data-s="-1">Barcha shakllar</button>${D.s.map((s, i) => `<button class="chip" data-s="${i}">${esc(s)}</button>`).join("")}</div>
        <label class="ob-fit"><input type="checkbox" id="obFit"> Faqat ballim yetadiganlar</label>
      </div>
      <div class="ob-row">
        <div class="tabs" id="obT">
          <button class="tab active" data-t="all">Hammasi <em id="obCntA">0</em></button>
          <button class="tab" data-t="g">Grant <em id="obCntG">0</em></button>
          <button class="tab" data-t="k">Shartnoma <em id="obCntK">0</em></button>
        </div>
        <select id="obSort" aria-label="Tartib">
          <option value="auto">Tartib: yuqori ball bo'yicha</option>
          <option value="gd">Grant bali: yuqoridan</option><option value="ga">Grant bali: pastdan</option>
          <option value="kd">Shartnoma bali: yuqoridan</option><option value="ka">Shartnoma bali: pastdan</option>
          <option value="az">Yo'nalish nomi: A–Z</option><option value="otm">OTM nomi: A–Z</option>
          <option value="pul">Kontrakt summasi: arzonidan</option>
        </select>
      </div>
      <p class="ob-info" id="obInfo"></p>
      <div class="ob-list" id="obList"></div>
      <button class="btn btn-ghost ob-more" id="obMore" hidden></button>
      <p class="ob-note"><i class="fa-solid fa-circle-info"></i> Ballar 2026-yil qabulidagi o'tish ballari (${esc(D.updated)} holatiga). Keyingi yil ballar o'zgarishi mumkin — yo'nalish tanlashda mo'ljal sifatida foydalaning. Rasmiy ma'lumot uchun DTM va OTMlarning rasmiy saytlariga murojaat qiling.</p>`;
    bind();
    draw();
  }

  function bind() {
    const $ = (id) => root.querySelector(id);
    let tm = 0;
    const later = (fn) => { clearTimeout(tm); tm = setTimeout(fn, 160); };
    $("#obBall").addEventListener("input", (e) => {
      const v = e.target.value.replace(",", ".").replace(/[^0-9.]/g, "");
      const n = parseFloat(v);
      S.ball = v && !isNaN(n) ? Math.min(n, MAX) : null;
      S.shown = PAGE; later(draw);
    });
    $("#obQ").addEventListener("input", (e) => { S.q = e.target.value; S.shown = PAGE; later(draw); });
    $("#obO").addEventListener("change", (e) => { S.o = e.target.value; S.shown = PAGE; draw(); });
    $("#obL").addEventListener("change", (e) => { S.l = e.target.value; S.shown = PAGE; draw(); });
    $("#obSort").addEventListener("change", (e) => { S.sort = e.target.value; draw(); });
    $("#obFit").addEventListener("change", (e) => { S.fit = e.target.checked; S.shown = PAGE; draw(); });
    $("#obS").addEventListener("click", (e) => {
      const b = e.target.closest(".chip"); if (!b) return;
      root.querySelectorAll("#obS .chip").forEach((x) => x.classList.toggle("active", x === b));
      S.s = +b.dataset.s; S.shown = PAGE; draw();
    });
    $("#obT").addEventListener("click", (e) => {
      const b = e.target.closest(".tab"); if (!b) return;
      root.querySelectorAll("#obT .tab").forEach((x) => x.classList.toggle("active", x === b));
      S.t = b.dataset.t; S.shown = PAGE; draw();
    });
    $("#obMore").addEventListener("click", () => { S.shown += PAGE * 2; draw(); });
  }

  function mount(el) {
    if (!el) return;
    root = el;
    if (D) { if (!el.dataset.ready) { el.dataset.ready = "1"; shell(); } return; }
    if (loading) return;
    el.innerHTML = `<div class="empty"><i class="fa-solid fa-spinner fa-spin"></i><p>Ma'lumotlar yuklanmoqda...</p></div>`;
    loading = fetch("/data/otm-ballari-2026.json?v=1").then((r) => r.json()).then((J) => {
      prep(J); el.dataset.ready = "1"; shell();
    }).catch(() => {
      loading = null;
      el.innerHTML = `<div class="empty"><i class="fa-solid fa-triangle-exclamation"></i><p>Ma'lumotlarni yuklab bo'lmadi. Sahifani yangilang.</p></div>`;
    });
  }

  window.OtmBallari = { mount };
})();
