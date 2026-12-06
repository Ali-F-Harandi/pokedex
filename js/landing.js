/* Landing page — generation catalogue (bilingual, offline). */
(function () {
  'use strict';

  var FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  var I18N = {
    fa: {
      title: 'پوکیدکس',
      sub: 'کاتالوگ نسل‌ها · کاملاً آفلاین',
      intro: 'پوکیدکس دوزبانه و آفلاین برای همهٔ نسل‌ها. هر نسل صفحهٔ خودش را دارد با تم، اسپرایت و متن‌های مخصوص هر بازی — به‌همراه حرکات، آیتم‌ها و مکان‌های همان نسل.',
      lang: 'English',
      count: function (n) { return digits(n) + ' پوکمون'; },
      open: 'باز کردن پوکیدکس',
      soon: 'به‌زودی',
      gens: [
        { no: 'GEN I', name: 'نسل اول', href: 'gen1.html', count: 151,
          games: ['قرمز', 'آبی', 'سبز (ژاپن)', 'زرد'],
          sprites: ['gen1-rb-dmg', 'gen1-yellow'],
          ids: [1, 4, 7, 25, 133, 151],
          desc: 'چهار بازی گیم‌بوی: اسپرایت‌های اصلی Red/Blue، نسخهٔ ژاپنی Green و Yellow، به‌همراه اسپرایت‌های رنگی.' },
        { no: 'GEN II', name: 'نسل دوم', href: 'gen2.html', count: 251,
          games: ['طلایی', 'نقره‌ای', 'کریستال'],
          sprites: ['gen2-gold', 'gen2-crystal'],
          ids: [152, 155, 158, 249, 250, 251],
          desc: 'سه بازی گیم‌بوی کالر: اسپرایت‌های براق، اسپرایت‌های متحرک کریستال و متن‌های هر سه نسخه.' },
        { no: 'GEN III', name: 'نسل سوم', soon: true, games: ['یاقوت', 'یاقوت کبود', 'زمرد', 'آتشین', 'برگی'],
          desc: 'در حال ساخت.' },
        { no: 'GEN IV', name: 'نسل چهارم', soon: true, games: ['الماس', 'مروارید', 'پلاتین', 'قلب طلایی', 'نقره‌ای روح'],
          desc: 'در حال ساخت.' }
      ],
      foot: 'پروژهٔ هواداری و غیرتجاری. پوکمون © نینتندو / Creatures Inc. / GAME FREAK inc.'
    },
    en: {
      title: 'POKéDEX',
      sub: 'Generation catalogue · 100% offline',
      intro: 'A bilingual, fully offline Pokédex for every generation. Each generation has its own page with a per-game theme, sprites and dex texts — plus that generation’s moves, items and locations.',
      lang: 'فارسی',
      count: function (n) { return n + ' Pokémon'; },
      open: 'Open the Pokédex',
      soon: 'Coming soon',
      gens: [
        { no: 'GEN I', name: 'Generation I', href: 'gen1.html', count: 151,
          games: ['Red', 'Blue', 'Green (Japan)', 'Yellow'],
          sprites: ['gen1-rb-dmg', 'gen1-yellow'],
          ids: [1, 4, 7, 25, 133, 151],
          desc: 'The four Game Boy games: the original Red/Blue sprites, the Japanese Green version and Yellow, plus the colourised set.' },
        { no: 'GEN II', name: 'Generation II', href: 'gen2.html', count: 251,
          games: ['Gold', 'Silver', 'Crystal'],
          sprites: ['gen2-gold', 'gen2-crystal'],
          ids: [152, 155, 158, 249, 250, 251],
          desc: 'The three Game Boy Color games: shiny sprites, Crystal’s animated sprites and each version’s own dex text.' },
        { no: 'GEN III', name: 'Generation III', soon: true, games: ['Ruby', 'Sapphire', 'Emerald', 'FireRed', 'LeafGreen'],
          desc: 'In progress.' },
        { no: 'GEN IV', name: 'Generation IV', soon: true, games: ['Diamond', 'Pearl', 'Platinum', 'HeartGold', 'SoulSilver'],
          desc: 'In progress.' }
      ],
      foot: 'Fan-made, non-commercial project. Pokémon © Nintendo / Creatures Inc. / GAME FREAK inc.'
    }
  };

  var state = { lang: 'fa' };
  try { state.lang = window.localStorage.getItem('pkd_lang') === 'en' ? 'en' : 'fa'; } catch (e) { /* ignore */ }

  function digits(v) {
    var s = String(v);
    return state.lang === 'fa' ? s.replace(/\d/g, function (d) { return FA_DIGITS[d]; }) : s;
  }
  function t(key) { return I18N[state.lang][key]; }

  function cardHtml(g) {
    var sprites = '';
    if (g.ids) {
      sprites = '<div class="gen-sprites">' + g.ids.map(function (id, i) {
        var bank = g.sprites[i % g.sprites.length];
        return '<span><img src="assets/sprites/' + bank + '/' + id + '.png" alt="" loading="lazy"></span>';
      }).join('') + '</div>';
    }
    var games = '<div class="gen-games">' + g.games.map(function (x) {
      return '<span class="gen-game">' + x + '</span>';
    }).join('') + '</div>';
    var tag = g.soon ? 'div' : 'a';
    var attrs = g.soon ? '' : ' href="' + g.href + '"';
    return '<' + tag + ' class="gen-card' + (g.soon ? ' is-soon' : '') + '"' + attrs + '>' +
      '<div class="gen-top"><span class="gen-no">' + g.no + '</span>' +
        '<span class="gen-name">' + g.name + '</span>' +
        (g.count ? '<span class="gen-count">' + t('count')(g.count) + '</span>' : '') +
      '</div>' +
      sprites + games +
      '<p class="gen-desc">' + g.desc + '</p>' +
      '<span class="gen-go">' + (g.soon ? t('soon') : t('open')) + '</span>' +
    '</' + tag + '>';
  }

  function render() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'fa' ? 'rtl' : 'ltr';
    document.title = state.lang === 'fa' ? 'پوکیدکس | Pokédex' : 'Pokédex | پوکیدکس';
    document.getElementById('title').textContent = t('title');
    document.getElementById('subtitle').textContent = t('sub');
    document.getElementById('intro').textContent = t('intro');
    document.getElementById('gens').innerHTML = t('gens').map(cardHtml).join('');
    document.getElementById('langBtn').textContent = t('lang');
    document.getElementById('footNote').textContent = t('foot');
  }

  document.getElementById('langBtn').addEventListener('click', function () {
    state.lang = state.lang === 'fa' ? 'en' : 'fa';
    try { window.localStorage.setItem('pkd_lang', state.lang); } catch (e) { /* ignore */ }
    render();
  });

  render();
})();
