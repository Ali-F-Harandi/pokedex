/* Pokédex core — one engine for every generation page.
   A page loads:  data/genN.js (DATA / TYPES / TYPECHART / EVOLUTIONS)
                  js/genN.js    (window.DEX_CONFIG — themes, sprite sets, labels)
                  js/core.js    (this file — defines the globals the shared
                                 moves / items / locations modules expect)
   Globals provided for the modules: state, PMAP, TYPE_COLOR, spriteURL, select,
   EVOLUTIONS (data file), MD / ITEMS / LOC1 / LOC2 (data files). */
(function () {
  'use strict';

  var CFG = window.DEX_CONFIG;
  if (!CFG) { throw new Error('DEX_CONFIG missing'); }

  /* ------------------------------------------------------------- globals */
  var POKEMON = DATA;
  var PMAP = {};
  POKEMON.forEach(function (p) { PMAP[p.id] = p; });

  var TYPE_COLOR = {
    normal: '#A8A77A', fire: '#EE8130', water: '#6390F0', electric: '#F7D02C', grass: '#7AC74C',
    ice: '#96D9D6', fighting: '#C22E28', poison: '#A33EA1', ground: '#E2BF65', flying: '#A98FF3',
    psychic: '#F95587', bug: '#A6B91A', rock: '#B6A136', ghost: '#735797', dragon: '#6F35FC',
    dark: '#705746', steel: '#B7B7CE'
  };

  var FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  var G = CFG.storePrefix || ('pkd_g' + CFG.gen + '_');

  /* -------------------------------------------------------------- state */
  var state = {
    lang: store('pkd_lang', 'fa') === 'en' ? 'en' : 'fa',
    sel: 1,
    theme: CFG.themes[0].key,
    set: CFG.themes[0].defSet,
    pal: 'dmg',
    text: null,
    textExplicit: false,
    setExplicit: false,
    shiny: false,
    anim: false,
    view: 'front',
    type: null,
    sort: 'id',
    q: '',
    favOnly: false,
    lcd: false,
    sound: true
  };
  var seen = {}, own = {}, fav = {};

  /* --------------------------------------------------------------- i18n */
  var I18N = {
    fa: {
      title: 'پوکیدکس',
      search: 'جست‌وجوی نام یا شماره…',
      sort: 'مرتب‌سازی',
      sorts: { id: 'شماره', en: 'نام انگلیسی', fa: 'نام فارسی', height: 'قد', weight: 'وزن', total: 'مجموع آمار' },
      allTypes: 'همهٔ تایپ‌ها',
      count: function (n) { return digits(n) + ' پوکمون'; },
      empty: 'پوکمونی با این مشخصات پیدا نشد.',
      no: 'شمارهٔ',
      genus: 'رده',
      height: 'قد', weight: 'وزن',
      m: 'متر', kg: 'کیلوگرم', ft: 'فوت', inch: 'اینچ', lb: 'پوند',
      desc: 'توضیح پوکیدکس',
      stats: 'آمار پایه',
      statNames: { hp: 'جان', atk: 'حمله', def: 'دفاع', spe: 'سرعت', spc: 'ویژه', spa: 'حملهٔ ویژه', spd: 'دفاع ویژه' },
      total: 'مجموع',
      weak: 'نقاط ضعف و مقاومت',
      weakNote: 'بر پایهٔ جدول اثربخشی نسل ' + digits(CFG.gen),
      evo: 'تکامل',
      noEvo: 'این پوکمون تکامل پیدا نمی‌کند.',
      front: 'نمای جلو', back: 'نمای پشت',
      cry: 'صدا',
      shiny: 'براق', anim: 'متحرک',
      own: 'دارم', fav: 'علاقه‌مندی', seen: 'دیده‌ام',
      prev: 'قبلی', next: 'بعدی',
      langBtn: 'English',
      soundOn: 'صدا: روشن', soundOff: 'صدا: خاموش',
      start: 'START', menu: 'منو',
      settings: 'تنظیمات',
      setGame: 'بازی', setSprite: 'اسپرایت', setPal: 'پالت', setText: 'متن پوکیدکس', setLcd: 'نمایشگر LCD',
      lcdOn: 'روشن', lcdOff: 'خاموش',
      status: 'وضعیت پوکیدکس',
      seenLabel: 'دیده', ownLabel: 'دارا', totalLabel: 'کل',
      data: 'اطلاعات پوکمون',
      catchRate: 'نرخ گرفتن', baseExp: 'امتیاز پایه', growth: 'نرخ رشد',
      gender: 'نسبت جنسیت', genderless: 'بی‌جنسیت', female: 'ماده', male: 'نر',
      egg: 'گروه تخم', hatch: 'چرخهٔ تخم‌گذاری', held: 'آیتم همراه', none: '—',
      growthNames: { 'medium-fast': 'متوسط سریع', 'medium-slow': 'متوسط کند', fast: 'سریع', slow: 'کند',
                     'slightly-fast': 'کمی سریع', 'slightly-slow': 'کمی کند', fluctuating: 'نوسانی' },
      eggNames: { monster: 'هیولا', water1: 'آب ۱', bug: 'حشره', flying: 'پرنده', field: 'میدانی', fairy: 'پری',
                  grass: 'گیاه', 'human-like': 'انسان‌نما', water2: 'آب ۲', water3: 'آب ۳', mineral: 'معدنی',
                  amorphous: 'بی‌شکل', 'no-eggs': 'بدون تخم', dragon: 'اژدها' },
      conds: { level: function (n) { return 'سطح ' + digits(n); }, trade: 'تبادل', item: 'استفاده از {i}',
               happiness: 'خوشحالی', day: ' (روز)', night: ' (شب)',
               stat: function (c) {
                 return c.cmp === 'gt' ? 'حمله بیشتر از دفاع' : c.cmp === 'lt' ? 'حمله کمتر از دفاع' : 'حمله برابر دفاع';
               } },
      items: { 'fire-stone': 'سنگ آتش', 'water-stone': 'سنگ آب', 'thunder-stone': 'سنگ صاعقه', 'moon-stone': 'سنگ ماه',
               'leaf-stone': 'سنگ برگ', 'sun-stone': 'سنگ خورشید', 'kings-rock': 'سنگ پادشاه', 'metal-coat': 'پوشش فلزی',
               'dragon-scale': 'پوستهٔ اژدها', 'up-grade': 'ارتقاگر', 'deep-sea-tooth': 'دندان اعماق',
               'deep-sea-scale': 'پوستهٔ اعماق' },
      arrowPrev: '▶', arrowNext: '◀', evoArrow: '←',
      types: { normal: 'نرمال', fire: 'آتش', water: 'آب', electric: 'الکتریک', grass: 'گیاهی', ice: 'یخ',
               fighting: 'مبارز', poison: 'سم', ground: 'زمین', flying: 'پرواز', psychic: 'روانی', bug: 'حشره',
               rock: 'سنگ', ghost: 'شبح', dragon: 'اژدها', dark: 'تاریک', steel: 'فولاد' },
      m_search: 'جست‌وجو', m_random: 'پوکمون تصادفی', m_cry: 'پخش صدا', m_game: 'بازی', m_set: 'اسپرایت',
      m_pal: 'پالت', m_text: 'متن پوکیدکس', m_shiny: 'اسپرایت براق', m_anim: 'اسپرایت متحرک', m_back: 'نما',
      m_lcd: 'نمایشگر LCD', m_fav: 'فقط علاقه‌مندی‌ها', m_sort: 'مرتب‌سازی', m_reset: 'پاک کردن دیده/دارا',
      m_lang: 'زبان', m_about: 'درباره / راهنما', m_home: 'صفحهٔ اصلی',
      menuTitle: 'منوی پوکیدکس',
      aboutTitle: 'درباره',
      aboutBody: 'پوکیدکس دوزبانه و کاملاً آفلاین. داده‌ها، اسپرایت‌ها و صداها در فایل‌های محلی کنار صفحه ذخیره شده‌اند و بدون اینترنت کار می‌کنند.',
      aboutKeys: '↑ ↓ مرور · / جست‌وجو · C صدا · T بازی · M حرکات · I آیتم‌ها · L مکان‌ها · S براق · A متحرک · B پشت · R تصادفی · P پالت · Esc بستن',
      aboutSeen: 'با انتخاب هر پوکمون، «دیده» ثبت می‌شود؛ با دکمهٔ «دارم» می‌توانید مجموعهٔ خود را علامت بزنید.',
      ok: 'باشه',
      resetDone: 'وضعیت پوکیدکس پاک شد.',
      footer: 'پروژهٔ هواداری و غیرتجاری. پوکمون © نینتندو / Creatures Inc. / GAME FREAK inc.'
    },
    en: {
      title: 'POKéDEX',
      search: 'Search name or number…',
      sort: 'Sort',
      sorts: { id: 'Number', en: 'English name', fa: 'Persian name', height: 'Height', weight: 'Weight', total: 'Base stat total' },
      allTypes: 'All types',
      count: function (n) { return n + ' Pokémon'; },
      empty: 'No Pokémon matches this filter.',
      no: 'No.',
      genus: 'Category',
      height: 'Height', weight: 'Weight',
      m: 'm', kg: 'kg', ft: 'ft', inch: 'in', lb: 'lb',
      desc: 'Pokédex entry',
      stats: 'Base stats',
      statNames: { hp: 'HP', atk: 'Attack', def: 'Defense', spe: 'Speed', spc: 'Special', spa: 'Sp. Atk', spd: 'Sp. Def' },
      total: 'Total',
      weak: 'Weaknesses & resistances',
      weakNote: 'Generation ' + CFG.gen + ' type chart',
      evo: 'Evolution',
      noEvo: 'This Pokémon does not evolve.',
      front: 'Front', back: 'Back',
      cry: 'Cry',
      shiny: 'Shiny', anim: 'Animated',
      own: 'Own', fav: 'Fav', seen: 'Seen',
      prev: 'Previous', next: 'Next',
      langBtn: 'فارسی',
      soundOn: 'Sound: on', soundOff: 'Sound: off',
      start: 'START', menu: 'MENU',
      settings: 'SETTINGS',
      setGame: 'Game', setSprite: 'Sprites', setPal: 'Palette', setText: 'Dex text', setLcd: 'LCD shader',
      lcdOn: 'ON', lcdOff: 'OFF',
      status: 'DEX STATUS',
      seenLabel: 'Seen', ownLabel: 'Owned', totalLabel: 'Total',
      data: 'Pokémon data',
      catchRate: 'Catch rate', baseExp: 'Base exp', growth: 'Growth rate',
      gender: 'Gender ratio', genderless: 'Genderless', female: 'Female', male: 'Male',
      egg: 'Egg groups', hatch: 'Hatch cycles', held: 'Held items', none: '—',
      growthNames: { 'medium-fast': 'Medium Fast', 'medium-slow': 'Medium Slow', fast: 'Fast', slow: 'Slow',
                     'slightly-fast': 'Slightly Fast', 'slightly-slow': 'Slightly Slow', fluctuating: 'Fluctuating' },
      eggNames: { monster: 'Monster', water1: 'Water 1', bug: 'Bug', flying: 'Flying', field: 'Field', fairy: 'Fairy',
                  grass: 'Grass', 'human-like': 'Human-Like', water2: 'Water 2', water3: 'Water 3', mineral: 'Mineral',
                  amorphous: 'Amorphous', 'no-eggs': 'No Eggs', dragon: 'Dragon' },
      conds: { level: function (n) { return 'Lv. ' + n; }, trade: 'Trade', item: 'Use {i}',
               happiness: 'Happiness', day: ' (day)', night: ' (night)',
               stat: function (c) {
                 return c.cmp === 'gt' ? 'Attack > Defense' : c.cmp === 'lt' ? 'Attack < Defense' : 'Attack = Defense';
               } },
      items: { 'fire-stone': 'Fire Stone', 'water-stone': 'Water Stone', 'thunder-stone': 'Thunder Stone', 'moon-stone': 'Moon Stone',
               'leaf-stone': 'Leaf Stone', 'sun-stone': 'Sun Stone', 'kings-rock': "King's Rock", 'metal-coat': 'Metal Coat',
               'dragon-scale': 'Dragon Scale', 'up-grade': 'Up-Grade', 'deep-sea-tooth': 'Deep Sea Tooth',
               'deep-sea-scale': 'Deep Sea Scale' },
      arrowPrev: '◀', arrowNext: '▶', evoArrow: '→',
      types: { normal: 'Normal', fire: 'Fire', water: 'Water', electric: 'Electric', grass: 'Grass', ice: 'Ice',
               fighting: 'Fighting', poison: 'Poison', ground: 'Ground', flying: 'Flying', psychic: 'Psychic', bug: 'Bug',
               rock: 'Rock', ghost: 'Ghost', dragon: 'Dragon', dark: 'Dark', steel: 'Steel' },
      m_search: 'Search', m_random: 'Random Pokémon', m_cry: 'Play cry', m_game: 'Game', m_set: 'Sprites',
      m_pal: 'Palette', m_text: 'Dex text', m_shiny: 'Shiny sprites', m_anim: 'Animated sprites', m_back: 'View',
      m_lcd: 'LCD shader', m_fav: 'Favourites only', m_sort: 'Sort', m_reset: 'Reset seen / owned',
      m_lang: 'Language', m_about: 'About / help', m_home: 'Home',
      menuTitle: 'POKéDEX MENU',
      aboutTitle: 'ABOUT',
      aboutBody: 'A bilingual, fully offline Pokédex. Data, sprites and cries live in local files next to the page — everything runs without internet.',
      aboutKeys: '↑ ↓ browse · / search · C cry · T game · M moves · I items · L locations · S shiny · A anim · B back · R random · P palette · Esc close',
      aboutSeen: 'Selecting a Pokémon marks it as Seen; use the Own button to track your collection.',
      ok: 'OK',
      resetDone: 'Dex status cleared.',
      footer: 'Fan-made, non-commercial project. Pokémon © Nintendo / Creatures Inc. / GAME FREAK inc.'
    }
  };

  /* ------------------------------------------------------------ helpers */
  function t(key) { return I18N[state.lang][key]; }
  function label(obj) { return obj ? (obj[state.lang] || obj.en) : ''; }

  function store(key, fallback) {
    try {
      var v = window.localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { window.localStorage.setItem(key, String(value)); } catch (e) { /* private mode */ }
  }
  function storeJSON(key, fallback) {
    try {
      var v = window.localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }

  function digits(value) {
    var s = String(value);
    return state.lang === 'fa' ? s.replace(/\d/g, function (d) { return FA_DIGITS[d]; }) : s;
  }
  function fmt(value, decimals) {
    var s = String(+Number(value).toFixed(decimals === undefined ? 1 : decimals));
    if (state.lang === 'fa') s = s.replace(/\d/g, function (d) { return FA_DIGITS[d]; }).replace('.', '٫');
    return s;
  }
  function pad(id) { return String(id).padStart(3, '0'); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function sym(name) { return String(name).replace(/([♀♂])/g, '<span class="sym">$1</span>'); }
  function toLatinDigits(s) {
    return s.replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
            .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); });
  }

  /* ------------------------------------------------------------ sprites */
  function buildSprite(id, o) {
    o = o || {};
    var set = CFG.sets[state.set] || CFG.sets[CFG.themes[0].defSet];
    var bank, ext = set.ext || '.png';
    var back = !!o.back;
    if (!set.color && set.pal) {
      var pair = set.pal[o.pal || state.pal] || set.pal[Object.keys(set.pal)[0]];
      bank = back ? pair[1] : pair[0];
    } else if (o.anim && set.anim && !back) {
      bank = set.anim; ext = '.webp';
    } else if (o.shiny && set.shiny) {
      bank = back ? (set.backShiny || set.back) : set.shiny;
    } else {
      bank = back ? set.back : set.front;
    }
    if (!bank) return '';
    return CFG.spriteBase + bank + '/' + id + ext;
  }
  function spriteURL(id, pal, back) { return buildSprite(id, { pal: pal, back: back, shiny: state.shiny }); }
  function spriteFor(id, o) { return buildSprite(id, o); }
  function cryURL(id) { return CFG.cryBase + id + '.ogg'; }

  window.__itemIconHint = function () {
    var set = CFG.sets[state.set];
    return set && set.color ? 'color' : 'gb';
  };

  /* -------------------------------------------------------------- theme */
  function themeOf(key) {
    for (var i = 0; i < CFG.themes.length; i++) if (CFG.themes[i].key === key) return CFG.themes[i];
    return CFG.themes[0];
  }
  function setOf(key) { return CFG.sets[key] || CFG.sets[CFG.themes[0].defSet]; }

  function applyTheme() {
    var th = themeOf(state.theme);
    document.body.classList.remove.apply(document.body.classList, CFG.themes.map(function (x) { return x.cls; }));
    document.body.classList.add(th.cls);
    document.body.classList.toggle('colorui', th.ui === 'color');
    if (!state.setExplicit || th.sets.indexOf(state.set) === -1) {
      state.set = th.defSet;
      save(G + 'set', state.set);
    }
    if (!state.textExplicit) state.text = th.text;
    document.body.dataset.theme = state.theme;
    document.body.dataset.set = state.set;
    if (typeof MovesUI !== 'undefined' && typeof th.moves === 'function') {
      try { var md = th.moves(); if (md) MovesUI.setGame(md); } catch (e) { /* ignore */ }
    }
    if (typeof LocUI !== 'undefined' && LocUI.syncGame) LocUI.syncGame();
    if (typeof ItemsUI !== 'undefined' && ItemsUI.syncIcons) ItemsUI.syncIcons();
  }

  function applyLcd() {
    document.body.classList.toggle('lcd', state.lcd);
    if (typeof ItemsUI !== 'undefined' && ItemsUI.syncIcons) ItemsUI.syncIcons();
  }

  /* ----------------------------------------------------------- filtering */
  var SORTS = {
    id: function (a, b) { return a.id - b.id; },
    en: function (a, b) { return a.name.localeCompare(b.name); },
    fa: function (a, b) { return a.fa.localeCompare(b.fa, 'fa'); },
    height: function (a, b) { return b.height_dm - a.height_dm; },
    weight: function (a, b) { return b.weight_hg - a.weight_hg; },
    total: function (a, b) { return totalOf(b) - totalOf(a); }
  };
  function totalOf(p) {
    var s = 0;
    CFG.statOrder.forEach(function (k) { s += p.stats[k] || 0; });
    return s;
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var qn = toLatinDigits(q).replace(/^#|^no\.?\s*/i, '');
    var list = POKEMON.filter(function (p) {
      if (state.type && p.types.indexOf(state.type) === -1) return false;
      if (state.favOnly && !fav[p.id]) return false;
      if (!q) return true;
      return p.name.toLowerCase().indexOf(q) !== -1 ||
             p.fa.indexOf(q) !== -1 ||
             String(p.id) === qn || pad(p.id) === qn;
    });
    return list.sort(SORTS[state.sort] || SORTS.id);
  }

  /* ------------------------------------------------------------- render */
  var el = {};
  function grab() {
    ['screen', 'title', 'subtitle', 'search', 'sort', 'sortLabel', 'typebar', 'count', 'grid', 'empty', 'detail',
     'settings', 'themeRow', 'setRow', 'palRow', 'palChips', 'textRow', 'btnLcd', 'setTitle', 'labGame', 'labSet', 'labPal',
     'labText', 'labLcd', 'favBtn', 'randBtn', 'prev', 'next', 'langBtn', 'soundBtn', 'startBtn', 'menuPop',
     'menuScrim', 'aboutWrap', 'aboutTitle', 'aboutBody', 'aboutKeys', 'aboutSeen', 'aboutOk', 'aboutClose',
     'menuTitle', 'cry', 'footNote'].forEach(function (id) { el[id] = document.getElementById(id); });
  }

  function typeBadge(ty) {
    return '<span class="type t-' + ty + '"><i class="dot"></i>' + t('types')[ty] + '</span>';
  }

  function renderTypebar() {
    var html = '<button class="chip" type="button" data-type="" aria-pressed="' + (state.type === null) + '">' + t('allTypes') + '</button>';
    TYPES.forEach(function (ty) {
      html += '<button class="chip t-' + ty + '" type="button" data-type="' + ty + '" aria-pressed="' + (state.type === ty) + '">' +
              '<i class="dot"></i>' + t('types')[ty] + '</button>';
    });
    el.typebar.innerHTML = html;
  }

  function renderGrid() {
    var list = filtered();
    el.count.textContent = t('count')(list.length);
    if (!list.length) {
      el.grid.innerHTML = '';
      el.empty.hidden = false;
      el.empty.textContent = t('empty');
      return;
    }
    el.empty.hidden = true;
    el.grid.innerHTML = list.map(function (p) {
      return '<button class="card' + (fav[p.id] ? ' is-fav' : '') + (own[p.id] ? ' is-own' : '') + '" type="button" data-id="' + p.id + '"' +
             (p.id === state.sel ? ' aria-current="true"' : '') + '>' +
        '<span class="card-num">No.' + pad(p.id) + '</span>' +
        '<span class="card-img"><img src="' + spriteFor(p.id, { shiny: state.shiny }) + '" alt="" loading="lazy"></span>' +
        '<span class="card-name-fa">' + esc(p.fa) + '</span>' +
        '<span class="card-name-en">' + sym(esc(p.name)) + '</span>' +
      '</button>';
    }).join('');
  }

  function markSelected(scroll) {
    var current = el.grid.querySelectorAll('.card[aria-current]');
    Array.prototype.forEach.call(current, function (n) { n.removeAttribute('aria-current'); });
    var node = el.grid.querySelector('.card[data-id="' + state.sel + '"]');
    if (node) {
      node.setAttribute('aria-current', 'true');
      if (scroll) node.scrollIntoView({ block: 'nearest' });
    }
  }

  function chipRow(items, current, attr) {
    return items.map(function (it) {
      return '<button class="chip' + (it.key === current ? ' on' : '') + '" type="button" ' + attr + '="' + it.key + '" aria-pressed="' + (it.key === current) + '">' +
             esc(it.label) + '</button>';
    }).join('');
  }

  function renderSettings() {
    el.setTitle.textContent = t('settings');
    el.labGame.textContent = t('setGame');
    el.labSet.textContent = t('setSprite');
    el.labPal.textContent = t('setPal');
    el.labText.textContent = t('setText');
    el.labLcd.textContent = t('setLcd');
    el.themeRow.innerHTML = chipRow(CFG.themes.map(function (th) { return { key: th.key, label: label(th.name) }; }), state.theme, 'data-theme');
    var th = themeOf(state.theme);
    el.setRow.innerHTML = chipRow(th.sets.map(function (k) { return { key: k, label: label(setOf(k).label) }; }), state.set, 'data-set');
    var set = setOf(state.set);
    if (set.pal) {
      el.palRow.hidden = false;
      el.palChips.innerHTML = chipRow(Object.keys(set.pal).map(function (k) {
        return { key: k, label: label(CFG.palettes[k]) };
      }), state.pal, 'data-pal');
    } else {
      el.palRow.hidden = true;
    }
    el.textRow.innerHTML = chipRow(CFG.textVersions.map(function (v) { return { key: v.key, label: label(v.label) }; }), state.text, 'data-text');
    el.btnLcd.textContent = state.lcd ? t('lcdOn') : t('lcdOff');
    el.btnLcd.setAttribute('aria-pressed', state.lcd);
    el.btnLcd.classList.toggle('on', state.lcd);
  }

  function factsHtml(p) {
    var fa = state.lang === 'fa';
    var genusPrimary = fa ? p.genus_fa : p.genus;
    var genusSecondary = fa ? p.genus : p.genus_fa;
    var hPrimary = fmt(p.height_dm / 10) + ' ' + t('m');
    var hSecondary = fa
      ? digits(p.ht_ft) + ' ' + t('ft') + ' ' + digits(p.ht_in) + ' ' + t('inch')
      : p.ht_ft + "'" + String(p.ht_in).padStart(2, '0') + '"';
    var wPrimary = fmt(p.weight_hg / 10) + ' ' + t('kg');
    var wSecondary = fmt(p.wt_lb) + ' ' + t('lb');
    function row(l, a, b, cls) {
      return '<div><dt>' + l + '</dt><dd>' + a + ' <span class="' + cls + '">· ' + b + '</span></dd></div>';
    }
    return '<dl class="facts">' +
      row(t('genus'), genusPrimary, genusSecondary, fa ? 'en' : 'fa') +
      row(t('height'), hPrimary, hSecondary, 'en') +
      row(t('weight'), wPrimary, wSecondary, 'en') +
    '</dl>';
  }

  function statsHtml(p) {
    var max = {};
    CFG.statOrder.forEach(function (k) {
      max[k] = Math.max.apply(null, POKEMON.map(function (q) { return q.stats[k] || 0; }));
    });
    var rows = CFG.statOrder.map(function (k) {
      var v = p.stats[k] || 0;
      var pct = Math.max(3, Math.round(v / max[k] * 100));
      return '<div class="stat"><span class="stat-label">' + t('statNames')[k] + '</span>' +
             '<div class="bar"><i class="s-' + k + '" style="width:' + pct + '%"></i></div>' +
             '<span class="stat-val">' + digits(v) + '</span></div>';
    }).join('');
    var maxTotal = Math.max.apply(null, POKEMON.map(totalOf));
    rows += '<div class="stat total"><span class="stat-label">' + t('total') + '</span>' +
            '<div class="bar"><i style="width:' + Math.round(totalOf(p) / maxTotal * 100) + '%"></i></div>' +
            '<span class="stat-val">' + digits(totalOf(p)) + '</span></div>';
    return '<section class="stats"><h3>' + t('stats') + '</h3>' + rows + '</section>';
  }

  function effectiveness(types) {
    var out = {};
    TYPES.forEach(function (att) {
      var m = 1;
      types.forEach(function (d) {
        var row = TYPECHART[att] || {};
        if (row[d] !== undefined) m *= row[d];
      });
      out[att] = m;
    });
    return out;
  }

  function weakHtml(p) {
    var w = effectiveness(p.types);
    var groups = [[4, '×4'], [2, '×2'], [0.5, '×½'], [0.25, '×¼'], [0, '×0']];
    var rows = '';
    groups.forEach(function (g) {
      var types = TYPES.filter(function (ty) { return w[ty] === g[0]; });
      if (!types.length) return;
      rows += '<div class="weak-row"><span class="mult">' + g[1] + '</span>' + types.map(typeBadge).join('') + '</div>';
    });
    return '<section class="weak"><h3>' + t('weak') + '</h3>' + rows +
           '<p class="muted">' + t('weakNote') + '</p></section>';
  }

  /* ------------------------------------------------------------ evolution */
  var EDGES = [];
  Object.keys(EVOLUTIONS.chains).forEach(function (k) {
    EVOLUTIONS.chains[k].edges.forEach(function (e) { EDGES.push(e); });
  });
  var EVO_FROM = {};
  EDGES.forEach(function (e) { (EVO_FROM[e.to] = EVO_FROM[e.to] || []).push(e); });
  var EVO_TO = {};
  EDGES.forEach(function (e) { (EVO_TO[e.from] = EVO_TO[e.from] || []).push(e); });

  function itemName(id) { return t('items')[id] || id; }
  function condText(c) {
    if (!c) return '';
    var C = t('conds');
    if (c.t === 'level') return C.level(c.lvl);
    if (c.t === 'use-item') return C.item.replace('{i}', itemName(c.item));
    if (c.t === 'trade') return c.item ? C.trade + ' + ' + itemName(c.item) : C.trade;
    if (c.t === 'happiness') return C.happiness + (c.time === 'day' ? C.day : c.time === 'night' ? C.night : '');
    if (c.t === 'stat') return C.stat(c) + ' · ' + C.level(c.lvl);
    return '';
  }

  function rootOf(id) {
    var guard = 0;
    while (EVO_FROM[id] && guard++ < 10) id = EVO_FROM[id][0].from;
    return id;
  }

  function evoHtml(id) {
    var root = rootOf(id);
    var levels = [[root]];
    var seenIds = {};
    seenIds[root] = true;
    var guard = 0;
    while (guard++ < 10) {
      var next = [];
      levels[levels.length - 1].forEach(function (pid) {
        (EVO_TO[pid] || []).forEach(function (e) {
          if (!seenIds[e.to]) { seenIds[e.to] = true; next.push(e.to); }
        });
      });
      if (!next.length) break;
      levels.push(next);
    }
    if (levels.length === 1) {
      return '<section class="evo"><h3>' + t('evo') + '</h3><p class="muted">' + t('noEvo') + '</p></section>';
    }
    var fa = state.lang === 'fa';
    var html = '<section class="evo"><h3>' + t('evo') + '</h3><div class="evo-chain">';
    levels.forEach(function (level, i) {
      html += '<div class="evo-level">';
      level.forEach(function (pid) {
        var p = PMAP[pid];
        var from = '';
        if (i > 0) {
          var edge = (EVO_FROM[pid] || []).filter(function (e) { return levels[i - 1].indexOf(e.from) !== -1; })[0];
          from = '<div class="evo-from"><span class="arrow">' + t('evoArrow') + '</span><span>' + condText(edge && edge.cond) + '</span></div>';
        }
        html += '<div class="evo-node">' + from +
          '<button class="evo-card" type="button" data-id="' + pid + '"' + (pid === id ? ' aria-current="true"' : '') + '>' +
            '<span class="evo-img"><img src="' + spriteFor(pid, { shiny: state.shiny }) + '" alt=""></span>' +
            '<span class="n">' + (fa ? esc(p.fa) : sym(esc(p.name))) + '</span>' +
            '<span class="e">' + (fa ? sym(esc(p.name)) : esc(p.fa)) + '</span>' +
          '</button></div>';
      });
      html += '</div>';
    });
    return html + '</div></section>';
  }

  /* ---------------------------------------------------------- data grid */
  function genderText(p) {
    if (p.genderRate === undefined || p.genderRate === null) return null;
    if (p.genderRate === -1) return t('genderless');
    var female = p.genderRate / 8 * 100;
    var male = 100 - female;
    return '<span class="sym">♀</span> ' + fmt(female, 1) + '% · <span class="sym">♂</span> ' + fmt(male, 1) + '%';
  }
  function heldText(p) {
    if (!p.heldItems) return null;
    var names = p.heldItems.filter(Boolean).map(function (id) { return heldItemName(id); });
    return names.length ? names.join(' · ') : t('none');
  }
  var HELD_NAMES = null;
  function heldItemName(id) {
    if (!HELD_NAMES) {
      HELD_NAMES = {};
      if (typeof ITEMS !== 'undefined') {
        ITEMS.forEach(function (it) {
          var name = state.lang === 'fa' ? (it.fa || it.en) : it.en;
          if (it.i) HELD_NAMES[it.i] = name;
          HELD_NAMES[it.k.toLowerCase().replace(/_/g, '-')] = name;
        });
      }
    }
    return HELD_NAMES[id] || t('items')[id] || id;
  }

  function dataHtml(p) {
    var rows = [];
    rows.push([t('catchRate'), digits(p.catch)]);
    rows.push([t('baseExp'), digits(p.baseExp)]);
    rows.push([t('growth'), t('growthNames')[p.growth] || p.growth]);
    var g = genderText(p);
    if (g) rows.push([t('gender'), g]);
    if (p.egg && p.egg.length) {
      rows.push([t('egg'), p.egg.map(function (e) { return t('eggNames')[e] || e; }).join(' · ')]);
    }
    if (p.hatch) rows.push([t('hatch'), digits(p.hatch)]);
    var h = heldText(p);
    if (h) rows.push([t('held'), h]);
    return '<section class="data"><h3>' + t('data') + '</h3><dl class="facts data-facts">' +
      rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') +
      '</dl></section>';
  }

  /* --------------------------------------------------------------- card */
  function statusHtml() {
    var seenCount = Object.keys(seen).length;
    var ownCount = Object.keys(own).length;
    var total = POKEMON.length;
    function row(l, v, cls) {
      return '<div class="st-row ' + cls + '"><span>' + l + '</span><b>' + digits(v) + '</b>' +
             '<div class="bar"><i style="width:' + Math.round(v / total * 100) + '%"></i></div></div>';
    }
    return '<div class="status"><h3>' + t('status') + '</h3>' +
      row(t('seenLabel'), seenCount, 'st-seen') +
      row(t('ownLabel'), ownCount, 'st-own') +
      row(t('totalLabel'), total, 'st-total') +
    '</div>';
  }

  function viewerButtons(p) {
    var set = setOf(state.set);
    var btns = '';
    btns += '<button class="chip" type="button" data-view="front" aria-pressed="' + (state.view === 'front') + '">' + t('front') + '</button>';
    btns += '<button class="chip" type="button" data-view="back" aria-pressed="' + (state.view === 'back') + '">' + t('back') + '</button>';
    if (set.shiny) {
      btns += '<button class="chip" type="button" data-shiny="1" aria-pressed="' + state.shiny + '">' + t('shiny') + '</button>';
    }
    if (set.anim) {
      btns += '<button class="chip" type="button" data-anim="1" aria-pressed="' + state.anim + '">' + t('anim') + '</button>';
    }
    btns += '<button class="chip" type="button" data-cry="1">' + t('cry') + '</button>';
    btns += '<button class="chip' + (own[p.id] ? ' on' : '') + '" type="button" data-own="1" aria-pressed="' + !!own[p.id] + '">' + t('own') + '</button>';
    btns += '<button class="chip' + (fav[p.id] ? ' on' : '') + '" type="button" data-fav="1" aria-pressed="' + !!fav[p.id] + '">' + t('fav') + '</button>';
    return btns;
  }

  function renderDetail(hop) {
    var p = PMAP[state.sel];
    if (!p) return;
    var fa = state.lang === 'fa';
    var primary = fa ? { cls: 'fa', text: esc(p.fa) } : { cls: 'en', text: sym(esc(p.name)) };
    var secondary = fa ? { cls: 'en', text: sym(esc(p.name)) } : { cls: 'fa', text: esc(p.fa) };
    var textEn = p.texts[state.text] || '';
    var textFa = (p.fa_texts && p.fa_texts[state.text]) || '';
    var descFa = '<p class="desc-fa" lang="fa" dir="rtl">' + esc(textFa) + '</p>';
    var descEn = '<p class="desc-en" lang="en" dir="ltr">' + esc(textEn) + '</p>';
    var moves = (typeof MovesUI !== 'undefined') ? MovesUI.sectionHTML(p) : '';
    var loc = (typeof LocUI !== 'undefined' && LocUI.sectionHTML) ? LocUI.sectionHTML(p) : '';

    el.detail.innerHTML =
      '<article class="detail">' +
        '<div class="d-top">' +
          '<div class="viewer">' +
            '<div class="stage" id="stage" data-view="' + state.view + '" data-zoom="' +
              ((CFG.zoom && CFG.zoom[state.view === 'back' ? 'back' : 'front']) || 4) + '">' +
              '<img id="sprite" src="' + spriteFor(p.id, { back: state.view === 'back', shiny: state.shiny, anim: state.anim }) + '" alt="' + esc(p.name) + '">' +
            '</div>' +
            '<div class="viewer-btns">' + viewerButtons(p) + '</div>' +
            statusHtml() +
          '</div>' +
          '<div class="d-head">' +
            '<div class="d-num">' + t('no') + ' ' + digits(pad(p.id)) + '</div>' +
            '<h2 class="d-name primary d-name-' + primary.cls + '">' + primary.text + '</h2>' +
            '<div class="d-name secondary d-name-' + secondary.cls + '">' + secondary.text + '</div>' +
            '<div class="d-types">' + p.types.map(typeBadge).join('') + '</div>' +
            factsHtml(p) +
          '</div>' +
        '</div>' +
        '<section class="desc"><h3>' + t('desc') + '</h3>' + (fa ? descFa + descEn : descEn + descFa) + '</section>' +
        statsHtml(p) +
        weakHtml(p) +
        evoHtml(p.id) +
        dataHtml(p) +
        moves + loc +
      '</article>';

    if (typeof MovesUI !== 'undefined') { try { MovesUI.wire(p); } catch (e) { /* ignore */ } }
    if (typeof LocUI !== 'undefined' && LocUI.wire) { try { LocUI.wire(p); } catch (e) { /* ignore */ } }

    if (hop) {
      var stage = document.getElementById('stage');
      if (stage) {
        stage.classList.add('hop');
        setTimeout(function () { stage.classList.remove('hop'); }, 500);
      }
    }
  }

  function updateToggles() {
    el.langBtn.textContent = t('langBtn');
    el.soundBtn.textContent = state.sound ? t('soundOn') : t('soundOff');
    el.soundBtn.setAttribute('aria-pressed', state.sound);
    el.prev.textContent = t('arrowPrev');
    el.next.textContent = t('arrowNext');
    el.prev.setAttribute('aria-label', t('prev'));
    el.next.setAttribute('aria-label', t('next'));
    el.favBtn.setAttribute('aria-pressed', state.favOnly);
    el.favBtn.classList.toggle('on', state.favOnly);
    el.favBtn.title = t('m_fav');
    el.randBtn.title = t('m_random');
    el.startBtn.querySelector('.start-lab').textContent = t('start');
    el.startBtn.querySelector('.start-sub').textContent = t('menu');
    if (el.footNote) el.footNote.textContent = t('footer');
  }

  function refreshMenuLabels() {
    el.menuTitle.textContent = t('menuTitle');
    var map = {
      search: t('m_search'), random: t('m_random'), cry: t('m_cry'),
      game: t('m_game') + ': ' + label(themeOf(state.theme).name),
      set: t('m_set') + ': ' + label(setOf(state.set).label),
      pal: t('m_pal') + ': ' + (setOf(state.set).pal ? label(CFG.palettes[state.pal]) : '—'),
      text: t('m_text') + ': ' + label((CFG.textVersions.filter(function (v) { return v.key === state.text; })[0] || {}).label),
      shiny: t('m_shiny') + ': ' + (state.shiny ? t('lcdOn') : t('lcdOff')),
      anim: t('m_anim') + ': ' + (state.anim ? t('lcdOn') : t('lcdOff')),
      back: t('m_back') + ': ' + (state.view === 'back' ? t('back') : t('front')),
      lcd: t('m_lcd') + ': ' + (state.lcd ? t('lcdOn') : t('lcdOff')),
      fav: t('m_fav') + ': ' + (state.favOnly ? t('lcdOn') : t('lcdOff')),
      sort: t('m_sort') + ': ' + t('sorts')[state.sort],
      reset: t('m_reset'), lang: t('m_lang') + ': ' + (state.lang === 'fa' ? 'فارسی' : 'English'),
      about: t('m_about'), home: t('m_home')
    };
    Array.prototype.forEach.call(el.menuPop.querySelectorAll('.m-item'), function (b) {
      var span = b.querySelector('.ml');
      if (span && map[b.dataset.act] !== undefined) span.textContent = map[b.dataset.act];
    });
  }

  function applyLang() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'fa' ? 'rtl' : 'ltr';
    document.body.classList.toggle('fa', state.lang === 'fa');
    document.title = label(CFG.pageTitle);
    el.title.textContent = label(CFG.brand);
    el.subtitle.textContent = label(themeOf(state.theme).tag);
    el.search.placeholder = t('search');
    el.search.setAttribute('aria-label', t('search'));
    el.sortLabel.textContent = t('sort');
    el.sort.innerHTML = Object.keys(t('sorts')).map(function (k) {
      return '<option value="' + k + '"' + (k === state.sort ? ' selected' : '') + '>' + t('sorts')[k] + '</option>';
    }).join('');
    el.aboutTitle.textContent = t('aboutTitle');
    el.aboutBody.textContent = t('aboutBody');
    el.aboutKeys.textContent = t('aboutKeys');
    el.aboutSeen.textContent = t('aboutSeen');
    el.aboutOk.textContent = t('ok');
    updateToggles();
    renderTypebar();
    renderSettings();
    renderGrid();
    renderDetail(false);
    refreshMenuLabels();
    if (typeof MovesUI !== 'undefined') { try { MovesUI.applyLang(); } catch (e) { /* ignore */ } }
    if (typeof ItemsUI !== 'undefined') { try { ItemsUI.applyLang(); } catch (e) { /* ignore */ } }
    if (typeof LocUI !== 'undefined') { try { LocUI.applyLang(); } catch (e) { /* ignore */ } }
  }

  /* ------------------------------------------------------------ actions */
  function playCry(id) {
    if (!state.sound) return;
    try { el.cry.pause(); } catch (e) { /* ignore */ }
    el.cry.src = cryURL(id);
    el.cry.volume = 0.5;
    var playing = el.cry.play();
    if (playing && typeof playing.catch === 'function') playing.catch(function () {});
  }

  function markSeen(id) {
    if (seen[id]) return;
    seen[id] = 1;
    saveJSON(G + 'seen', Object.keys(seen));
  }

  function select(id, options) {
    if (!PMAP[id]) return;
    options = options || {};
    state.sel = id;
    save(G + 'sel', id);
    markSeen(id);
    markSelected(true);
    renderDetail(options.hop !== false);
    if (options.cry !== false) playCry(id);
    if (history.replaceState) history.replaceState(null, '', '#' + id);
    if (options.scrollDetail && window.matchMedia('(max-width: 900px)').matches) {
      el.detail.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function step(dir) {
    var list = filtered();
    if (!list.length) return;
    var idx = list.findIndex(function (p) { return p.id === state.sel; });
    var next = idx === -1 ? (dir > 0 ? 0 : list.length - 1) : (idx + dir + list.length) % list.length;
    select(list[next].id);
  }

  function randomPick() {
    var list = filtered();
    if (!list.length) list = POKEMON;
    var pick = list[Math.floor(Math.random() * list.length)];
    select(pick.id);
  }

  function toggleOwn(id) {
    if (own[id]) delete own[id]; else { own[id] = 1; seen[id] = 1; }
    saveJSON(G + 'own', Object.keys(own));
    saveJSON(G + 'seen', Object.keys(seen));
    renderDetail(false);
    renderGrid();
  }
  function toggleFav(id) {
    if (fav[id]) delete fav[id]; else fav[id] = 1;
    saveJSON(G + 'fav', Object.keys(fav));
    renderDetail(false);
    renderGrid();
  }

  function setTheme(key) {
    if (state.theme === key) return;
    state.theme = key;
    save(G + 'theme', key);
    applyTheme();
    renderSettings();
    applyLang();
  }
  function setSet(key) {
    if (state.set === key) return;
    state.set = key;
    state.setExplicit = true;
    save(G + 'set', key);
    save(G + 'color', setOf(key).color ? 'color' : 'mono');
    applyTheme();
    renderSettings();
    renderGrid();
    renderDetail(false);
  }
  function setPal(key) {
    state.pal = key;
    save(G + 'pal', key);
    renderSettings();
    renderGrid();
    renderDetail(false);
  }
  function setText(key) {
    state.text = key;
    state.textExplicit = true;
    save(G + 'text', key);
    renderSettings();
    renderDetail(false);
    refreshMenuLabels();
  }
  function toggleLcd() {
    state.lcd = !state.lcd;
    save(G + 'lcd', state.lcd ? '1' : '0');
    applyLcd();
    renderSettings();
    refreshMenuLabels();
  }
  function toggleShiny() {
    if (!setOf(state.set).shiny) return;
    state.shiny = !state.shiny;
    save(G + 'shiny', state.shiny ? '1' : '0');
    renderGrid();
    renderDetail(true);
    refreshMenuLabels();
  }
  function toggleAnim() {
    if (!setOf(state.set).anim) return;
    state.anim = !state.anim;
    if (state.anim) state.view = 'front';
    save(G + 'anim', state.anim ? '1' : '0');
    renderDetail(true);
    refreshMenuLabels();
  }
  function toggleView() {
    state.view = state.view === 'back' ? 'front' : 'back';
    if (state.view === 'back') state.anim = false;
    renderDetail(true);
    refreshMenuLabels();
  }
  function toggleLang() {
    state.lang = state.lang === 'fa' ? 'en' : 'fa';
    save('pkd_lang', state.lang);
    applyLang();
  }
  function toggleSound() {
    state.sound = !state.sound;
    save('pkd_sound', state.sound ? '1' : '0');
    updateToggles();
  }
  function cycleSort() {
    var keys = Object.keys(t('sorts'));
    state.sort = keys[(keys.indexOf(state.sort) + 1) % keys.length];
    save(G + 'sort', state.sort);
    el.sort.value = state.sort;
    renderGrid();
    refreshMenuLabels();
  }
  function resetStatus() {
    seen = {}; own = {};
    saveJSON(G + 'seen', []); saveJSON(G + 'own', []);
    renderDetail(false);
  }

  /* --------------------------------------------------------------- menu */
  function menuOpen() { return !el.menuPop.classList.contains('hidden'); }
  function openMenu() {
    refreshMenuLabels();
    el.menuPop.classList.remove('hidden');
    el.menuScrim.classList.remove('hidden');
  }
  function closeMenu() {
    el.menuPop.classList.add('hidden');
    el.menuScrim.classList.add('hidden');
  }
  function openAbout() { el.aboutWrap.classList.remove('hidden'); }
  function closeAbout() { el.aboutWrap.classList.add('hidden'); }

  function menuAction(act) {
    closeMenu();
    switch (act) {
      case 'search': el.search.focus(); el.search.select(); break;
      case 'random': randomPick(); break;
      case 'cry': playCry(state.sel); break;
      case 'game': {
        var keys = CFG.themes.map(function (x) { return x.key; });
        setTheme(keys[(keys.indexOf(state.theme) + 1) % keys.length]);
        break;
      }
      case 'set': {
        var sets = themeOf(state.theme).sets;
        setSet(sets[(sets.indexOf(state.set) + 1) % sets.length]);
        break;
      }
      case 'pal': {
        var pals = Object.keys(setOf(state.set).pal || {});
        if (pals.length) setPal(pals[(pals.indexOf(state.pal) + 1) % pals.length]);
        break;
      }
      case 'text': {
        var vs = CFG.textVersions.map(function (v) { return v.key; });
        setText(vs[(vs.indexOf(state.text) + 1) % vs.length]);
        break;
      }
      case 'shiny': toggleShiny(); break;
      case 'anim': toggleAnim(); break;
      case 'back': toggleView(); break;
      case 'lcd': toggleLcd(); break;
      case 'fav': state.favOnly = !state.favOnly; save(G + 'favonly', state.favOnly ? '1' : '0'); updateToggles(); renderGrid(); break;
      case 'sort': cycleSort(); break;
      case 'reset': resetStatus(); break;
      case 'lang': toggleLang(); break;
      case 'about': openAbout(); break;
      case 'home': window.location.href = 'index.html'; break;
      default: break;
    }
  }

  /* -------------------------------------------------------------- events */
  function bind() {
    el.grid.addEventListener('click', function (e) {
      var card = e.target.closest('.card');
      if (card) select(+card.dataset.id, { scrollDetail: true });
    });
    el.typebar.addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      var type = chip.dataset.type || null;
      state.type = state.type === type ? null : type;
      renderTypebar();
      renderGrid();
    });
    el.search.addEventListener('input', function () { state.q = el.search.value; renderGrid(); });
    el.sort.addEventListener('change', function () { state.sort = el.sort.value; save(G + 'sort', state.sort); renderGrid(); refreshMenuLabels(); });
    el.themeRow.addEventListener('click', function (e) {
      var b = e.target.closest('[data-theme]');
      if (b) setTheme(b.dataset.theme);
    });
    el.setRow.addEventListener('click', function (e) {
      var b = e.target.closest('[data-set]');
      if (b) setSet(b.dataset.set);
    });
    el.palChips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pal]');
      if (b) setPal(b.dataset.pal);
    });
    el.textRow.addEventListener('click', function (e) {
      var b = e.target.closest('[data-text]');
      if (b) setText(b.dataset.text);
    });
    el.btnLcd.addEventListener('click', toggleLcd);
    el.favBtn.addEventListener('click', function () {
      state.favOnly = !state.favOnly;
      save(G + 'favonly', state.favOnly ? '1' : '0');
      updateToggles();
      renderGrid();
    });
    el.randBtn.addEventListener('click', randomPick);
    el.prev.addEventListener('click', function () { step(-1); });
    el.next.addEventListener('click', function () { step(1); });
    el.langBtn.addEventListener('click', toggleLang);
    el.soundBtn.addEventListener('click', toggleSound);
    el.startBtn.addEventListener('click', function () { menuOpen() ? closeMenu() : openMenu(); });
    el.menuScrim.addEventListener('click', closeMenu);
    el.menuPop.addEventListener('click', function (e) {
      var b = e.target.closest('.m-item');
      if (b && b.dataset.act) menuAction(b.dataset.act);
    });
    el.aboutOk.addEventListener('click', closeAbout);
    el.aboutClose.addEventListener('click', closeAbout);
    el.aboutWrap.addEventListener('click', function (e) { if (e.target === el.aboutWrap) closeAbout(); });

    el.detail.addEventListener('click', function (e) {
      var node = e.target.closest('button');
      if (!node) return;
      if (node.dataset.view) { state.view = node.dataset.view; if (state.view === 'back') state.anim = false; renderDetail(true); refreshMenuLabels(); }
      else if (node.dataset.shiny) toggleShiny();
      else if (node.dataset.anim) toggleAnim();
      else if (node.dataset.cry) playCry(state.sel);
      else if (node.dataset.own) toggleOwn(state.sel);
      else if (node.dataset.fav) toggleFav(state.sel);
      else if (node.dataset.id) select(+node.dataset.id);
    });

    document.addEventListener('keydown', function (e) {
      if (e.target && e.target.matches && e.target.matches('input,select,textarea')) {
        if (e.key === 'Escape') e.target.blur();
        return;
      }
      if (e.key === 'Escape') { closeMenu(); closeAbout(); return; }
      if (!el.aboutWrap.classList.contains('hidden')) return;
      var k = e.key.toLowerCase();
      if (k === 'arrowdown' || k === 'arrowright') { e.preventDefault(); step(1); }
      else if (k === 'arrowup' || k === 'arrowleft') { e.preventDefault(); step(-1); }
      else if (k === '/') { e.preventDefault(); el.search.focus(); }
      else if (k === 'c') playCry(state.sel);
      else if (k === 't') menuAction('game');
      else if (k === 's') toggleShiny();
      else if (k === 'a') toggleAnim();
      else if (k === 'b') toggleView();
      else if (k === 'r') randomPick();
      else if (k === 'p') menuAction('pal');
      else if (k === 'f') menuAction('fav');
    });

    // tap / swipe on the sprite
    var stage = null, startX = 0, startY = 0, moved = false;
    el.detail.addEventListener('pointerdown', function (e) {
      stage = e.target.closest('#stage');
      if (!stage) return;
      startX = e.clientX; startY = e.clientY; moved = false;
    });
    el.detail.addEventListener('pointermove', function (e) {
      if (!stage) return;
      if (Math.abs(e.clientX - startX) > 24 || Math.abs(e.clientY - startY) > 24) moved = true;
    });
    el.detail.addEventListener('pointerup', function (e) {
      if (!stage) return;
      var dx = e.clientX - startX;
      stage = null;
      if (moved && Math.abs(dx) > 40) { step(dx < 0 ? 1 : -1); return; }
      if (!moved) toggleView();
    });
  }

  /* ---------------------------------------------------------------- boot */
  function init() {
    grab();
    state.theme = store(G + 'theme', state.theme);
    if (!themeOf(state.theme) || themeOf(state.theme).key !== state.theme) state.theme = CFG.themes[0].key;
    var savedSet = store(G + 'set', null);
    if (savedSet && CFG.sets[savedSet]) { state.set = savedSet; state.setExplicit = true; }
    var savedPal = store(G + 'pal', null);
    if (savedPal && CFG.palettes[savedPal]) state.pal = savedPal;
    var savedText = store(G + 'text', null);
    if (savedText) { state.text = savedText; state.textExplicit = true; }
    state.shiny = store(G + 'shiny', '0') === '1';
    state.anim = store(G + 'anim', '0') === '1';
    state.lcd = store(G + 'lcd', '0') === '1';
    state.favOnly = store(G + 'favonly', '0') === '1';
    state.sort = store(G + 'sort', 'id');
    if (!t('sorts')[state.sort]) state.sort = 'id';
    state.sound = store('pkd_sound', '1') === '1';
    (storeJSON(G + 'seen', []) || []).forEach(function (id) { seen[id] = 1; });
    (storeJSON(G + 'own', []) || []).forEach(function (id) { own[id] = 1; });
    (storeJSON(G + 'fav', []) || []).forEach(function (id) { fav[id] = 1; });

    var hash = parseInt((window.location.hash || '').replace('#', ''), 10);
    var savedSel = parseInt(store(G + 'sel', '1'), 10);
    state.sel = PMAP[hash] ? hash : (PMAP[savedSel] ? savedSel : 1);

    if (el.settings && window.matchMedia('(max-width: 700px)').matches) el.settings.removeAttribute('open');

    bind();
    applyTheme();
    applyLcd();
    applyLang();
    markSeen(state.sel);
    if (state.sel !== 1 || hash) markSelected(false);
  }

  /* helpers the shared modules expect from the page (same contract as before) */
  function faD(n) {
    return String(n).replace(/[0-9]/g, function (d) { return FA_DIGITS[+d]; })
                    .replace(/\./g, '٫').replace(/%/g, '٪');
  }
  function pad3(n) { return String(n).padStart(3, '0'); }
  function tpl(s, obj) {
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return obj[k] !== undefined ? obj[k] : m; });
  }
  window.esc = esc;
  window.faD = faD;
  window.pad3 = pad3;
  window.tpl = tpl;
  window.num = function (n) { return state.lang === 'fa' ? faD(n) : String(n); };
  window.t = function (k) {
    var v = String(k).split('.').reduce(function (o, p) { return o && o[p]; }, I18N[state.lang]);
    return v === undefined ? k : v;
  };

  // expose the globals the shared modules rely on
  window.state = state;
  window.PMAP = PMAP;
  window.TYPE_COLOR = TYPE_COLOR;
  window.TYPE_ORDER = TYPES;
  window.spriteURL = spriteURL;
  window.select = select;
  window.DexApp = { init: init, select: select, step: step, random: randomPick, applyLang: applyLang };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
