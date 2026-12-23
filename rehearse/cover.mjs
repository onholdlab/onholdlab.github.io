// 封面拍哪一刻。做法：AGENTS.md〈封面〉
export default {
  share: { zh: ['講到哪，指到哪', '上台前練簡報：每一句話要看投影片的哪裡，它會帶著你走。'], en: ['Point while you talk', 'Rehearse a talk: every sentence points at its spot on the slide.'], alt: '聚光燈照在正要推杯子的貓手上' },
  use: 'spotlight',
  moments: {
    spotlight: { why: '講到嫌犯，光就照在牠的手上', set: () => { start(); step(1); step(1); aud = false; }, run: 900, fill: 1, subject: () => { const r = document.querySelector('#im').getBoundingClientRect(); return { x: r.left + r.width * .5, y: r.top + r.height * .56, w: r.width * .29, h: r.height * .36 }; } },
  },
};
