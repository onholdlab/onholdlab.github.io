// 封面拍哪一刻。做法：AGENTS.md〈封面〉
export default {
  share: { zh: ['說放颱風假就拍手', '聽到你說的那句話，貓就拍手。'], en: ['Clapping Cat', 'Say your words and the cat claps.'], alt: '站著準備拍手的黑貓' },
  use: 'cat', css: 'main>*:not(#cat){visibility:hidden!important}', moments: { cat: { why: '等你喊的那隻貓', run: 300, fill: 1.1, subject: () => { const r = document.querySelector('#cat').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; } } } };
