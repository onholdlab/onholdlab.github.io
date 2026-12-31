// 封面拍哪一刻。做法：AGENTS.md〈封面〉
// 不要用工整的圖案：使用者 2026-12-23 否決過愛心、星星、貓（「程式精心畫出來的完美圖案」），要像人隨手畫的。
// 要換成真人畫的：在遊戲裡畫完按發射，把網址 # 後面那一段當字串放進 show('理由', '…')，再把 use 改掉。
const show = (why, strokes) => ({
  why, run: 1540, fill: .415, // 炸開約 0.4 秒，火花還在往外噴，看得出是煙火
  set: `(() => {
    const go = s => { shells = [s]; mode = 'show'; seq++; launch(s, W / 2, HZ * .47, 1.72, 0); R[R.length - 1].d = 1.1; };
    const jag = p => { const q = [p[0], ...p, p[p.length - 1]], o = []; for (let i = 1; i < q.length - 2; i++) for (let j = 0; j < 9; j++) { const t = j / 9; o.push([0, 1].map(k => .5 * (2 * q[i][k] + (q[i + 1][k] - q[i - 1][k]) * t + (2 * q[i - 1][k] - 5 * q[i][k] + 4 * q[i + 1][k] - q[i + 2][k]) * t * t + (3 * q[i][k] - q[i - 1][k] - 3 * q[i + 1][k] + q[i + 2][k]) * t ** 3) + rand(.35, -.35))); } return [...o, p[p.length - 1]]; };
    const d = ${JSON.stringify(strokes)};
    if (typeof d === 'string') return go(dec(d)[0]);
    const all = d.flat(), x = all.map(p => p[0]), y = all.map(p => p[1]), s = 58 / Math.max(Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)), cx = (Math.max(...x) + Math.min(...x)) / 2, cy = (Math.max(...y) + Math.min(...y)) / 2;
    go(d.map(l => jag(l.map(p => [(p[0] - cx) * s + 30.5, (p[1] - cy) * s + 30.5])).map(p => p.map(v => clamp(Math.round(v), 0, 61)))));
  })()`,
  subject: () => { const n = Math.min(W * .8, HZ * .62) * 1.72; return { x: W / 2 - n / 2, y: HZ * .47 - n / 4, w: n, h: n / 2 }; },
});
// 新年：手寫的 2027，四發一起炸。使用者 2026-12-23 19:45 要的，2027-01-01 由排程換上。
// 排成兩行，聊天軟體裁成方圖也看得到完整四個數字。「新年快樂」試過，筆畫太多，炸開認不出來。
const YEAR = [[[[8,14],[14,5],[26,3],[36,9],[37,20],[27,33],[14,46],[6,56],[20,54],[34,56],[43,53]]],[[[28,3],[14,8],[7,25],[9,45],[21,57],[35,53],[44,36],[42,16],[31,4],[25,5]]],[[[6,17],[11,7],[24,4],[35,11],[33,24],[20,38],[7,54],[22,57],[41,52]]],[[[5,9],[20,6],[43,7],[34,22],[25,40],[20,58]],[[16,33],[38,30]]]];
const newyear = {
  why: '手寫的 2027 在天上炸開', run: 1540, fill: .9,
  set: `(() => { const g = ${JSON.stringify(YEAR)}, at = [[-88, .27], [84, .245], [-82, .73], [92, .75]]; mode = 'show'; seq++; shells = g;
    g.forEach((s, i) => { launch(s.map(l => l.flatMap((p, k) => k ? Array.from({ length: 6 }, (_, j) => { const q = l[k - 1], t = (j + 1) / 6; return [q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t]; }) : [p])), W / 2 + at[i][0], HZ * at[i][1], .84, 0); R[R.length - 1].d = 1.1; }); })()`,
  subject: () => ({ x: W / 2 - 180, y: 0, w: 360, h: H * .9 }),
};
export default {
  share: { zh: ['畫煙火：綻放城市', '用仙女棒畫一個東西，它會在天上炸開。'], en: ['Draw it, blow it up', 'Draw with a sparkler. It explodes in the sky.'], alt: '夜空裡炸開手寫的 2027' },
  use: 'newyear', hide: '#m,#u', view: { width: 760, height: 399 },
  moments: {
    newyear,
    fish: show('隨手畫的一條魚，在天上炸開（使用者 2026-12-23 11:54 選定）', [[[60, 20], [45, 8], [25, 7], [8, 18], [5, 27], [17, 38], [38, 40], [52, 30], [68, 12], [71, 24], [66, 40], [54, 27]], [[17, 19], [20, 17], [21, 21], [17, 21]], [[30, 14], [35, 23], [31, 33]], [[41, 16], [45, 22], [41, 28]], [[58, 24], [67, 20]], [[57, 28], [66, 33]]]),
  },
};
