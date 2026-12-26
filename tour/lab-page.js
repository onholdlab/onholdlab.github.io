/* 實驗的帶看頁：把 scene.js 的圖和這個語言的字接到引擎。網址帶 #go 就直接打開帶看。 */
(() => {
  const { ui, text } = JSON.parse(document.getElementById('tour-data').textContent);
  const T = k => text[k] ?? k, L = window.LAB(T), $ = i => document.getElementById(i);
  const fig = $('fig'); if (fig && L.fig) fig.innerHTML = `<div class="pic">${L.fig}</div>`;
  const start = () => {
    let i = 0;
    OHLTour.open({ ui: { ...ui, go: text.go }, chapters: text.ch, on: L.on, done: () => $('how')?.scrollIntoView(),
      scenes: L.scenes.map(([ch, html, steps]) => ({ ch, html, steps: steps.map(([q]) => ({ q, t: T('s' + String(++i).padStart(2, '0')) })) })) });
  };
  $('open').onclick = start;
  if (location.hash === '#go') start();
  const b = $('copy');
  if (b) b.onclick = () => {
    const e = $('line'), no = () => { const s = getSelection(), r = document.createRange(); r.selectNodeContents(e); s.removeAllRanges(); s.addRange(r); b.textContent = text.selected; };
    try { navigator.clipboard.writeText(e.textContent).then(() => { b.textContent = text.copied; }, no); } catch { no(); }
  };
})();
