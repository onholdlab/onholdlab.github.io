// 封面拍哪一刻。做法：AGENTS.md〈封面〉
export default {
  share: { zh: ['再翻一次', 'USB 一定要插三次。'], en: ['Flip it again', 'A USB plug always takes three tries.'], alt: '一條快要插進插孔的 USB 線' },
  use: 'almost', hide: '#say,#k,#go', text: true, // 插頭上寫著「這面朝上」，每種語言各拍一張
  moments: {
    almost: { why: '快插進去了，你確定是這面嗎', set: () => { drag = { id: -1, x: 0, y: 0, tx: 0, ty: 0, far: 20 }; st = 'drag'; ty = -(home() - PY() - 86) + 46; tx = 26; }, run: 900, subject: () => ({ x: W / 2 - 80, y: PY() - 6, w: 190, h: home() + ty + 120 - PY() }) },
    peek: { why: '往插孔裡看', set: () => { peek = 1; peeked = 1; }, run: 900, subject: () => ({ x: W / 2 - 170, y: H * .4 - 70, w: 340, h: 140 }) },
  },
};
