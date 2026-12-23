// 封面拍哪一刻。做法：AGENTS.md〈封面〉
export default {
  share: { zh: ['8棒接力：哪一棒是 AI 畫的', '八個人接著畫一張長畫，其中一棒是 AI，把它找出來。'], en: ['8-Leg Relay: which leg did the AI draw?', 'Eight legs, one long drawing. Find the one the AI drew.'], alt: '像素畫的樹和草叢' },
  use: 'drawing',
  moments: { drawing: { why: '大家接著畫的那張長畫', run: 800, fill: 1, subject: () => { const c = [...document.querySelectorAll('canvas')].filter(c => c.checkVisibility()).map(c => c.getBoundingClientRect()).filter(r => r.height > r.width * .8).sort((a, b) => b.width * b.height - a.width * a.height)[0]; const w = c.width * .98; return { x: c.left + c.width * .01, y: c.top + c.height * .55 - w * .25, w, h: w * .5 }; } } },
};
