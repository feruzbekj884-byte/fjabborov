/* Jonli ob-havo va havo sifati (Open-Meteo), har 30 daqiqada yangilanadi.
   window.Weather.start({ lat, lon, place, area }) — main.js chaqiradi. */
(function () {
  const svg = (inner) => `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  const rays = (cx, cy, r1, r2, w) => Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a);
    return `<line x1="${(cx + c * r1).toFixed(1)}" y1="${(cy + s * r1).toFixed(1)}" x2="${(cx + c * r2).toFixed(1)}" y2="${(cy + s * r2).toFixed(1)}"/>`;
  }).join("");
  const SUN = (cx, cy, r, k) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FDB813"/><g stroke="#FDB813" stroke-width="${k}" stroke-linecap="round">${rays(cx, cy, r + 4.5, r + 9, k)}</g>`;
  const MOON = (s) => `<path d="M30 7a17 17 0 1 0 11.5 25.5A14.5 14.5 0 0 1 30 7Z" fill="#FDE68A" transform="${s || ""}"/>`;
  const CLOUD = (fill = "#fff", op = 1) => `<path d="M14.5 37h20a8 8 0 0 0 1.3-15.9A10 10 0 0 0 16.6 20a8.5 8.5 0 0 0-2.1 17Z" fill="${fill}" fill-opacity="${op}"/>`;
  const CLOUD_HI = (fill = "#fff") => `<path d="M14 30h21a7.5 7.5 0 0 0 1.3-14.9A9.5 9.5 0 0 0 18 14.5 7.8 7.8 0 0 0 14 30Z" fill="${fill}"/>`;
  const ICONS = {
    sun: svg(SUN(24, 24, 10, 3.2)),
    moon: svg(MOON()),
    partly: svg(`<g transform="translate(-4 -5) scale(.9)">${SUN(24, 24, 9, 2.8)}</g>${CLOUD("#fff", .97)}`),
    partlyNight: svg(`<g transform="translate(-7 -6) scale(.78)">${MOON()}</g>${CLOUD("#fff", .97)}`),
    cloud: svg(`<path d="M11 31h18a6.5 6.5 0 0 0 1-12.9A8.5 8.5 0 0 0 14 17a7 7 0 0 0-3 14Z" fill="#CBD5E1"/>${CLOUD("#fff", .97)}`),
    fog: svg(`${CLOUD_HI("#F1F5F9")}<g stroke="#E2E8F0" stroke-width="3" stroke-linecap="round"><line x1="9" y1="36" x2="39" y2="36"/><line x1="13" y1="42" x2="35" y2="42"/></g>`),
    rain: svg(`${CLOUD_HI("#E0F2FE")}<g stroke="#7DD3FC" stroke-width="2.8" stroke-linecap="round"><line x1="17" y1="35" x2="15" y2="41"/><line x1="25" y1="35" x2="23" y2="41"/><line x1="33" y1="35" x2="31" y2="41"/></g>`),
    snow: svg(`${CLOUD_HI("#fff")}<g fill="#E0F2FE"><circle cx="16" cy="37" r="2.3"/><circle cx="24" cy="40" r="2.3"/><circle cx="32" cy="37" r="2.3"/><circle cx="20" cy="44" r="1.9"/><circle cx="28" cy="44" r="1.9"/></g>`),
    storm: svg(`${CLOUD_HI("#CBD5E1")}<path d="M25 31l-6 9h5l-3 7 8-10h-5l3-6Z" fill="#FDE047"/>`)
  };
  function pick(code, day) {
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
    if (code >= 95) return "storm";
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
    if (code === 45 || code === 48) return "fog";
    if (code === 3) return "cloud";
    if (code >= 1) return day ? "partly" : "partlyNight";
    return day ? "sun" : "moon";
  }
  const NAMES = { sun: "Ochiq havo", moon: "Ochiq havo", partly: "Qisman bulutli", partlyNight: "Qisman bulutli", cloud: "Bulutli", fog: "Tuman", rain: "Yomg'ir", snow: "Qor", storm: "Momaqaldiroq" };
  const $ = (id) => document.getElementById(id);

  let timer = 0;
  function load(o) {
    const q = `latitude=${o.lat}&longitude=${o.lon}&timezone=Asia%2FTashkent`;
    fetch(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=1`)
      .then((r) => r.json())
      .then((w) => {
        if (!w || !w.daily) return;
        const code = typeof w.current?.weather_code === "number" ? w.current.weather_code : w.daily.weather_code[0];
        const kind = pick(code, w.current?.is_day !== 0);
        const mx = Math.round(w.daily.temperature_2m_max[0]), mn = Math.round(w.daily.temperature_2m_min[0]);
        $("wIcon").innerHTML = ICONS[kind];
        $("wMax").textContent = mx + "°";
        $("wMin").textContent = mn + "°";
        if (typeof w.current?.temperature_2m === "number") {
          $("wNow").textContent = Math.round(w.current.temperature_2m) + "°";
          $("wNowBox").hidden = false;
        }
        $("weather").title = `${o.area || o.place}: ${NAMES[kind]}, hozir ${$("wNow").textContent}C, kunduzi ${mx}°, kechasi ${mn}° (Open-Meteo)`;
        $("weather").classList.remove("hidden");
      }).catch(() => {});
    fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=pm2_5,pm10`)
      .then((r) => r.json())
      .then((a) => {
        const p25 = Math.round(a?.current?.pm2_5 || 0), p10 = Math.round(a?.current?.pm10 || 0);
        if (p25 || p10) { $("wAirVal").textContent = `PM ${p25} — PM ${p10}`; $("wAir").title = `Havo sifati (${o.area || o.place}): PM2.5 — ${p25}, PM10 — ${p10} µg/m³`; }
      }).catch(() => {});
  }
  window.Weather = {
    start(o) {
      if (!$("weather") || !isFinite(o.lat) || !isFinite(o.lon)) return;
      $("wPlace").textContent = o.place;
      $("wAirVal").textContent = o.area || "";
      $("wIcon").innerHTML = ICONS.sun;
      clearInterval(timer);
      load(o);
      timer = setInterval(() => load(o), 30 * 60 * 1000);
    }
  };
})();
