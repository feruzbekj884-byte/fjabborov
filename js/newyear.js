/* Yangi yil bezaklari: 1-dekabrdan 14-yanvargacha avtomatik yoqiladi.
   Qor yengil canvas'da chiziladi, sahifa ko'rinmayotganda to'xtaydi. */
(function () {
  const now = new Date();
  const m = now.getMonth(), d = now.getDate();
  const season = m === 11 || (m === 0 && d <= 14);
  let forced = null;
  try { forced = localStorage.getItem("ny"); } catch {}
  if (forced === "off" || (!season && forced !== "on")) return;
  document.documentElement.classList.add("ny");

  // Archa (footer ustida)
  const tree = `
<div class="ny-tree" aria-hidden="true"><svg viewBox="0 0 260 300">
  <ellipse cx="130" cy="286" rx="118" ry="12" fill="#dbeafe"/>
  <rect x="118" y="236" width="24" height="34" rx="4" fill="#7c4a1e"/>
  <path d="M130 40 L60 130 L92 130 L40 196 L82 196 L24 256 L236 256 L178 196 L220 196 L168 130 L200 130 Z" fill="#15803d"/>
  <path d="M130 40 L90 92 L170 92 Z M60 130 L200 130 L176 150 L84 150 Z M40 196 L220 196 L196 216 L64 216 Z" fill="#166534" opacity=".55"/>
  <path d="M78 122 Q130 140 184 116 M58 186 Q130 210 204 182 M40 246 Q130 270 222 242" stroke="#fbbf24" stroke-width="3" fill="none" stroke-dasharray="2 7" stroke-linecap="round"/>
  <g>
    <circle class="lt" cx="104" cy="112" r="6" fill="#ef4444"/><circle class="lt" cx="150" cy="104" r="6" fill="#3b82f6"/>
    <circle class="lt" cx="86" cy="170" r="7" fill="#f59e0b"/><circle class="lt" cx="132" cy="176" r="6" fill="#e11d48"/>
    <circle class="lt" cx="176" cy="164" r="7" fill="#a855f7"/><circle class="lt" cx="70" cy="232" r="7" fill="#3b82f6"/>
    <circle class="lt" cx="116" cy="238" r="7" fill="#f59e0b"/><circle class="lt" cx="160" cy="230" r="7" fill="#ef4444"/>
    <circle class="lt" cx="200" cy="238" r="6" fill="#22c55e"/>
  </g>
  <g class="star"><circle cx="130" cy="22" r="20" fill="#fde68a" opacity=".45"/>
    <path d="M130 4 L135 17 L149 17 L138 26 L142 40 L130 32 L118 40 L122 26 L111 17 L125 17 Z" fill="#fbbf24" stroke="#f59e0b" stroke-width="1.5"/></g>
  <g><rect x="38" y="248" width="44" height="34" rx="3" fill="#dc2626"/><rect x="56" y="248" width="8" height="34" fill="#fde68a"/><rect x="34" y="242" width="52" height="10" rx="2" fill="#b91c1c"/>
    <rect x="88" y="258" width="34" height="26" rx="3" fill="#2563eb"/><rect x="101" y="258" width="7" height="26" fill="#fff"/>
    <rect x="152" y="254" width="36" height="30" rx="3" fill="#7c3aed"/><rect x="166" y="254" width="7" height="30" fill="#fde68a"/>
    <rect x="194" y="262" width="30" height="22" rx="3" fill="#16a34a"/><rect x="205" y="262" width="7" height="22" fill="#fff"/></g>
</svg></div>`;
  const placeTree = () => {
    const f = document.querySelector("footer.footer, footer");
    if (f && !document.querySelector(".ny-tree")) f.insertAdjacentHTML("beforebegin", tree);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", placeTree); else placeTree();

  // Qor: mayda yaltiroq nuqtalar va katta 6 qirrali parchalar (faqat CSS animatsiya — yengil)
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const addSnow = () => {
    if (document.getElementById("nySnow")) return;
    const box = document.createElement("div");
    box.id = "nySnow";
    box.setAttribute("aria-hidden", "true");
    const n = innerWidth < 700 ? 30 : 48;
    let html = "";
    for (let k = 0; k < n; k++) {
      const big = k % 3 === 0;
      const size = big ? 11 + Math.random() * 8 : 4 + Math.random() * 4;
      const fall = 9 + Math.random() * 10;
      html += `<i style="left:${(((k + Math.random()) * 100) / n).toFixed(2)}%;animation-duration:${fall.toFixed(1)}s;animation-delay:${(-Math.random() * fall).toFixed(1)}s">` +
        `<b class="${big ? "f" : "d"}" style="width:${size.toFixed(1)}px;height:${size.toFixed(1)}px;opacity:${(0.65 + Math.random() * 0.35).toFixed(2)};animation-duration:${(2.5 + Math.random() * 3).toFixed(1)}s"></b></i>`;
    }
    box.innerHTML = html;
    document.body.appendChild(box);
    // Sahifa ko'rinmayotganda animatsiyani to'xtatamiz
    document.addEventListener("visibilitychange", () => box.classList.toggle("paused", document.hidden));
  };
  if (document.body) addSnow(); else document.addEventListener("DOMContentLoaded", addSnow);
})();
