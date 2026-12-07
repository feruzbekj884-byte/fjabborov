/* Ta'limga oid rasmiy hujjatlar: 105 ta me'yoriy-huquqiy hujjat (qidiruv, toifa, saralash).
   window.Hujjatlar.mount(el) — sahifa ochilganda chaqiriladi. */
(function () {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const IC = { qonunlar: "fa-scale-balanced", prezident: "fa-landmark-flag", hukumat: "fa-building-columns", vazirlik: "fa-file-signature" };
  const norm = (s) => String(s || "").toLowerCase().replace(/[ʼʻ’‘`´']/g, "").replace(/ş/g, "s").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ö/g, "o").replace(/\s+/g, " ");
  const ts = (d) => { const a = String(d || "").split("."); return a.length === 3 ? Date.UTC(+a[2], a[1] - 1, +a[0]) : 0; };
  const safe = (u) => (/^https?:\/\//i.test(u) ? u : "");

  let D = null, root = null, loading = null;
  const S = { k: "all", q: "", sort: "newest" };

  function links(d) {
    const out = [];
    const main = safe(d.p) || safe(d.l) || (d.g ? "https://drive.google.com/file/d/" + encodeURIComponent(d.g) + "/view" : "");
    if (main) out.push(`<a class="hj-btn pri" href="${esc(main)}" target="_blank" rel="noopener"><i class="fa-solid fa-file-pdf"></i> ${d.p || !d.l ? "PDF o'qish" : "Lex.uz'da o'qish"}</a>`);
    if (d.p && d.g) out.push(`<a class="hj-btn" href="https://drive.google.com/uc?export=download&id=${encodeURIComponent(d.g)}" target="_blank" rel="noopener"><i class="fa-solid fa-download"></i> Yuklab olish</a>`);
    if (d.pr && safe(d.pr)) out.push(`<a class="hj-btn" href="${esc(d.pr)}" target="_blank" rel="noopener"><i class="fa-solid fa-language"></i> Ruscha</a>`);
    if (d.l && d.p && safe(d.l)) out.push(`<a class="hj-btn" href="${esc(d.l)}" target="_blank" rel="noopener"><i class="fa-solid fa-link"></i> Lex.uz</a>`);
    return out.join("");
  }

  function card(d) {
    return `<article class="hj-card k-${esc(d.k)}">
      <div class="hj-top"><span class="hj-ic"><i class="fa-solid ${IC[d.k] || "fa-file-lines"}"></i></span>
        <span class="hj-badge">${esc(d.b)}</span>${d.n ? `<span class="hj-num">${esc(d.n)}</span>` : ""}</div>
      <h3>${esc(d.t)}</h3>
      ${d.ds ? `<p>${esc(d.ds)}</p>` : ""}
      <div class="hj-meta"><span><i class="fa-regular fa-calendar"></i> ${esc(d.d)}</span>${d.sz ? `<span><i class="fa-regular fa-hard-drive"></i> ${esc(d.sz)}</span>` : ""}</div>
      <div class="hj-act">${links(d)}</div>
    </article>`;
  }

  function list() {
    const q = norm(S.q).trim();
    let a = D.docs.filter((d) => (S.k === "all" || d.k === S.k) && (!q || norm(d.t + " " + d.n + " " + d.b + " " + (d.ds || "")).includes(q)));
    if (S.sort === "newest") a.sort((x, y) => ts(y.d) - ts(x.d));
    else if (S.sort === "oldest") a.sort((x, y) => ts(x.d) - ts(y.d));
    else a.sort((x, y) => x.t.localeCompare(y.t, "uz"));
    return a;
  }

  function paint() {
    const a = list();
    root.querySelector("#hjCount").textContent = a.length;
    root.querySelector("#hjGrid").innerHTML = a.length ? a.map(card).join("") : '<p class="hj-none">Hech narsa topilmadi. Qidiruv so\'zini o\'zgartiring.</p>';
    if (window.applyTranslit) window.applyTranslit();
  }

  function shell() {
    const cnt = (k) => (k === "all" ? D.docs.length : D.docs.filter((d) => d.k === k).length);
    const chips = [["all", "Barchasi"]].concat(Object.entries(D.cats)).map(([k, t]) =>
      `<button class="chip${S.k === k ? " active" : ""}" data-k="${k}">${esc(t)} <span class="hj-c">${cnt(k)}</span></button>`).join("");
    root.innerHTML = `
      <div class="hj-bar">
        <label class="hj-search"><i class="fa-solid fa-magnifying-glass"></i><input id="hjQ" type="search" placeholder="Nomi yoki raqami bo'yicha qidiring..." value="${esc(S.q)}" autocomplete="off"></label>
        <select id="hjSort" aria-label="Saralash">
          <option value="newest">Eng yangi sanadan</option><option value="oldest">Eng eski sanadan</option><option value="name">Nomi bo'yicha (A-Z)</option>
        </select>
      </div>
      <div class="hd-chips hj-chips" id="hjChips">${chips}</div>
      <p class="hj-sum"><b id="hjCount">${D.docs.length}</b> ta hujjat ko'rsatilmoqda · Manba: <a href="https://umamatov.uz/hujjatlar" target="_blank" rel="noopener">umamatov.uz</a>, rasmiy nusxalar <a href="https://lex.uz" target="_blank" rel="noopener">lex.uz</a> va <a href="https://xalqtaliminfo.uz" target="_blank" rel="noopener">xalqtaliminfo.uz</a> saytlarida joylashgan</p>
      <div class="hj-grid" id="hjGrid"></div>`;
    root.querySelector("#hjSort").value = S.sort;
    root.querySelector("#hjQ").addEventListener("input", (e) => { S.q = e.target.value; paint(); });
    root.querySelector("#hjSort").addEventListener("change", (e) => { S.sort = e.target.value; paint(); });
    root.querySelector("#hjChips").addEventListener("click", (e) => {
      const c = e.target.closest(".chip");
      if (!c) return;
      S.k = c.dataset.k;
      root.querySelectorAll("#hjChips .chip").forEach((x) => x.classList.toggle("active", x === c));
      paint();
    });
    paint();
  }

  function mount(el) {
    root = el;
    if (D) { if (!root.firstChild) shell(); return; }
    root.innerHTML = '<p class="hj-none">Yuklanmoqda…</p>';
    loading = loading || fetch("/data/hujjatlar.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
    loading.then((j) => { D = j; shell(); }).catch(() => { loading = null; root.innerHTML = '<p class="hj-none">Hujjatlar ro\'yxatini yuklab bo\'lmadi. Sahifani yangilang.</p>'; });
  }
  window.Hujjatlar = { mount, count: () => (D ? D.docs.length : 105) };
})();
