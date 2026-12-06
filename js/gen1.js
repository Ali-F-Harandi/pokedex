/* Generation I page configuration (Red · Blue · Green (Japan) · Yellow). */
window.DEX_CONFIG = {
  gen: 1,
  storePrefix: 'pkd_g1_',
  pageTitle: {
    fa: 'پوکیدکس نسل اول | Generation I Pokédex',
    en: 'Generation I Pokédex | پوکیدکس نسل اول'
  },
  brand: { fa: 'پوکیدکس نسل اول', en: 'GEN I POKéDEX' },
  statOrder: ['hp', 'atk', 'def', 'spe', 'spc'],
  zoom: { front: 4, back: 2 },
  spriteBase: 'assets/sprites/',
  cryBase: 'assets/cries/',
  themes: [
    { key: 'red', cls: 'theme-red', ui: 'mono', name: { fa: 'قرمز', en: 'Red' },
      tag: { fa: 'نسل اول · نسخهٔ قرمز', en: 'GEN I · RED VERSION' },
      sets: ['rb', 'rbc'], defSet: 'rb', text: 'rb',
      moves: function () { return typeof MD_RB !== 'undefined' ? MD_RB : null; } },
    { key: 'blue', cls: 'theme-blue', ui: 'mono', name: { fa: 'آبی', en: 'Blue' },
      tag: { fa: 'نسل اول · نسخهٔ آبی', en: 'GEN I · BLUE VERSION' },
      sets: ['rb', 'rbc'], defSet: 'rb', text: 'rb',
      moves: function () { return typeof MD_RB !== 'undefined' ? MD_RB : null; } },
    { key: 'green', cls: 'theme-green', ui: 'mono', name: { fa: 'سبز (ژاپن)', en: 'Green (Japan)' },
      tag: { fa: 'نسل اول · نسخهٔ سبز (ژاپن)', en: 'GEN I · GREEN VERSION (JAPAN)' },
      sets: ['green'], defSet: 'green', text: 'rb',
      moves: function () { return typeof MD_RB !== 'undefined' ? MD_RB : null; } },
    { key: 'yellow', cls: 'theme-yellow', ui: 'color', name: { fa: 'زرد', en: 'Yellow' },
      tag: { fa: 'نسل اول · نسخهٔ زرد', en: 'GEN I · YELLOW VERSION' },
      sets: ['y', 'ym'], defSet: 'y', text: 'yellow',
      moves: function () { return typeof MD_Y !== 'undefined' ? MD_Y : null; } }
  ],
  sets: {
    rb: { label: { fa: 'قرمز/آبی', en: 'Red/Blue' }, color: false,
          pal: { dmg: ['gen1-rb-dmg', 'gen1-rb-dmg-back'], pocket: ['gen1-rb-pocket', 'gen1-rb-pocket-back'] } },
    rbc: { label: { fa: 'رنگی', en: 'Color' }, color: true,
           front: 'gen1-rb-color', back: 'gen1-rb-color-back' },
    green: { label: { fa: 'سبز ژاپن', en: 'Green (JP)' }, color: false,
             pal: { dmg: ['gen1-green-dmg', 'gen1-green-dmg-back'], pocket: ['gen1-green-pocket', 'gen1-green-pocket-back'] } },
    y: { label: { fa: 'زرد', en: 'Yellow' }, color: true,
         front: 'gen1-yellow', back: 'gen1-yellow-back' },
    ym: { label: { fa: 'زرد تک‌رنگ', en: 'Yellow mono' }, color: false,
          pal: { dmg: ['gen1-y-dmg', 'gen1-y-dmg-back'], pocket: ['gen1-y-pocket', 'gen1-y-pocket-back'] } }
  },
  palettes: {
    dmg: { fa: 'گیم‌بوی', en: 'Game Boy' },
    pocket: { fa: 'پاکت', en: 'Pocket' }
  },
  textVersions: [
    { key: 'rb', label: { fa: 'قرمز/آبی', en: 'Red/Blue' } },
    { key: 'yellow', label: { fa: 'زرد', en: 'Yellow' } }
  ]
};
