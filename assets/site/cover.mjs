// 官網自己的封面和圖示：首頁那隻負責打掉廣告的貓。
export default {
  path: '/', page: 'index.html',
  share: { zh: ['onholdlab 等候空間', '一個人用 AI 把想法做成作品的地方。點進來玩。'], alt: '首頁那隻負責打掉廣告的橘貓' },
  use: 'cat', hide: '#ads',
  moments: { cat: { why: '首頁的貓', set: () => document.querySelector('#cat').scrollIntoView({ block: 'center' }), run: 1500, fill: .8, subject: () => { const r = document.querySelector('#cat svg').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; } } },
};
