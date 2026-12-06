# Pokédex — bilingual, offline, era-authentic

**English** · [فارسی](#فارسی)

An offline Pokédex that runs straight from `index.html` — no build step, no server, no internet.
Every generation has its own page with a per-game theme, that game's own sprites and dex texts, and
the mechanics of that era (types, base stats, type chart, evolution rules).

| Page | Games | Pokémon |
|------|-------|---------|
| [`gen1.html`](gen1.html) | Red · Blue · Green (Japan) · Yellow | 151 |
| [`gen2.html`](gen2.html) | Gold · Silver · Crystal | 251 |
| [`index.html`](index.html) | catalogue of all generations | — |

Generations III and IV are planned; the catalogue already reserves their cards.

## Features

- **Per-game theming** — the device shell, the LCD palette and the accent colour follow the selected game
  (Red/Blue/Green on the original Game Boy palette, Yellow on the GBC cream screen, Gold/Silver/Crystal on their own).
- **Sprite sets** — Gen 1: Red/Blue mono (Game Boy + Pocket palettes), Red/Blue **colourised**, **Japanese Green**, Yellow (colour + mono).
  Gen 2: Gold, Silver, Crystal — each with back sprites, **shiny** variants and Crystal's **animated** battle sprites.
- **Authentic game data** — types, base stats, catch rate, base exp, growth rate, evolutions, height/weight and the
  type chart come from the [pret](https://github.com/pret) disassemblies of the original games, not from modern data:
  Gen 1 uses the five-stat system and the Gen 1 chart (Clefairy is Normal, Magnemite is Electric only);
  Gen 2 uses Dark/Steel, the split special stats and the Gen 2 chart.
- **Per-version dex texts** — Red/Blue vs Yellow, Gold vs Silver vs Crystal, in English and Persian.
- **Moves Dex** — per-game learnsets (level-up / TM·HM / egg / tutor), TM/HM list, move cards, search and filters.
- **Item Dex** — every bag item of the era with icons, prices and per-game availability.
- **Location Dex / How to catch** — wild encounter tables with authentic slot percentages, fishing, headbutt,
  swarms, gifts, trades, Game Corner prizes and fixed encounters, per game.
- **Quality of life** — START menu, keyboard shortcuts, search / type filter / sort, favourites, random Pokémon,
  seen & owned counters (DEX STATUS), tap-or-swipe sprite, optional LCD shader, deep links (`gen1.html#25`),
  and every setting remembered between visits.
- **Bilingual** — full Persian (RTL, Persian digits) and English, switchable at any time.

### Keyboard

`↑ ↓` browse · `/` search · `C` cry · `T` game · `M` moves · `I` items · `L` locations · `S` shiny ·
`A` animated · `B` front/back · `R` random · `P` palette · `F` favourites · `Esc` close

## Layout

```
index.html          generation catalogue
gen1.html gen2.html one page per generation
css/core.css        device + LCD design, shared components
css/themes.css      per-game themes
css/landing.css     catalogue page
css/moves.css css/items.css css/locations.css   shared module styles
js/core.js          the engine (state, rendering, i18n, modules glue)
js/gen1.js js/gen2.js   per-generation configuration (themes, sprite sets, labels)
js/landing.js       catalogue page
js/moves-module.js js/items-module.js js/locations-module.js js/locations-module2.js   shared modules
data/gen1.js data/gen2.js   generated game data (pret + Persian translations)
data/moves-*.js data/items-data.js data/locations-*.js   module data
assets/sprites/…    every sprite bank (front / back / shiny / animated)
assets/cries/…      cries 1–251
assets/itemicons/…  item icons (colour + Game Boy style)
assets/fonts/…      Press Start 2P, Sorena Pixel, Vazirmatn
tools/              data builders (see below)
```

## Rebuilding the data

```bash
python3 tools/fetch_sources.py     # downloads pret/pokered, pokeyellow, pokegold, pokecrystal
python3 tools/build_gen1.py        # -> data/gen1.js
python3 tools/build_gen2.py        # -> tools/data/gen2.json (authentic Gen II extract)
python3 tools/emit_gen2.py         # -> data/gen2.js (adds the Persian translations)
```

The builders read the disassemblies from `tools/.cache/src` (override with `POKEDEX_SRC`).

## Credits

- Game data, sprites and cries: the [pret](https://github.com/pret) disassemblies and [PokeAPI](https://github.com/PokeAPI)
  sprite/cry mirrors. Persian names, genus and dex entries are hand-written translations.
- Fonts: Press Start 2P (SIL OFL), Sorena Pixel (SIL OFL), Vazirmatn (SIL OFL).

Fan-made, non-commercial project. Pokémon © Nintendo / Creatures Inc. / GAME FREAK inc.

---

## فارسی

پوکیدکس دوزبانه و کاملاً آفلاین که مستقیماً از `index.html` اجرا می‌شود — بدون سرور و بدون اینترنت.
هر نسل صفحهٔ خودش را دارد با تم اختصاصی هر بازی، اسپرایت‌ها و متن‌های همان نسخه، و مکانیک‌های اصیل همان دوره
(تایپ‌ها، آمار پایه، جدول اثربخشی و قوانین تکامل).

| صفحه | بازی‌ها | پوکمون |
|------|---------|--------|
| [`gen1.html`](gen1.html) | قرمز · آبی · سبز (ژاپن) · زرد | ۱۵۱ |
| [`gen2.html`](gen2.html) | طلایی · نقره‌ای · کریستال | ۲۵۱ |
| [`index.html`](index.html) | کاتالوگ نسل‌ها | — |

### امکانات

- **تم اختصاصی هر بازی** — بدنهٔ دستگاه، پالت نمایشگر و رنگ تأکیدی با بازی انتخاب‌شده عوض می‌شود.
- **مجموعهٔ اسپرایت‌ها** — نسل اول: قرمز/آبی تک‌رنگ (پالت گیم‌بوی و پاکت)، قرمز/آبی **رنگی**، **نسخهٔ ژاپنی سبز**، زرد (رنگی و تک‌رنگ).
  نسل دوم: طلایی، نقره‌ای و کریستال — هرکدام با نمای پشت، نسخهٔ **براق** و اسپرایت‌های **متحرک** کریستال.
- **دادهٔ اصیل بازی‌ها** — تایپ، آمار پایه، نرخ گرفتن، امتیاز پایه، نرخ رشد، تکامل، قد و وزن و جدول اثربخشی از دیس‌اسمبلی‌های
  [pret](https://github.com/pret) استخراج شده‌اند، نه از داده‌های مدرن: نسل اول با پنج آمار و جدول نسل اول
  (کلیفیری نرمال است و مگنمایت فقط الکتریک)؛ نسل دوم با تایپ‌های تاریک/فولاد و آمار ویژهٔ تفکیک‌شده.
- **متن پوکیدکس هر نسخه** — قرمز/آبی یا زرد؛ طلایی، نقره‌ای یا کریستال — به انگلیسی و فارسی.
- **دکس حرکات** — حرکات هر بازی (سطح، TM/HM، تخم، آموزش‌دهنده)، فهرست TM/HM و کارت هر حرکت.
- **دکس آیتم‌ها** — همهٔ آیتم‌های کیف با آیکون، قیمت و وضعیت عرضه در هر بازی.
- **دکس مکان‌ها / چطور بگیریم** — جدول برخوردهای وحشی با درصدهای اصیل، ماهیگیری، تکاندن درخت، گله‌ها، هدیه‌ها، تبادل‌ها، جوایز گیم‌کرنر و برخوردهای ثابت.
- **کوالیتی‌اف‌لایف** — منوی START، کلیدهای میانبر، جست‌وجو، فیلتر تایپ، مرتب‌سازی، علاقه‌مندی‌ها، پوکمون تصادفی،
  شمارندهٔ دیده/دارا، لمس یا کشیدن روی اسپرایت، شیدر LCD اختیاری، لینک مستقیم (`gen1.html#25`) و ذخیرهٔ همهٔ تنظیمات.
- **دوزبانه** — فارسی کامل (راست‌به‌چپ با ارقام فارسی) و انگلیسی، قابل تغییر در هر لحظه.

### کلیدها

`↑ ↓` مرور · `/` جست‌وجو · `C` صدا · `T` بازی · `M` حرکات · `I` آیتم‌ها · `L` مکان‌ها · `S` براق ·
`A` متحرک · `B` جلو/پشت · `R` تصادفی · `P` پالت · `F` علاقه‌مندی‌ها · `Esc` بستن

### بازسازی داده‌ها

```bash
python3 tools/fetch_sources.py
python3 tools/build_gen1.py
python3 tools/build_gen2.py
python3 tools/emit_gen2.py
```

پروژهٔ هواداری و غیرتجاری. پوکمون © نینتندو / Creatures Inc. / GAME FREAK inc.
