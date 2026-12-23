// 封面拍哪一刻。做法：AGENTS.md〈封面〉
export default {
  share: { zh: ['畫什麼，炸什麼', '用仙女棒畫一個東西，它會在天上炸開。'], en: ['Draw it, blow it up', 'Draw with a sparkler. It explodes in the sky.'], alt: '夜空裡炸開一隻貓形狀的煙火' },
  use: 'cat', hide: '#m,#u',
  moments: {
    cat: { why: '畫一隻貓，天上就炸一隻貓', set: () => {
      const line = p => p, ring = (x, y, r) => Array.from({ length: 13 }, (_, i) => [x + Math.cos(i / 6 * Math.PI) * r, y + Math.sin(i / 6 * Math.PI) * r]);
      cur = [line([[8, 4], [20, 20], [42, 20], [54, 4], [57, 36], [44, 56], [18, 56], [5, 36], [8, 4]]), ring(21, 33, 3.6), ring(41, 33, 3.6), line([[26, 44], [31, 48], [36, 44]])].map(l => l.map(p => [p[0] * 6 + 300, p[1] * 6 + 100]));
      const s = norm(cur); cur = []; shells = [s]; mode = 'show'; seq++; launch(s, W / 2, HZ * .42, 1, 0);
    }, run: 1900 /* 形狀已經成形、還沒開始閃 */, subject: () => { const n = Math.min(W * .8, HZ * .62); return { x: W / 2 - n / 2, y: HZ * .42 - n / 2, w: n, h: n }; } },
  },
};
