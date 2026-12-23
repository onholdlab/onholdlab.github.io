// 封面拍哪一刻。做法：AGENTS.md〈封面〉
export default {
  share: { zh: ['差一碼', '八碼中了七碼，最後一碼你自己撥。'], en: ['One digit off', 'Seven of eight lottery digits match. Turn the last one yourself.'], alt: '兩排號碼，只差最後一碼' },
  use: 'one-off', hide: '#say,#tr,#go',
  css: '.l,#p h1,#p .s{display:none!important}#p{padding-top:200px!important}',
  moments: {
    'one-off': { why: '前七碼都中，最後一碼差一', set: () => { for (let i = 0; i < 8; i++) reveal(); }, run: 900, fill: .9, subject: () => { const a = document.querySelector('#a').getBoundingClientRect(), b = document.querySelector('#b').getBoundingClientRect(); return { x: a.left, y: a.top, w: a.width, h: b.bottom - a.top }; } },
  },
};
