// 封面拍哪一刻。做法：AGENTS.md〈封面〉
export default {
  share: { zh: ['剩下的珍珠', '茶跟珍珠，你能一起喝完嗎？'], en: ['The last pearls', 'Can you finish the tea and the pearls together?'], alt: '快喝完的珍珠奶茶，杯底還有一堆珍珠' },
  use: 'last-pearls', hide: '#m,#u',
  moments: {
    'last-pearls': { why: '茶快喝完，珍珠還在', set: () => { tea = .07; B = B.slice(0, 15); up_ = []; suck = 0; sx = px = cx - cw * .12; py = sy = bot - cw * .55; }, run: 900, subject: () => ({ x: cx - cw / 2, y: bot - (bot - top_) * .78, w: cw, h: (bot - top_) * .8 }) },
    'full': { why: '剛開始，滿滿一杯', set: () => { tea = .8; }, run: 900, subject: () => ({ x: cx - cw / 2, y: top_ - 20, w: cw, h: bot - top_ + 30 }) },
  },
};
