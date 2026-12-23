/* Asosiy fan olimpiadasi II (tuman, shahar) bosqichi natijalari: barcha tumanlar kesimida tahlil.
   window.TumanBosqich.mount(el, { district }) — sahifa ochilganda chaqiriladi. */
(function () {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const f = (x, n = 1) => (x == null || !isFinite(x) ? "—" : Number(x).toFixed(n).replace(".", ","));
  const pc = (x, n = 1) => (x == null ? "—" : f(x * 100, n) + "%");
  const fm = (n) => (n == null ? "—" : String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0"));
  const norm = (s) => String(s || "").toLowerCase().replace(/ş/g, "s").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ö/g, "o").replace(/[^a-z]/g, "");
  const sq = (s) => String(s || "").toLowerCase().replace(/[‘’'`ʻʼ]/g, "").replace(/\s+/g, " ").trim();
  const dateUz = (s) => { const m = String(s || "").split("-"); const M = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"]; return m.length === 3 ? `${+m[2]}-${M[m[1] - 1]} ${m[0]}` : esc(s); };
  const SHORT = { "Ona tili va adabiyoti": "Ona tili", "Davlat va huquq asoslari": "Huquq", "O‘zbek tili": "O‘zbek tili", "Matematika": "Matem.", "Informatika": "Inform.", "Geografiya": "Geogr.", "Biologiya": "Biolog." };
  const sh = (n) => SHORT[n] || n;
  const TABS = [
    ["umumiy", "Umumiy", "fa-gauge-high"], ["tuman", "Tumanlar", "fa-map-location-dot"], ["fan", "Fanlar", "fa-book-open"],
    ["matrix", "Tuman × fan", "fa-table-cells"], ["muassasa", "Muassasalar", "fa-school"], ["past", "Past natijalar", "fa-triangle-exclamation"], ["xulosa", "Xulosa", "fa-lightbulb"]
  ];

  let D = null, root = null, MEN = "", loading = null;
  const S = { tab: "umumiy", sort: "avg", mx: "avg", q: "", dist: "", all: false, lim: 40, msort: "avg" };
  const isMe = (d) => !!MEN && norm(d.name).includes(MEN);

  const load = async () => {
    const r = await fetch("/data/olimpiada-tuman-bosqichi.json", { cache: "no-cache" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  };

  /* ---------- Kichik vositalar ---------- */
  const bar = (v, max, cls = "") => `<span class="tb-bar ${cls}"><i style="width:${Math.max(2, Math.min(100, (v / max) * 100))}%"></i></span>`;
  // Viloyat o'rtachasiga nisbatan rang (qizil — past, yashil — yuqori)
  const heat = (v, ref, span) => {
    if (v == null) return "";
    const t = Math.max(-1, Math.min(1, (v - ref) / span));
    const hue = t >= 0 ? 145 : 5, a = Math.abs(t) * 0.42 + 0.04;
    return `style="background:hsla(${hue},70%,45%,${a.toFixed(2)})"`;
  };
  const rankOf = (arr, d, key, desc = true) => 1 + arr.filter((x) => (desc ? x[key] > d[key] : x[key] < d[key])).length;
  const meRow = () => D.districts.find(isMe);

  /* ---------- Bo'limlar ---------- */
  function viewUmumiy() {
    const o = D.overall, x = D.extra, ds = D.distribution;
    const mx = Math.max(...ds.map((r) => r.n));
    const me = meRow();
    const meCard = me ? (() => {
      const rk = rankOf(D.districts, me, "avg"), rp = rankOf(D.districts, me, "prizeShare");
      return `<div class="tb-me"><span class="tb-tag"><i class="fa-solid fa-location-dot"></i> ${esc(me.name)}</span>
        <div class="tb-me-g">
          <div><small>O'rtacha ball</small><b>${f(me.avg, 2)}</b><em>${rk}-o'rin / ${D.districts.length}</em></div>
          <div><small>Sovrindorlar ulushi</small><b>${pc(me.prizeShare)}</b><em>${rp}-o'rin · ${me.prizes} nafar</em></div>
          <div><small>Ishtirokchilar</small><b>${fm(me.n)}</b><em>9-sinf ${me.g9} · 10-sinf ${me.g10} · 11-sinf ${me.g11}</em></div>
          <div><small>Sovrindorli muassasalar</small><b>${me.schPrize} / ${me.sch}</b><em>sovrindori yo'q: ${me.schNone} ta</em></div>
        </div></div>`;
    })() : "";
    return `${meCard}
      <div class="stats tb-stats">
        <div class="stat"><b>${fm(o.n)}</b><span>Ishtirokchi · 9-sinf ${fm(o.g9)}, 10-sinf ${fm(o.g10)}, 11-sinf ${fm(o.g11)}</span></div>
        <div class="stat gold"><b>${fm(o.prizes)}</b><span>Sovrindor (${pc(o.prizeShare)}) · 1-o'rin ${o.p1}, 2-o'rin ${o.p2}, 3-o'rin ${o.p3}</span></div>
        <div class="stat"><b>${f(o.avg, 1)}</b><span>O'rtacha ball (50 balldan) · maksimal ballning ${pc(o.avgPct)}</span></div>
        <div class="stat"><b>${o.full}</b><span>nafari maksimal 50 ball oldi</span></div>
        <div class="stat"><b>${o.schools}</b><span>Ta'lim muassasasi ishtirok etdi, ${o.schoolsWithPrize} tasida sovrindor bor</span></div>
        <div class="stat warn"><b>${o.low5}</b><span>nafari 5 ballgacha oldi · juda past natija: ${o.veryLow} nafar</span></div>
      </div>
      <div class="tb-grid">
        <section class="tb-card">
          <h3><i class="fa-solid fa-chart-column"></i> Ball bo'yicha taqsimot</h3>
          <p class="tb-sub">Ishtirokchilar to'plagan ballar (50 balldan) bo'yicha qanday joylashgan</p>
          <div class="tb-hist">${ds.map((r) => `<div class="tb-col" title="${esc(r.range)} ball: ${fm(r.n)} nafar"><b>${fm(r.n)}</b><i style="height:${(r.n / mx) * 100}%"></i><span>${esc(r.range)}</span><small>${pc(r.share, 1)}</small></div>`).join("")}</div>
          <div class="tb-chips">
            <span><b>${f(x.median, 1)}</b> mediana: yarmi shu baldan kam oldi</span>
            <span><b>${fm(x.over25)}</b> (${pc(x.over25Share)}) 25 balldan yuqori</span>
            <span><b>${fm(x.over40)}</b> (${pc(x.over40Share)}) 40 balldan yuqori</span>
            <span class="bad"><b>${fm(x.under10)}</b> (${pc(x.under10Share)}) 10 ballgacha</span>
          </div>
        </section>
        <section class="tb-card">
          <h3><i class="fa-solid fa-layer-group"></i> Topshiriqlarni yechish darajasi</h3>
          <p class="tb-sub">Har bir darajada 10 tadan test: o'quvchilar o'rtacha nechta testni to'g'ri yechgan</p>
          ${[["Oson (0,9 ball)", o.easy, "ok"], ["O'rta (1,5 ball)", o.mid, ""], ["Qiyin (2,6 ball)", o.hard, "bad"]].map(([l, v, c]) => `<div class="tb-row"><span>${l}</span>${bar(v, 0.6, c)}<b>${pc(v)}</b></div>`).join("")}
          <div class="tb-kv">
            <div><small>Eng yuqori o'rtacha ball (fan)</small><b>${esc(o.topSubject)} · ${f(o.topSubjectAvg, 1)}</b></div>
            <div><small>Eng past o'rtacha ball (fan)</small><b>${esc(o.lowSubject)} · ${f(o.lowSubjectAvg, 1)}</b></div>
            <div><small>Eng yuqori o'rtacha ball (tuman)</small><b>${esc(o.topDistrict)} · ${f(o.topDistrictAvg, 1)}</b></div>
            <div><small>Eng past o'rtacha ball (tuman)</small><b>${esc(o.lowDistrict)} · ${f(o.lowDistrictAvg, 1)}</b></div>
          </div>
        </section>
      </div>`;
  }

  function viewTuman() {
    const o = D.overall;
    const key = { avg: (d) => d.avg, prize: (d) => d.prizeShare, n: (d) => d.n, prizes: (d) => d.prizes }[S.sort];
    const list = D.districts.slice().sort((a, b) => key(b) - key(a));
    const mx = Math.max(...D.districts.map((d) => d.avg));
    return `<div class="tb-tool"><label>Saralash: <select id="tbSort">
        <option value="avg"${S.sort === "avg" ? " selected" : ""}>O'rtacha ball bo'yicha</option>
        <option value="prize"${S.sort === "prize" ? " selected" : ""}>Sovrindorlar ulushi bo'yicha</option>
        <option value="prizes"${S.sort === "prizes" ? " selected" : ""}>Sovrindorlar soni bo'yicha</option>
        <option value="n"${S.sort === "n" ? " selected" : ""}>Ishtirokchilar soni bo'yicha</option></select></label></div>
      <div class="table-wrap"><table class="tb-tbl"><thead><tr><th>№</th><th>Tuman (shahar)</th><th class="num">Ishtirokchi</th><th class="num">9-sinf</th><th class="num">10-sinf</th><th class="num">11-sinf</th>
        <th class="num">1 / 2 / 3-o'rin</th><th class="num">Sovrindor</th><th class="num">Ulushi</th><th>O'rtacha ball</th><th class="num">9-sinf ball</th><th class="num">10-sinf ball</th><th class="num">11-sinf ball</th></tr></thead><tbody>
        ${list.map((d, i) => `<tr class="${isMe(d) ? "me" : ""}"><td>${i + 1}</td><td><b>${esc(d.name)}</b>${isMe(d) ? ' <span class="tb-tag sm">Sizning tuman</span>' : ""}</td>
          <td class="num">${fm(d.n)}</td><td class="num">${fm(d.g9)}</td><td class="num">${fm(d.g10)}</td><td class="num">${fm(d.g11)}</td>
          <td class="num">${d.p1} / ${d.p2} / ${d.p3}</td><td class="num"><b>${d.prizes}</b></td><td class="num">${pc(d.prizeShare)}</td>
          <td class="avg"><div>${bar(d.avg, mx * 1.05)}<b>${f(d.avg, 2)}</b></div></td>
          <td class="num" ${heat(d.a9, o.a9, 2)}>${f(d.a9, 2)}</td><td class="num" ${heat(d.a10, o.a10, 2)}>${f(d.a10, 2)}</td><td class="num" ${heat(d.a11, o.a11, 2)}>${f(d.a11, 2)}</td></tr>`).join("")}
        <tr class="tot"><td></td><td><b>Viloyat</b></td><td class="num"><b>${fm(o.n)}</b></td><td class="num">${fm(o.g9)}</td><td class="num">${fm(o.g10)}</td><td class="num">${fm(o.g11)}</td>
          <td class="num">${o.p1} / ${o.p2} / ${o.p3}</td><td class="num"><b>${fm(o.prizes)}</b></td><td class="num">${pc(o.prizeShare)}</td><td class="avg"><div><b>${f(o.avg, 2)}</b></div></td>
          <td class="num">${f(o.a9, 2)}</td><td class="num">${f(o.a10, 2)}</td><td class="num">${f(o.a11, 2)}</td></tr>
      </tbody></table></div>
      <p class="note"><i class="fa-solid fa-circle-info"></i> Sinflar bo'yicha ball ustunlarida yashil — viloyat o'rtachasidan yuqori, qizil — past. O'rtacha ball 50 balldan hisoblangan.</p>`;
  }

  function viewFan() {
    const o = D.overall;
    const list = D.subjects.slice().sort((a, b) => (S.sort === "n" ? b.n - a.n : b.avg - a.avg));
    const mx = Math.max(...list.map((s) => s.avg));
    return `<div class="tb-tool"><label>Saralash: <select id="tbSort">
        <option value="avg"${S.sort !== "n" ? " selected" : ""}>O'rtacha ball bo'yicha</option><option value="n"${S.sort === "n" ? " selected" : ""}>Ishtirokchilar soni bo'yicha</option></select></label></div>
      <div class="table-wrap"><table class="tb-tbl"><thead><tr><th>№</th><th>Fan</th><th class="num">Ishtirokchi</th><th>O'rtacha ball</th><th class="num">9-sinf</th><th class="num">10-sinf</th><th class="num">11-sinf</th>
        <th class="num">1-o'rin o'rtachasi</th><th class="num">Oson</th><th class="num">O'rta</th><th class="num">Qiyin</th><th class="num">≤ 5 ball</th></tr></thead><tbody>
        ${list.map((s, i) => `<tr><td>${i + 1}</td><td><b>${esc(s.name)}</b></td><td class="num">${fm(s.n)}</td><td class="avg"><div>${bar(s.avg, mx * 1.05, s.avg < o.avg ? "bad" : "ok")}<b>${f(s.avg, 2)}</b></div></td>
          <td class="num" ${heat(s.a9, o.a9, 6)}>${f(s.a9, 1)}</td><td class="num" ${heat(s.a10, o.a10, 6)}>${f(s.a10, 1)}</td><td class="num" ${heat(s.a11, o.a11, 6)}>${f(s.a11, 1)}</td>
          <td class="num">${f(s.winAvg, 1)}</td><td class="num">${pc(s.easy, 0)}</td><td class="num">${pc(s.mid, 0)}</td><td class="num">${pc(s.hard, 0)}</td><td class="num">${s.low ?? "—"}</td></tr>`).join("")}
        <tr class="tot"><td></td><td><b>Viloyat</b></td><td class="num"><b>${fm(o.n)}</b></td><td class="avg"><div><b>${f(o.avg, 2)}</b></div></td><td class="num">${f(o.a9, 1)}</td><td class="num">${f(o.a10, 1)}</td><td class="num">${f(o.a11, 1)}</td>
          <td class="num"></td><td class="num">${pc(o.easy, 0)}</td><td class="num">${pc(o.mid, 0)}</td><td class="num">${pc(o.hard, 0)}</td><td class="num">${o.low5}</td></tr>
      </tbody></table></div>
      <p class="note"><i class="fa-solid fa-circle-info"></i> Oson / o'rta / qiyin — shu darajadagi topshiriqlarni yechish darajasi. «≤ 5 ball» — maksimal ballning 10% igacha natija ko'rsatgan o'quvchilar soni. «1-o'rin o'rtachasi» — 1-o'rin g'oliblarining o'rtacha bali.</p>`;
  }

  function viewMatrix() {
    const subs = D.subjects.map((s) => s.name).filter((n) => D.districts.some((d) => (S.mx === "avg" ? d.subj : d.win)[n] != null));
    const get = (d, n) => (S.mx === "avg" ? d.subj : d.win)[n];
    const refs = S.mx === "avg" ? Object.fromEntries(D.subjects.map((s) => [s.name, s.avg])) : (D.winRegion || {});
    return `<div class="tabs small tb-sub-tabs"><button class="tab ${S.mx === "avg" ? "active" : ""}" data-mx="avg">O'rtacha ball</button><button class="tab ${S.mx === "win" ? "active" : ""}" data-mx="win">1-o'rin g'oliblarining o'rtacha bali</button></div>
      <p class="tb-sub">${S.mx === "avg" ? "Tuman (shahar)lar kesimida fanlar bo'yicha o'rtacha ball (50 balldan)." : "Har bir tuman/fan/sinfda 1-o'rin egallagan g'oliblarning o'rtacha bali (50 balldan)."} Yashil — viloyat o'rtachasidan yuqori, qizil — past.</p>
      <div class="table-wrap"><table class="tb-tbl tb-mx"><thead><tr><th>Tuman (shahar)</th>${subs.map((n) => `<th class="num" title="${esc(n)}">${esc(sh(n))}</th>`).join("")}${S.mx === "win" ? '<th class="num">Barcha</th>' : ""}</tr></thead><tbody>
        ${D.districts.map((d) => `<tr class="${isMe(d) ? "me" : ""}"><td><b>${esc(d.short || d.name)}</b></td>${subs.map((n) => { const v = get(d, n); return `<td class="num" ${heat(v, refs[n], S.mx === "avg" ? 5 : 12)}>${f(v, 1)}</td>`; }).join("")}${S.mx === "win" ? `<td class="num"><b>${f(d.win["Barcha fanlar"], 1)}</b></td>` : ""}</tr>`).join("")}
        <tr class="tot"><td><b>Viloyat</b></td>${subs.map((n) => `<td class="num"><b>${f(refs[n], 1)}</b></td>`).join("")}${S.mx === "win" ? `<td class="num"><b>${f((D.winRegion || {})["Barcha fanlar"], 1)}</b></td>` : ""}</tr>
      </tbody></table></div>`;
  }

  function viewMuassasa() {
    const q = sq(S.q);
    let list = D.institutions.filter((r) => (S.all || r.n >= D.minN) && (!S.dist || r.district === S.dist) && (!q || sq(r.name).includes(q)));
    const key = { avg: (r) => r.avg, prizes: (r) => r.prizes, n: (r) => r.n }[S.msort];
    list = list.sort((a, b) => key(b) - key(a) || b.avg - a.avg);
    const shown = list.slice(0, S.lim);
    const dists = [...new Set(D.institutions.map((r) => r.district))].sort();
    const li = (a, cls) => `<ol class="tb-ol">${a.map((r) => `<li><span>${esc(r.name)}</span><b class="${cls}">${f(r.avg, 1)}</b></li>`).join("")}</ol>`;
    return `<div class="tb-grid">
        <section class="tb-card"><h3><i class="fa-solid fa-arrow-up-wide-short" style="color:#16a34a"></i> O'rtacha ball bo'yicha TOP-20</h3><p class="tb-sub">${D.minN} va undan ortiq ishtirokchisi bor muassasalar (qavsda — ishtirokchilar soni)</p>${li(D.top20, "ok")}</section>
        <section class="tb-card"><h3><i class="fa-solid fa-arrow-down-short-wide" style="color:#dc2626"></i> Eng past 20 ta muassasa</h3><p class="tb-sub">${D.minN} va undan ortiq ishtirokchisi bor muassasalar</p>${li(D.bottom20, "bad")}</section>
      </div>
      <section class="tb-card"><h3><i class="fa-solid fa-trophy" style="color:#d97706"></i> Eng ko'p sovrindor bergan 15 ta muassasa</h3>
        <div class="tb-prz">${D.top15Prizes.map((r, i) => `<div class="tb-row"><span><em>${i + 1}</em> ${esc(r.name)}</span>${bar(r.prizes, D.top15Prizes[0].prizes, "gold")}<b>${r.prizes}</b></div>`).join("")}</div>
        <p class="note">Ishtirok etgan ${D.overall.schools} ta muassasadan ${D.overall.schools - D.overall.schoolsWithPrize} tasi (${pc((D.overall.schools - D.overall.schoolsWithPrize) / D.overall.schools)}) birorta ham sovrindor bera olmadi.</p></section>
      <h3 class="tb-h">Barcha muassasalar bo'yicha qidiruv</h3>
      <div class="tb-tool">
        <input id="tbQ" type="search" placeholder="Muassasa nomini qidiring (masalan: 12-maktab, IM)..." value="${esc(S.q)}">
        <select id="tbDist"><option value="">Barcha tumanlar</option>${dists.map((d) => `<option${d === S.dist ? " selected" : ""}>${esc(d)}</option>`).join("")}</select>
        <select id="tbMs"><option value="avg"${S.msort === "avg" ? " selected" : ""}>O'rtacha ball</option><option value="prizes"${S.msort === "prizes" ? " selected" : ""}>Sovrindorlar soni</option><option value="n"${S.msort === "n" ? " selected" : ""}>Ishtirokchilar soni</option></select>
        <label class="tb-chk"><input id="tbAll" type="checkbox"${S.all ? " checked" : ""}> ${D.minN} dan kam ishtirokchilarni ham ko'rsatish</label>
      </div>
      <div class="table-wrap"><table class="tb-tbl"><thead><tr><th>№</th><th>Ta'lim muassasasi</th><th>Tuman</th><th class="num">Ishtirokchi</th><th class="num">O'rtacha ball</th><th class="num">Sovrindor</th></tr></thead><tbody>
        ${shown.map((r, i) => `<tr class="${MEN && norm(r.district).includes(MEN) ? "me" : ""}"><td>${i + 1}</td><td>${esc(r.name)}</td><td>${esc(r.district)}</td><td class="num">${r.n}</td><td class="num"><b>${f(r.avg, 2)}</b></td><td class="num">${r.prizes || "—"}</td></tr>`).join("") || `<tr><td colspan="6" class="none">Hech narsa topilmadi</td></tr>`}
      </tbody></table></div>
      <p class="note">Topildi: <b>${fm(list.length)}</b> ta muassasa${list.length > shown.length ? ` · <button class="tb-more" id="tbMore">Yana ${Math.min(40, list.length - shown.length)} tasini ko'rsatish</button>` : ""}</p>`;
  }

  function viewPast() {
    const o = D.overall, nonSubs = Object.keys(D.nonParticipation || {}).filter((k) => k !== "Jami");
    const tot = (k) => D.districts.reduce((a, d) => a + (d[k] || 0), 0);
    return `<div class="stats tb-stats">
        <div class="stat warn"><b>${o.low5}</b><span>5 ballgacha (maksimal ballning 10% igacha) natija ko'rsatgan o'quvchi · ${pc(o.low5 / o.n)}</span></div>
        <div class="stat warn"><b>${tot("low0")}</b><span>0 ball olgan o'quvchi</span></div>
        <div class="stat warn"><b>${o.veryLow}</b><span>juda past natija: 0 ball yoki faqat 1–2 ta oson / 1 ta o'rta testni yechgan</span></div>
        <div class="stat"><b>${fm((D.nonParticipation || {}).Jami)}</b><span>fanlardan o'quvchi qatnashtirmagan holatlar (maktab × sinf)</span></div>
      </div>
      <h3 class="tb-h">5 ballgacha natija ko'rsatgan o'quvchilar — tumanlar kesimida</h3>
      <div class="table-wrap"><table class="tb-tbl"><thead><tr><th>Tuman (shahar)</th><th class="num">0 ball</th><th class="num">0–2,5 ball</th><th class="num">2,5–5 ball</th><th class="num">Jami (≤5)</th><th class="num">Ishtirokchi</th><th class="num">Ulushi</th><th class="num">Juda past natija</th></tr></thead><tbody>
        ${D.districts.map((d) => `<tr class="${isMe(d) ? "me" : ""}"><td><b>${esc(d.name)}</b></td><td class="num">${d.low0}</td><td class="num">${d.low25}</td><td class="num">${d.low5}</td><td class="num"><b>${d.lowTot}</b></td><td class="num">${fm(d.n)}</td><td class="num" ${heat(-(d.lowShare - o.low5 / o.n), 0, 0.006)}>${pc(d.lowShare)}</td><td class="num">${d.vlow || "—"}</td></tr>`).join("")}
        <tr class="tot"><td><b>Viloyat</b></td><td class="num">${tot("low0")}</td><td class="num">${tot("low25")}</td><td class="num">${tot("low5")}</td><td class="num"><b>${o.low5}</b></td><td class="num">${fm(o.n)}</td><td class="num">${pc(o.low5 / o.n)}</td><td class="num">${o.veryLow}</td></tr>
      </tbody></table></div>
      <h3 class="tb-h">Fanlar kesimida (≤ 5 ball)</h3>
      <div class="tb-prz">${D.lowSubjects.filter((s) => s.tot).sort((a, b) => b.tot - a.tot).map((s) => `<div class="tb-row"><span>${esc(s.name)}</span>${bar(s.tot, Math.max(...D.lowSubjects.map((x) => x.tot || 0)), "bad")}<b>${s.tot}</b></div>`).join("")}</div>
      <h3 class="tb-h">Fanlardan o'quvchi qatnashtirmagan maktablar</h3>
      <p class="tb-sub">Har bir son — shu fandan 9, 10 yoki 11-sinfdan birorta ham o'quvchi qatnashmagan holatlar soni (bitta maktab 3 tagacha holat beradi).</p>
      <div class="table-wrap"><table class="tb-tbl tb-mx"><thead><tr><th>Tuman (shahar)</th>${nonSubs.map((n) => `<th class="num" title="${esc(n)}">${esc(sh(n))}</th>`).join("")}<th class="num">Jami</th></tr></thead><tbody>
        ${D.districts.map((d) => `<tr class="${isMe(d) ? "me" : ""}"><td><b>${esc(d.short || d.name)}</b></td>${nonSubs.map((n) => `<td class="num">${d.non[n] ?? "—"}</td>`).join("")}<td class="num"><b>${d.non.Jami ?? "—"}</b></td></tr>`).join("")}
        <tr class="tot"><td><b>Viloyat</b></td>${nonSubs.map((n) => `<td class="num"><b>${D.nonParticipation[n]}</b></td>`).join("")}<td class="num"><b>${D.nonParticipation.Jami}</b></td></tr>
      </tbody></table></div>
      <h3 class="tb-h">Oxirgi 7 yilda tuman bosqichida faxrli o'rin egallamagan maktablar</h3>
      <div class="tb-nopr">${D.noPrize7y.map((r) => `<span><i class="fa-solid fa-school"></i> ${esc(r.district)} · ${esc(r.school)}</span>`).join("")}</div>
      <p class="note"><i class="fa-solid fa-circle-info"></i> Bu yil quyidagi ${D.noPrizeRemoved.length} ta maktab natijalari bo'yicha shu ro'yxatdan chiqdi: ${D.noPrizeRemoved.map(esc).join("; ")}.</p>`;
  }

  function viewXulosa() {
    const o = D.overall, ds = D.districts.slice().sort((a, b) => b.avg - a.avg);
    const byPrize = D.districts.slice().sort((a, b) => b.prizeShare - a.prizeShare);
    const sb = D.subjects.slice().sort((a, b) => b.avg - a.avg);
    const hard = D.subjects.slice().sort((a, b) => a.hard - b.hard)[0];
    const me = meRow();
    const items = [
      ["fa-users", "#0068e0", "Qamrov", `${fm(o.n)} nafar o'quvchi (9-sinf ${fm(o.g9)}, 10-sinf ${fm(o.g10)}, 11-sinf ${fm(o.g11)}) ${o.schools} ta ta'lim muassasasidan ishtirok etdi; ${fm(o.prizes)} nafari (${pc(o.prizeShare)}) sovrindor bo'ldi.`],
      ["fa-chart-line", "#16a34a", "O'rtacha natija", `Viloyat bo'yicha o'rtacha ball ${f(o.avg, 2)} (maksimal ballning ${pc(o.avgPct)}). Ishtirokchilarning yarmi ${f(D.extra.median, 1)} baldan kam oldi; 25 balldan yuqori — ${pc(D.extra.over25Share)}, 40 balldan yuqori — ${pc(D.extra.over40Share)}.`],
      ["fa-map-location-dot", "#7c3aed", "Tumanlar", `Eng yuqori o'rtacha ball: ${ds[0].name} (${f(ds[0].avg, 2)}) va ${ds[1].name} (${f(ds[1].avg, 2)}); eng past: ${ds[ds.length - 1].name} (${f(ds[ds.length - 1].avg, 2)}). Sovrindorlar ulushi bo'yicha yetakchi: ${byPrize[0].name} (${pc(byPrize[0].prizeShare)}), ${byPrize[1].name} (${pc(byPrize[1].prizeShare)}).`],
      ["fa-book-open", "#ea580c", "Fanlar", `${sb[0].name} (${f(sb[0].avg, 1)}), ${sb[1].name} (${f(sb[1].avg, 1)}) va ${sb[2].name} (${f(sb[2].avg, 1)}) fanlarida natija yuqori; ${sb[sb.length - 1].name} (${f(sb[sb.length - 1].avg, 1)}) va ${sb[sb.length - 2].name} (${f(sb[sb.length - 2].avg, 1)}) fanlarida eng past.`],
      ["fa-layer-group", "#0891b2", "Topshiriq qiyinligi", `Oson topshiriqlar ${pc(o.easy)}, o'rta ${pc(o.mid)}, qiyin ${pc(o.hard)} darajada yechilgan. Eng past qiyin topshiriq yechish darajasi: ${hard.name} (${pc(hard.hard)}).`],
      ["fa-triangle-exclamation", "#dc2626", "Diqqat talab qiladigan holatlar", `${o.low5} nafar o'quvchi 5 ballgacha oldi (${o.veryLow} nafari juda past natija). ${o.schools - o.schoolsWithPrize} ta muassasa (${pc((o.schools - o.schoolsWithPrize) / o.schools)}) sovrindor bera olmadi; fanlardan o'quvchi qatnashtirmagan holatlar — ${fm(D.nonParticipation.Jami)} ta.`]
    ];
    if (me) items.splice(3, 0, ["fa-location-dot", "#d97706", me.name, `O'rtacha ball ${f(me.avg, 2)} (${rankOf(D.districts, me, "avg")}-o'rin), sovrindorlar ulushi ${pc(me.prizeShare)} (${rankOf(D.districts, me, "prizeShare")}-o'rin), ${me.prizes} nafar sovrindor: 1-o'rin ${me.p1}, 2-o'rin ${me.p2}, 3-o'rin ${me.p3}. ${me.sch} ta muassasadan ${me.schPrize} tasida sovrindor bor.`]);
    return `<ul class="tb-concl">${items.map(([ic, c, t, s]) => `<li style="--c:${c}"><i class="fa-solid ${ic}"></i><div><b>${esc(t)}</b><span>${s}</span></div></li>`).join("")}</ul>
      <p class="note"><i class="fa-solid fa-circle-info"></i> Manba: Xorazm viloyati maktabgacha va maktab ta'limi boshqarmasining 2026–2027 o'quv yili asosiy fan olimpiadasi II (tuman, shahar) bosqichi natijalari tahlili. Barcha ballar 50 balldan (10 ta oson — 0,9; 10 ta o'rta — 1,5; 10 ta qiyin — 2,6 ball). Sovrindor — 1–3-o'rin egalari. Ma'lumot yangilangan: ${dateUz(D.updated)}.</p>`;
  }

  const VIEWS = { umumiy: viewUmumiy, tuman: viewTuman, fan: viewFan, matrix: viewMatrix, muassasa: viewMuassasa, past: viewPast, xulosa: viewXulosa };

  function draw(keepFocus) {
    const o = D.overall;
    root.innerHTML = `<div class="tabs tb-tabs">${TABS.map(([id, t, ic]) => `<button class="tab ${id === S.tab ? "active" : ""}" data-tab="${id}"><i class="fa-solid ${ic}"></i> ${t}</button>`).join("")}</div>
      <div class="tb-body">${VIEWS[S.tab]()}</div>`;
    if (keepFocus) { const el = root.querySelector(keepFocus); if (el) { el.focus(); const v = el.value; el.value = ""; el.value = v; } }
  }

  function bind() {
    root.addEventListener("click", (e) => {
      const t = e.target.closest("[data-tab]");
      if (t) { S.tab = t.dataset.tab; S.sort = S.tab === "fan" ? "avg" : S.sort; draw(); return; }
      const m = e.target.closest("[data-mx]");
      if (m) { S.mx = m.dataset.mx; draw(); return; }
      if (e.target.closest("#tbMore")) { S.lim += 40; draw(); }
    });
    root.addEventListener("input", (e) => {
      if (e.target.id === "tbQ") { S.q = e.target.value; S.lim = 40; draw("#tbQ"); }
    });
    root.addEventListener("change", (e) => {
      const id = e.target.id;
      if (id === "tbSort") { S.sort = e.target.value; draw(); }
      else if (id === "tbDist") { S.dist = e.target.value; S.lim = 40; draw(); }
      else if (id === "tbMs") { S.msort = e.target.value; draw(); }
      else if (id === "tbAll") { S.all = e.target.checked; S.lim = 40; draw(); }
    });
  }

  window.TumanBosqich = {
    async mount(el, opts = {}) {
      MEN = norm(opts.district || "");
      if (root === el && D) return;
      root = el;
      root.innerHTML = `<p class="note"><i class="fa-solid fa-spinner fa-spin"></i> Natijalar yuklanmoqda...</p>`;
      try {
        D = await (loading || (loading = load()));
        if (!root.dataset.bound) { bind(); root.dataset.bound = "1"; }
        draw();
      } catch (e) {
        console.error(e);
        root.innerHTML = `<p class="note">Natijalarni yuklab bo'lmadi. Sahifani yangilang.</p>`;
        loading = null;
      }
    }
  };
})();
