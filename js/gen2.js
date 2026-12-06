/* Generation II page configuration (Gold · Silver · Crystal). */
window.DEX_CONFIG = {
  gen: 2,
  storePrefix: 'pkd_g2_',
  pageTitle: {
    fa: 'پوکیدکس نسل دوم | Generation II Pokédex',
    en: 'Generation II Pokédex | پوکیدکس نسل دوم'
  },
  brand: { fa: 'پوکیدکس نسل دوم', en: 'GEN II POKéDEX' },
  statOrder: ['hp', 'atk', 'def', 'spa', 'spd', 'spe'],
  zoom: { front: 4, back: 4 },
  spriteBase: 'assets/sprites/',
  cryBase: 'assets/cries/',
  themes: [
    { key: 'gold', cls: 'theme-gold', ui: 'color', name: { fa: 'طلایی', en: 'Gold' },
      tag: { fa: 'نسل دوم · نسخهٔ طلایی', en: 'GEN II · GOLD VERSION' },
      sets: ['gold'], defSet: 'gold', text: 'gold',
      moves: function () { return typeof MD_GS !== 'undefined' ? MD_GS : null; } },
    { key: 'silver', cls: 'theme-silver', ui: 'color', name: { fa: 'نقره‌ای', en: 'Silver' },
      tag: { fa: 'نسل دوم · نسخهٔ نقره‌ای', en: 'GEN II · SILVER VERSION' },
      sets: ['silver'], defSet: 'silver', text: 'silver',
      moves: function () { return typeof MD_GS !== 'undefined' ? MD_GS : null; } },
    { key: 'crystal', cls: 'theme-crystal', ui: 'color', name: { fa: 'کریستال', en: 'Crystal' },
      tag: { fa: 'نسل دوم · نسخهٔ کریستال', en: 'GEN II · CRYSTAL VERSION' },
      sets: ['crystal'], defSet: 'crystal', text: 'crystal',
      moves: function () { return typeof MD_CRYSTAL !== 'undefined' ? MD_CRYSTAL : null; } }
  ],
  sets: {
    gold: { label: { fa: 'طلایی', en: 'Gold' }, color: true,
            front: 'gen2-gold', back: 'gen2-gold-back', shiny: 'gen2-gold-shiny', backShiny: 'gen2-gold-back-shiny' },
    silver: { label: { fa: 'نقره‌ای', en: 'Silver' }, color: true,
              front: 'gen2-silver', back: 'gen2-silver-back', shiny: 'gen2-silver-shiny', backShiny: 'gen2-silver-back-shiny' },
    crystal: { label: { fa: 'کریستال', en: 'Crystal' }, color: true,
               front: 'gen2-crystal', back: 'gen2-crystal-back', shiny: 'gen2-crystal-shiny', backShiny: 'gen2-crystal-back-shiny',
               anim: 'gen2-crystal-anim' }
  },
  palettes: {},
  textVersions: [
    { key: 'gold', label: { fa: 'طلایی', en: 'Gold' } },
    { key: 'silver', label: { fa: 'نقره‌ای', en: 'Silver' } },
    { key: 'crystal', label: { fa: 'کریستال', en: 'Crystal' } }
  ]
};
