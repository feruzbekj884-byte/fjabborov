# fjabborov — Ta'lim portali (Vercel)

## Tuzilishi
- `index.html` + `css/portal.css` + `js/main.js` — portal uslubidagi bosh sayt (yon menyu, "Xush kelibsiz" bloki,
  xizmat kartalari, banner, yangiliklar, sohalar, tezkor/ommabop xizmatlar, statistika, muallif bloki, fikrlar).
  Ichki bo'limlar `#/goliblar`, `#/grafik`, `#/chorak-tahlil` va hokazo manzillarda ochiladi.
  Yozuv: yangi alifbo (ş ç ö ğ ʼ) / eski lotin / kirill — tepadagi tugma bilan almashtiriladi.
- `taqsimot.html`, `olimpiada-tahlil.html` — alohida sahifalar (`css/style.css` + `css/theme.css` dan foydalanadi).
- `admin/` — admin panel (`/admin`): barcha bandlar, rasm yuklash, Excel'dan qo'yish, foydalanuvchilar, zaxira.
- `api/` — Vercel funksiyalari: `data`, `auth`, `users`, `upload` (JPEG -> Blob), `photo` (rasmni ko'rsatish), `feedback`.

## Muhit o'zgaruvchilari
`BLOB_READ_WRITE_TOKEN`, `ADMIN_USER`, `ADMIN_PASSWORD`, `SESSION_SECRET`.

Eslatma: production'dagi `olimpiada-tahlil.html` ixchamlashtirilgan nusxa bo'lishi mumkin — deploy fayllariga qarang.
