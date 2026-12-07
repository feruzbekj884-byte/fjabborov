/* Hududiy bosqich natijalari: barcha tumanlar kesimida tahlil.
   window.Hududiy.mount(el, { district }) — sahifa ochilganda chaqiriladi. */
(function () {
  const FANS = ["Matematika", "Fizika", "Kimyo", "Biologiya", "Informatika", "Tarix", "Geografiya", "Ona tili", "Rus tili", "Ingliz tili", "Huquq", "Nemis tili", "Fransuz tili", "Özbek tili"];
  const FIC = { Matematika: "fa-square-root-variable", Fizika: "fa-atom", Kimyo: "fa-flask", Biologiya: "fa-dna", Informatika: "fa-laptop-code", Tarix: "fa-landmark", Geografiya: "fa-earth-asia", "Ona tili": "fa-book", "Rus tili": "fa-language", "Ingliz tili": "fa-language", Huquq: "fa-scale-balanced", "Nemis tili": "fa-language", "Fransuz tili": "fa-language", "Özbek tili": "fa-book-open" };
  const MON = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const f1 = (x) => (x == null || !isFinite(x) ? "—" : String(Math.round(x * 10) / 10).replace(".", ","));
  const pc = (x) => f1(x) + "%";
  const dt = (s) => { const a = String(s || "").split("-"); return a.length === 3 ? `${+a[2]}-${MON[a[1] - 1]}` : esc(s); };
  const norm = (s) => String(s || "").toLowerCase().replace(/ş/g, "s").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ö/g, "o").replace(/[^a-z]/g, "");
  const school = (r) => (/^\d+$/.test(String(r[3])) ? r[3] + "-maktab" : r[3] || "");
  const shortT = (t) => String(t || "").replace(/ tumani$/, "").replace(/ şahri$/, " sh.");
  const medal = (rk) => (rk <= 3 ? `<span class="hd-med m${rk}">${rk}</span>` : `<span class="hd-rk">${rk}</span>`);
  const sign = (x, u = "") => `<b class="${x > 0 ? "up" : x < 0 ? "dn" : ""}">${x > 0 ? "+" : x < 0 ? "−" : ""}${f1(Math.abs(x))}${u}</b>`;

  let D = null, R = [], T = [], ME = "", MEN = "", root = null, LAST = "";
  const NEW = '<em class="hd-new">YANGI</em>';
  const isNew = (b) => !!LAST && b.sana === LAST;
  const S = { tab: "fs", fan: "", sinf: 0, q: "", tuman: "", mode: "med", ck: "", svT: "" };
  const isMe = (r) => !!MEN && norm(r[2]).includes(MEN);
  const meName = () => (T.find((t) => t.me) || {}).name || ME;

  /* ---------- Ma'lumotni tayyorlash ---------- */
  function prep() {
    R = D.results.map((b) => {
      const rows = b.rows.map((r) => { const x = r.slice(); x.rk = 0; return x; });
      // Rasmiy o'rin (r[7]) bo'lsa — shu tartib, aks holda ball bo'yicha
      const official = rows.some((r) => typeof r[7] === "number");
      const part = rows.filter((r) => !r[6] && r[5] != null).sort((a, c) => (official ? (a[7] || 999) - (c[7] || 999) : 0) || c[5] - a[5]);
      let rank = 0, prev = null;
      part.forEach((r, i) => { if (official && typeof r[7] === "number") { r.rk = r[7]; return; } if (r[5] !== prev) { rank = i + 1; prev = r[5]; } r.rk = rank; });
      const np = rows.filter((r) => r[6] || r[5] == null);
      const n = part.length;
      return {
        fan: b.fan, sinf: +b.sinf, sana: b.sana, cols: b.cols || ["Test", "Yozma ish"], max: b.max, note: b.note, holat: b.holat,
        ust: b.ustoz || {}, part, np, n, prize: b.holat !== "Test natijasi",
        avg: n ? part.reduce((a, r) => a + r[5], 0) / n : 0, top: n ? part[0][5] : 0, key: b.fan + "|" + b.sinf
      };
    }).sort((a, c) => (FANS.indexOf(a.fan) + 99) % 99 - (FANS.indexOf(c.fan) + 99) % 99 || a.sinf - c.sinf);

    const map = {};
    const get = (name) => map[name] || (map[name] = { name, me: isMe([0, 0, name]), total: 0, part: 0, abs: 0, out: 0, med: [0, 0, 0], fr: [] });
    R.forEach((b) => {
      b.part.concat(b.np).forEach((r) => { const t = get(r[2]); t.total++; if (r[6] === "Çetlatildi") t.out++; else if (r[6]) t.abs++; });
      const by = {};
      b.part.forEach((r) => { const t = get(r[2]); t.part++; (by[r[2]] = by[r[2]] || []).push(r[5]); if (b.prize && r.rk <= 3) t.med[r.rk - 1]++; });
      const list = Object.keys(by).map((k) => ({ n: k, avg: by[k].reduce((a, c) => a + c, 0) / by[k].length, cnt: by[k].length })).sort((a, c) => c.avg - a.avg);
      let prev = null, rk = 0;
      list.forEach((x, i) => { if (x.avg !== prev) { rk = i + 1; prev = x.avg; } get(x.n).fr.push({ b, avg: x.avg, pos: rk, of: list.length, pct: b.top ? (x.avg / b.top) * 100 : 0, cnt: x.cnt }); });
    });
    T = Object.values(map).map((t) => {
      t.mpos = t.fr.length ? t.fr.reduce((a, x) => a + x.pos, 0) / t.fr.length : 99;
      t.mpct = t.fr.length ? t.fr.reduce((a, x) => a + x.pct, 0) / t.fr.length : 0;
      t.tm = t.med[0] + t.med[1] + t.med[2];
      t.pts = 3 * t.med[0] + 2 * t.med[1] + t.med[2];
      t.rate = t.total ? (t.part / t.total) * 100 : 0;
      return t;
    });
    LAST = R.reduce((m, b) => (String(b.sana) > m ? String(b.sana) : m), "");
    if (!S.fan && R.length) {
      // Eng so'nggi e'lon qilingan natija (iloji bo'lsa, tuman o'quvchisi qatnashgani)
      const latest = R.filter((b) => b.sana === LAST);
      const pick = latest.find((b) => b.part.some(isMe)) || latest[0] || R.find((b) => b.part.some(isMe)) || R[0];
      S.fan = pick.fan; S.sinf = pick.sinf;
    }
    if (!S.ck && R.length) S.ck = R.find((b) => b.fan === S.fan && b.sinf === S.sinf)?.key || R[0].key;
  }

  // Bir xil qiymatda o'rinni bo'lishib ranglash
  function rankBy(arr, val) {
    const o = arr.slice().sort((a, c) => val(c) - val(a));
    let prev = null, rk = 0;
    return o.map((t, i) => { const v = val(t); if (v !== prev) { rk = i + 1; prev = v; } return { t, rk }; });
  }
  const medVal = (t) => t.pts * 1e6 + t.med[0] * 1e4 + t.med[1] * 100 + t.med[2];

  /* ---------- Umumiy ko'rsatkichlar ---------- */
  function statsHtml() {
    const tot = R.reduce((a, b) => a + b.n, 0);
    const my = [];
    R.forEach((b) => b.part.concat(b.np).forEach((r) => { if (isMe(r)) my.push(r); }));
    const myNp = my.filter((r) => r[6]).length;
    return `<div class="stats hd-stats">
      <div class="stat"><b>${R.length}</b><span>E'lon qilingan natijalar (fan · sinf)</span></div>
      <div class="stat"><b>${tot}</b><span>Qatnashchilar (jami)</span></div>
      <div class="stat"><b>${T.length}</b><span>Tuman va shaharlar</span></div>
      ${MEN ? `<div class="stat me"><b>${my.length}</b><span>${esc(meName())} o'quvchilari · ${my.length - myNp} qatnashgan, ${myNp} qatnashmagan</span></div>` : ""}
      <div class="stat"><b class="sm">${dt(D.updated)}</b><span>Oxirgi yangilanish</span></div>
    </div>`;
  }

  /* ---------- 1. Fan va sinf bo'yicha ---------- */
  function fsView() {
    const fans = [...new Set(R.map((b) => b.fan))];
    const sinfs = R.filter((b) => b.fan === S.fan).map((b) => b.sinf);
    if (!sinfs.includes(S.sinf)) S.sinf = sinfs[0];
    const b = R.find((x) => x.fan === S.fan && x.sinf === S.sinf);
    if (!b) return "";
    const tumans = [...new Set(b.part.concat(b.np).map((r) => r[2]))].sort();
    const q = norm(S.q);
    const flt = (r) => (!S.tuman || r[2] === S.tuman) && (!q || norm(r[1] + r[2] + school(r)).includes(q));
    const mine = b.part.filter(isMe);
    const head = b.cols.length <= 3 ? b.cols.map((c) => `<th class="num">${esc(c)}</th>`).join("") : `<th>Topshiriqlar</th>`;
    const parts = (r) => (b.cols.length <= 3 ? b.cols.map((_, k) => `<td class="num">${f1(r[4][k])}</td>`).join("") : `<td class="muted">${(r[4] || []).map(f1).join(" / ") || "—"}</td>`);
    const ust = (r) => (b.ust[r[1]] ? `<small class="hd-ust"><i class="fa-solid fa-chalkboard-user"></i> ${esc(b.ust[r[1]])}</small>` : "");
    const rows = b.part.filter(flt).map((r) => `<tr class="${isMe(r) ? "me" : ""}">
        <td>${b.prize ? medal(r.rk) : `<span class="hd-rk">${r.rk}</span>`}</td><td><b>${esc(r[1])}</b>${ust(r)}</td>
        <td>${esc(r[2])}<small>${esc(school(r))}</small></td>${parts(r)}<td class="num"><b>${f1(r[5])}</b></td></tr>`).join("");
    const npRows = b.np.filter(flt).map((r) => `<tr class="np ${isMe(r) ? "me" : ""}"><td>—</td><td>${esc(r[1])}</td><td>${esc(r[2])}<small>${esc(school(r))}</small></td>
        <td colspan="${(b.cols.length <= 3 ? b.cols.length : 1) + 1}"><span class="hd-np ${r[6] === "Çetlatildi" ? "ct" : ""}">${esc(r[6] || "Natija yo'q")}</span></td></tr>`).join("");
    return `
      ${latestHtml()}
      <div class="chips hd-chips">${fans.map((f) => `<button class="chip ${f === S.fan ? "active" : ""}" data-fan="${esc(f)}"><i class="fa-solid ${FIC[f] || "fa-book-open"}"></i> ${esc(f)}${R.some((x) => x.fan === f && isNew(x)) ? '<span class="hd-dot" title="Yangi natija"></span>' : ""}</button>`).join("")}</div>
      <div class="tabs small hd-sinf">${sinfs.map((s) => `<button class="tab ${s === S.sinf ? "active" : ""}" data-sinf="${s}">${s}-sinf${R.some((x) => x.fan === S.fan && x.sinf === s && isNew(x)) ? '<span class="hd-dot"></span>' : ""}</button>`).join("")}</div>
      <div class="hd-head">
        <div><h3>${esc(b.fan)} · ${b.sinf}-sinf ${isNew(b) ? NEW : ""}</h3><p>${dt(b.sana)} · ${b.n} nafar qatnashgan${b.np.length ? ` · ${b.np.length} nafar qatnashmagan` : ""}${b.holat ? ` · <span class="hd-pill">${esc(b.holat)}</span>` : ""}</p></div>
        <div class="hd-mini"><span><small>Viloyat o'rtachasi</small><b>${f1(b.avg)}</b></span><span><small>Eng yuqori ball</small><b>${f1(b.top)}${b.max ? `<small>/${b.max}</small>` : ""}</b></span></div>
      </div>
      ${mine.length ? `<div class="hd-mine">${mine.map((r) => `<div class="hd-mc"><span class="hd-tag"><i class="fa-solid fa-star"></i> ${esc(shortT(r[2]))}</span><b>${esc(r[1])}</b><small>${esc(school(r))}</small>
          <div><span>Viloyatda <b>${r.rk}</b> / ${b.n}</span><span>${f1(r[5])} ball</span><span>O'rtachadan ${sign(r[5] - b.avg)}</span></div></div>`).join("")}</div>` : ""}
      <div class="toolbar">
        <div class="search"><i class="fa-solid fa-magnifying-glass"></i><input data-q type="search" placeholder="Qidiruv: F.I.Sh., tuman, maktab..." value="${esc(S.q)}"></div>
        <select data-tuman aria-label="Tuman"><option value="">Barcha tumanlar</option>${tumans.map((t) => `<option ${t === S.tuman ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>
      </div>
      <div class="table-wrap"><table class="hd-tbl"><thead><tr><th>O'rin</th><th>F.I.Sh.</th><th>Tuman · maktab</th>${head}<th class="num">Jami</th></tr></thead>
        <tbody>${rows + npRows || `<tr><td colspan="9" class="muted">Hech narsa topilmadi.</td></tr>`}</tbody></table></div>
      ${b.note ? `<p class="note"><i class="fa-solid fa-circle-info"></i> ${esc(b.note)}</p>` : ""}`;
  }

  // So'nggi e'lon qilingan natijalar (bir bosishda ochish)
  function latestHtml() {
    const L = R.filter(isNew);
    if (!L.length) return "";
    return `<div class="hd-latest"><span><i class="fa-solid fa-bolt"></i> ${dt(LAST)} e'lon qilingan:</span>${L.map((b) => {
      const my = b.part.filter(isMe);
      const best = my.length ? Math.min(...my.map((r) => r.rk)) : 0;
      return `<button class="hd-lt ${b.fan === S.fan && b.sinf === S.sinf ? "on" : ""}" data-pick="${esc(b.key)}">${esc(b.fan)} ${b.sinf}${best ? ` <small>· ${esc(shortT(meName()))}: ${best}-o'rin</small>` : ""}${b.holat ? ` <small>· ${esc(b.holat)}</small>` : ""}</button>`;
    }).join("")}</div>`;
  }

  /* ---------- 2. Tanlangan tuman o'quvchilari ---------- */
  function meView() {
    if (!MEN) return `<p class="note">Admin panelda tuman nomi kiritilmagan.</p>`;
    const list = [];
    R.forEach((b) => b.part.concat(b.np).forEach((r) => { if (isMe(r)) list.push({ b, r }); }));
    list.sort((x, y) => String(y.b.sana).localeCompare(String(x.b.sana)) || (x.r.rk || 999) - (y.r.rk || 999));
    const part = list.filter((o) => !o.r[6]);
    const prize = part.filter((o) => o.b.prize && o.r.rk <= 3).length;
    const top10 = part.filter((o) => o.r.rk <= 10).length;
    const above = part.filter((o) => o.r[5] >= o.b.avg).length;
    return `
      <div class="hd-head"><div><h3>${esc(meName())} o'quvchilari</h3><p>E'lon qilingan barcha natijalar bo'yicha · jami ${list.length} ta qatnashuv</p></div></div>
      <div class="stats hd-stats">
        <div class="stat"><b>${part.length}</b><span>Qatnashgan</span></div>
        <div class="stat"><b>${list.length - part.length}</b><span>Qatnashmagan / chetlatilgan</span></div>
        <div class="stat gold"><b>${prize}</b><span>Sovrinli o'rin (1–3)</span></div>
        <div class="stat"><b>${top10}</b><span>Viloyat top-10 talikda</span></div>
        <div class="stat"><b>${part.length ? Math.round((above / part.length) * 100) : 0}%</b><span>Viloyat o'rtachasidan yuqori</span></div>
      </div>
      <div class="table-wrap"><table class="hd-tbl"><thead><tr><th>Fan · sinf</th><th>F.I.Sh.</th><th>Maktab</th><th class="num">Viloyatda o'rni</th><th class="num">Ball</th><th class="num">O'rtachadan</th><th class="num">Eng yuqoriga nisbatan</th></tr></thead><tbody>
      ${list.map(({ b, r }) => r[6]
        ? `<tr class="np"><td>${esc(b.fan)} · ${b.sinf}</td><td>${esc(r[1])}</td><td>${esc(school(r))}</td><td colspan="4"><span class="hd-np ${r[6] === "Çetlatildi" ? "ct" : ""}">${esc(r[6])}</span></td></tr>`
        : `<tr><td><i class="fa-solid ${FIC[b.fan] || "fa-book-open"} muted"></i> ${esc(b.fan)} · ${b.sinf}</td><td><b>${esc(r[1])}</b>${b.ust[r[1]] ? `<small class="hd-ust"><i class="fa-solid fa-chalkboard-user"></i> ${esc(b.ust[r[1]])}</small>` : ""}</td><td>${esc(school(r))}</td>
            <td class="num">${b.prize ? medal(r.rk) : `<span class="hd-rk">${r.rk}</span>`} <small>/ ${b.n}</small></td><td class="num"><b>${f1(r[5])}</b></td><td class="num">${sign(r[5] - b.avg)}</td>
            <td class="num"><div class="hd-gr"><i style="width:${Math.min(100, b.top ? (r[5] / b.top) * 100 : 0)}%"></i></div>${pc(b.top ? (r[5] / b.top) * 100 : 0)}</td></tr>`).join("")}
      </tbody></table></div>`;
  }

  /* ---------- 3. Tumanlar taqqoslash va reytingi ---------- */
  function ttView() {
    const modes = { med: ["Sovrinlar bo'yicha", medVal], avg: ["O'rtacha ko'rsatkich", (t) => Math.round(t.mpct * 100)], part: ["Ishtirok darajasi", (t) => Math.round(t.rate * 100)] };
    const L = rankBy(T, modes[S.mode][1]);
    const me = T.find((t) => t.me);
    let cards = "";
    if (me) {
      const rk = (val) => rankBy(T, val).find((x) => x.t === me).rk;
      const best = me.fr.slice().sort((a, c) => a.pos - c.pos || c.pct - a.pct)[0];
      cards = `<div class="hd-cards">
        <div class="hd-card c1"><i class="fa-solid fa-trophy"></i><small>Sovrinlar bo'yicha o'rni</small><b>${rk(medVal)}-o'rin</b><span>${T.length} ta tuman va shahar ichida · 🥇 ${me.med[0]} · 🥈 ${me.med[1]} · 🥉 ${me.med[2]}</span></div>
        <div class="hd-card c2"><i class="fa-solid fa-chart-line"></i><small>O'rtacha ko'rsatkich</small><b>${pc(me.mpct)}</b><span>O'rtacha ball eng yuqori ballning shuncha qismi · ${rk((t) => Math.round(t.mpct * 100))}-o'rin</span></div>
        <div class="hd-card c3"><i class="fa-solid fa-users"></i><small>Ishtirok darajasi</small><b>${pc(me.rate)}</b><span>${me.part} qatnashgan · ${me.abs} qatnashmagan${me.out ? ` · ${me.out} chetlatilgan` : ""}</span></div>
        ${best ? `<div class="hd-card c4"><i class="fa-solid fa-arrow-trend-up"></i><small>Eng kuchli fan</small><b>${esc(best.b.fan)} ${best.b.sinf}</b><span>Tumanlar orasida ${best.pos}-o'rin (${best.of} tadan)</span></div>` : ""}
      </div>`;
    }
    const maxV = Math.max(...T.map((t) => (S.mode === "med" ? t.pts : S.mode === "avg" ? t.mpct : t.rate)), 1);
    const rows = L.map(({ t, rk }) => {
      const v = S.mode === "med" ? t.pts : S.mode === "avg" ? t.mpct : t.rate;
      const val = S.mode === "med" ? `${t.pts} <small>ball</small>` : pc(v);
      return `<tr class="${t.me ? "me" : ""}"><td>${medal(rk)}</td><td><b>${esc(t.name)}</b></td>
        <td class="num">${val}</td><td><div class="hd-gr wide"><i style="width:${(v / maxV) * 100}%"></i></div></td>
        <td class="num hd-meds"><span>🥇 ${t.med[0]}</span><span>🥈 ${t.med[1]}</span><span>🥉 ${t.med[2]}</span></td>
        <td class="num">${t.part} / ${t.total}</td><td class="num">${f1(t.mpos)}</td></tr>`;
    }).join("");
    return `${cards}
      <div class="hd-head"><div><h3>Tumanlar reytingi</h3><p>${S.mode === "med" ? "Sovrinli o'rinlar: 1-o'rin — 3 ball, 2-o'rin — 2 ball, 3-o'rin — 1 ball." : S.mode === "avg" ? "Har bir fan va sinfda tuman o'rtacha bali eng yuqori ballga nisbatan foizda, so'ng barcha fanlar bo'yicha o'rtacha." : "Ro'yxatdagi o'quvchilardan nechtasi olimpiadada qatnashgani."}</p></div>
        <div class="tabs small">${Object.entries(modes).map(([k, [l]]) => `<button class="tab ${k === S.mode ? "active" : ""}" data-mode="${k}">${l}</button>`).join("")}</div></div>
      <div class="table-wrap"><table class="hd-tbl"><thead><tr><th>O'rin</th><th>Tuman / shahar</th><th class="num">Ko'rsatkich</th><th></th><th class="num">Sovrinlar</th><th class="num">Qatnashgan / jami</th><th class="num">Fanlardagi o'rtacha o'rni</th></tr></thead><tbody>${rows}</tbody></table></div>
      ${chartHtml()}
      ${matrixHtml()}`;
  }

  function chartHtml() {
    const b = R.find((x) => x.key === S.ck) || R[0];
    if (!b) return "";
    const L = T.map((t) => ({ t, x: t.fr.find((y) => y.b === b) })).filter((o) => o.x).sort((a, c) => a.x.pos - c.x.pos);
    const max = Math.max(b.avg, ...L.map((o) => o.x.avg)) || 1;
    let avgDone = false;
    const avgRow = () => { avgDone = true; return `<div class="hd-bar av"><span class="p">—</span><span class="n">Viloyat o'rtachasi</span><div class="g"><i style="width:${(b.avg / max) * 100}%"></i></div><b>${f1(b.avg)}</b></div>`; };
    let bars = "";
    L.forEach((o) => {
      if (!avgDone && o.x.avg < b.avg) bars += avgRow();
      bars += `<div class="hd-bar ${o.t.me ? "me" : ""}"><span class="p">${o.x.pos}</span><span class="n">${esc(o.t.name)} <small>(${o.x.cnt})</small></span><div class="g"><i style="width:${(o.x.avg / max) * 100}%"></i></div><b>${f1(o.x.avg)}</b></div>`;
    });
    if (!avgDone) bars += avgRow();
    const me = L.find((o) => o.t.me);
    return `<div class="hd-panel">
      <div class="hd-head"><div><h3><i class="fa-solid fa-chart-column"></i> Fan bo'yicha tumanlar taqqoslash</h3><p>Tumanning o'rtacha bali; qavs ichida — qatnashgan o'quvchilar soni.</p></div>
        <select data-ck aria-label="Fan va sinf">${R.filter((x) => x.n).map((x) => `<option value="${esc(x.key)}" ${x.key === b.key ? "selected" : ""}>${esc(x.fan)} · ${x.sinf}-sinf</option>`).join("")}</select></div>
      ${me ? `<p class="hd-sum"><b>${esc(me.t.name)}:</b> ${L.length} ta tuman ichida <b>${me.x.pos}-o'rin</b>. O'rtacha ball ${f1(me.x.avg)} — viloyat o'rtachasidan ${sign(me.x.avg - b.avg, " ball")}.</p>` : ""}
      <div class="hd-bars">${bars}</div></div>`;
  }

  function matrixHtml() {
    const labs = R.filter((b) => b.n);
    const cell = (x) => {
      if (!x) return `<td class="num muted">—</td>`;
      const p = (x.pos - 1) / Math.max(1, x.of - 1);
      const c = p <= 0.2 ? "c1" : p <= 0.4 ? "c2" : p <= 0.6 ? "c3" : p <= 0.8 ? "c4" : "c5";
      return `<td class="num ${c}" title="${esc(x.b.fan)} ${x.b.sinf}-sinf: ${x.pos}/${x.of}-o'rin">${f1(x.avg)}<small>${x.pos}</small></td>`;
    };
    const rows = T.slice().sort((a, c) => a.mpos - c.mpos).map((t) => `<tr class="${t.me ? "me" : ""}"><th>${esc(shortT(t.name))}</th>${labs.map((b) => cell(t.fr.find((y) => y.b === b))).join("")}</tr>`).join("");
    return `<details class="hd-panel hd-mx"><summary><i class="fa-solid fa-table"></i> Barcha fanlar bo'yicha to'liq jadval (tuman × fan)</summary>
      <p class="note">Katakda — tumanning o'rtacha bali, kichik raqam — tumanlar orasidagi o'rni. Yashil — eng yaxshi, qizil — eng past natijalar.</p>
      <div class="table-wrap"><table class="hd-tbl hd-mxt"><thead><tr><th>Tuman</th>${labs.map((b) => `<th class="num" title="${esc(b.fan)} ${b.sinf}-sinf">${esc(b.fan.slice(0, 4))}<small>${b.sinf}</small></th>`).join("")}</tr></thead>
      <tbody>${rows}<tr class="av"><th>Viloyat o'rtachasi</th>${labs.map((b) => `<td class="num">${f1(b.avg)}</td>`).join("")}</tr></tbody></table></div></details>`;
  }

  /* ---------- 4. Sovrindorlar ---------- */
  function svView() {
    const tumans = T.map((t) => t.name).sort();
    const blocks = R.filter((b) => b.prize && b.n).map((b) => ({ b, w: b.part.filter((r) => r.rk <= 3 && (!S.svT || r[2] === S.svT)) })).filter((o) => o.w.length);
    const total = blocks.reduce((a, o) => a + o.w.length, 0);
    return `<div class="hd-head"><div><h3>Sovrindorlar (1–3-o'rinlar)</h3><p>${S.svT ? esc(S.svT) + " · " : "Barcha tumanlar · "}${total} nafar sovrindor. Faqat yakuniy natijalar hisobga olinadi.</p></div>
        <select data-svt aria-label="Tuman"><option value="">Barcha tumanlar</option>${tumans.map((t) => `<option ${t === S.svT ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div>
      <div class="hd-sv">${blocks.map(({ b, w }) => `<div class="hd-svc"><h4><i class="fa-solid ${FIC[b.fan] || "fa-book-open"}"></i> ${esc(b.fan)} · ${b.sinf}-sinf <small>${dt(b.sana)}</small></h4>
        ${w.map((r) => `<div class="hd-svr ${isMe(r) ? "me" : ""}">${medal(r.rk)}<div><b>${esc(r[1])}</b><small>${esc(r[2])} · ${esc(school(r))}${b.ust[r[1]] ? ` · Ustozi: ${esc(b.ust[r[1]])}` : ""}</small></div><em>${f1(r[5])}</em></div>`).join("")}</div>`).join("") || `<p class="note">Hozircha sovrindorlar yo'q.</p>`}</div>`;
  }

  /* ---------- Chizish va hodisalar ---------- */
  function draw() {
    const tabs = [["fs", "fa-table-cells", "Fan va sinf bo'yicha"], ["me", "fa-star", (MEN ? shortT(meName()) : "Tuman") + " o'quvchilari"], ["tt", "fa-scale-balanced", "Tumanlar taqqoslash va reyting"], ["sv", "fa-trophy", "Sovrindorlar"]];
    const view = S.tab === "me" ? meView() : S.tab === "tt" ? ttView() : S.tab === "sv" ? svView() : fsView();
    root.innerHTML = statsHtml() + `<div class="tabs hd-tabs">${tabs.map(([k, i, l]) => `<button class="tab ${k === S.tab ? "active" : ""}" data-tab="${k}"><i class="fa-solid ${i}"></i> ${esc(l)}</button>`).join("")}</div>
      <div class="hd-view">${view}</div>
      <p class="note hd-src"><i class="fa-solid fa-circle-info"></i> Manba: Xorazm viloyati Ta'lim va ilm-fan boshqarmasining qaydnoma va qarorlari. O'rinlar — rasmiy reyting bo'yicha (teng ballda qo'shimcha mezon bilan). Ma'lumotlar holati: ${dt(D.updated)}.</p>`;
    window.applyTranslit?.();
  }

  function bind() {
    root.addEventListener("click", (e) => {
      const el = e.target.closest("[data-tab],[data-fan],[data-sinf],[data-mode],[data-pick]");
      if (!el || !root.contains(el)) return;
      if (el.dataset.pick) { const [f, n] = el.dataset.pick.split("|"); S.fan = f; S.sinf = +n; S.tuman = ""; S.tab = "fs"; }
      else if (el.dataset.tab) S.tab = el.dataset.tab;
      else if (el.dataset.fan) { S.fan = el.dataset.fan; S.tuman = ""; }
      else if (el.dataset.sinf) S.sinf = +el.dataset.sinf;
      else if (el.dataset.mode) S.mode = el.dataset.mode;
      draw();
    });
    root.addEventListener("change", (e) => {
      const el = e.target;
      if (el.matches("[data-tuman]")) S.tuman = el.value;
      else if (el.matches("[data-ck]")) S.ck = el.value;
      else if (el.matches("[data-svt]")) S.svT = el.value;
      else return;
      draw();
    });
    let tmr;
    root.addEventListener("input", (e) => {
      if (!e.target.matches("[data-q]")) return;
      S.q = e.target.value;
      clearTimeout(tmr);
      tmr = setTimeout(() => { const pos = e.target.selectionStart; draw(); const inp = root.querySelector("[data-q]"); inp.focus(); try { inp.setSelectionRange(pos, pos); } catch {} }, 200);
    });
  }

  async function load() {
    for (const u of ["/data/hududiy-natijalar.json?v=" + (window.HD_VER || "1")]) {
      try {
        const r = await fetch(u);
        if (r.ok) { const d = await r.json(); if (d && Array.isArray(d.results)) return d; }
      } catch { /* keyingisini sinaymiz */ }
    }
    throw new Error("Natijalarni yuklab bo'lmadi");
  }

  let loading = null;
  window.Hududiy = {
    async mount(el, opts = {}) {
      ME = opts.district || ""; MEN = norm(ME);
      if (root === el && D) return;
      root = el;
      root.innerHTML = `<p class="note"><i class="fa-solid fa-spinner fa-spin"></i> Natijalar yuklanmoqda...</p>`;
      try {
        D = await (loading || (loading = load()));
        prep();
        if (!root.dataset.bound) { bind(); root.dataset.bound = "1"; }
        draw();
      } catch (e) {
        console.error(e);
        root.innerHTML = `<p class="note">Natijalarni yuklab bo'lmadi. Sahifani yangilang.</p>`;
        loading = null;
      }
    },
    // Bosh sahifadagi banner uchun qisqa ma'lumot
    async summary(district) {
      const d = await (loading || (loading = load()));
      const n = norm(district);
      let me = 0, tot = 0;
      const tm = new Set();
      d.results.forEach((b) => b.rows.forEach((r) => { tot++; tm.add(r[2]); if (n && norm(r[2]).includes(n)) me++; }));
      const last = d.results.reduce((m, b) => (String(b.sana) > m ? String(b.sana) : m), "");
      const fresh = d.results.filter((b) => b.sana === last);
      const grades = [...new Set(fresh.map((b) => b.sinf))].sort((a, c) => a - c);
      return { blocks: d.results.length, total: tot, tumans: tm.size, me, updated: d.updated, last: dt(last), fresh: fresh.length, grades };
    }
  };
})();
