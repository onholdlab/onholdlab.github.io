/* 用圖帶我看：引擎。不含任何要翻譯的字；字從 ui.<語言>.json 和各頁的 text.<語言>.json 傳進來。
OHLTour.open({ui, chapters:[段名], scenes:[{ch:第幾段, html:圖, steps:[{q:'選擇器' 或 b:[x,y,寬,高]（SVG 座標）, t:說明}]}], on(第幾步, scene), done()}) */
(() => {
const el = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; };
let root, cur;
/* X 的內建瀏覽器：底部有它自己的按鈕和貼文面板，蓋在網頁上面，網頁量不到。說明和按鈕改放圖的上面，底部留給它。 */
const inX = /TwitterAndroid|Twitter for i/.test(navigator.userAgent), COVER = inX ? 150 : 0;
function make(ui) {
  root = el(`<div id="tour" role="dialog" aria-modal="true" hidden><div class="bar"><div class="chs"></div><button class="x"></button></div><div class="stage"><div class="scene"></div><div class="veil"><div class="frame"></div></div></div><div class="say" role="status"><p></p></div><div class="ctl"><button class="pv"></button><button class="nx"></button></div></div>`);
  root.classList.toggle('x', inX); document.body.append(root);
  const $ = s => root.querySelector(s);
  $('.x').onclick = () => close(); $('.nx').onclick = () => go(1); $('.pv').onclick = () => go(-1);
  $('.stage').onclick = () => { if (cur.k < cur.S.length - 1) go(1); };
  addEventListener('keydown', e => { if (root.hidden) return; if (e.key === 'ArrowRight' && cur.k < cur.S.length - 1) go(1); if (e.key === 'ArrowLeft') go(-1); if (e.key === 'Escape') close(); });
  const again = () => { if (!root.hidden) { level(); place(true); } }; addEventListener('resize', again); document.fonts?.ready.then(again);
}
const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
function rects(s) {
  const sc = $$('.sc')[s.p];
  if (!s.b) return [...sc.querySelectorAll(s.q)].map(e => e.getBoundingClientRect());
  const v = sc.querySelector('svg'), m = v.getScreenCTM(), [x, y, w, h] = s.b;
  return [{ left: m.a * x + m.e, top: m.d * y + m.f, right: m.a * (x + w) + m.e, bottom: m.d * (y + h) + m.f }];
}
function place(jump) {
  const st = $('.stage'), f = $('.frame'), o = st.getBoundingClientRect(), s = cur.S[cur.k], r = rects(s), p = s.b ? 4 : 10;
  if (!r.length) return;
  const x1 = Math.max(3, Math.min(...r.map(x => x.left)) - o.left - p), x2 = Math.min(st.clientWidth - 3, Math.max(...r.map(x => x.right)) - o.left + p);
  const y1 = Math.max(2, Math.min(...r.map(x => x.top)) - o.top + st.scrollTop - p), y2 = Math.max(...r.map(x => x.bottom)) - o.top + st.scrollTop + p;
  if (jump) f.style.transition = 'none';
  Object.assign(f.style, { left: x1 + 'px', top: y1 + 'px', width: x2 - x1 + 'px', height: y2 - y1 + 'px' });
  $('.veil').style.height = Math.max(st.clientHeight, $('.scene').offsetHeight) + 'px';
  const H = st.clientHeight - COVER; let t = st.scrollTop; if (y2 + 10 > t + H) t = y2 + 10 - H; if (y1 - 10 < t) t = y1 - 10; st.scrollTop = Math.max(0, t);
  if (jump) { f.offsetWidth; f.style.transition = ''; }
}
/* 說明區固定成最長那句的高度，換步時圖不會上下跳 */
function level() {
  const p = $('.say p'), now = p.textContent; p.style.minHeight = ''; let h = 0;
  for (const s of cur.S) { p.textContent = s.t; h = Math.max(h, p.offsetHeight); }
  p.textContent = now; p.style.minHeight = h + 'px';
}
function draw(jump) {
  const { S, k, ui } = cur, s = S[k], scs = $$('.sc');
  scs.forEach((e, i) => e.hidden = i !== s.p);
  scs[s.p].querySelectorAll('[data-k]').forEach(e => e.classList.toggle('off', e.dataset.k > s.i + 1));
  cur.on?.(k, $('.scene'), s.i);
  $$('.chs button').forEach((e, i) => { e.classList.toggle('on', i === s.ch); i === s.ch ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current'); });
  $('.say p').textContent = s.t; $('.pv').disabled = !k;
  const n = $('.nx'); n.textContent = k === S.length - 1 ? ui.done : ui.next; n.append(Object.assign(document.createElement('small'), { textContent: `${k + 1} / ${S.length}` }));
  place(jump || cur.was !== s.p); cur.was = s.p;
}
function go(d) { if (cur.k + d >= cur.S.length) { close(); cur.done?.(); return; } if (cur.k + d < 0) return; cur.k += d; draw(); }
function close() { root.hidden = true; [...document.body.children].forEach(e => { if (e !== root) e.inert = false; }); document.body.style.overflow = ''; cur.from?.focus({ preventScroll: true }); }
function open(o) {
  if (!root) make();
  cur = { ...o, k: 0, was: -1, from: document.activeElement, S: o.scenes.flatMap((x, p) => x.steps.map((s, i) => ({ ...s, p, i, ch: x.ch }))) };
  $('.x').textContent = o.ui.close; $('.pv').textContent = o.ui.prev; root.setAttribute('aria-label', o.ui.go);
  $('.scene').innerHTML = o.scenes.map(x => `<div class="sc pic">${x.html}</div>`).join('');
  $('.chs').innerHTML = o.chapters.map(() => '<button></button>').join('');
  $$('.chs button').forEach((e, i) => { e.textContent = o.chapters[i]; e.onclick = () => { cur.k = cur.S.findIndex(x => x.ch === i); draw(true); }; });
  root.hidden = false; [...document.body.children].forEach(e => { if (e !== root) e.inert = true; }); document.body.style.overflow = 'hidden';
  level(); draw(true); $('.nx').focus({ preventScroll: true });
}
/* 複製的圖要有自己的箭頭編號：編號重複或含空格，箭頭會不見 */
function own(c, tag) {
  [...c.querySelectorAll('marker[id]')].forEach((m, i) => {
    const old = `url(#${m.id})`, id = `tour-${tag}-${i}`; m.id = id;
    c.querySelectorAll('*').forEach(e => ['marker-end', 'marker-start', 'marker-mid'].forEach(a => { if (e.getAttribute(a) === old) e.setAttribute(a, `url(#${id})`); }));
  });
}
/* News：每款遊戲下面加一顆按鈕。layout＝框的位置，text＝這個語言的字。 */
function news({ ui, layout, text }) {
  for (const [id, g] of Object.entries(layout)) {
    const art = document.getElementById(id), svg = art?.querySelector('.fig svg'); if (!svg) continue;
    const spec = art.querySelector('dl.spec'), rows = [...spec.querySelectorAll('dt')].map(d => [d.textContent.trim(), d.nextElementSibling.textContent.trim()]);
    const scenes = []; let last;
    g.steps.forEach((s, i) => {
      const t = text[`${id}.${i + 1}`];
      if (s.row) {
        const n = rows.findIndex(r => r[0] === ui.rows[s.row]); if (n < 0 || !t) return; /* 這個語言的頁沒有這一列就跳過 */
        if (last !== 'rows') { const d = document.createElement('div'); d.className = 'rows'; rows.forEach((r, j) => { const e = document.createElement('div'); e.className = 'r' + j; e.append(Object.assign(document.createElement('b'), { textContent: r[0] }), Object.assign(document.createElement('span'), { textContent: r[1] })); d.append(e); }); scenes.push({ ch: 1, html: d.outerHTML, steps: [] }); last = 'rows'; }
        scenes.at(-1).steps.push({ q: '.r' + n, t });
      } else {
        const v = (s.v || [0, 0, 640, 240]).join(' ');
        if (last !== v) { const c = svg.cloneNode(true); c.setAttribute('viewBox', v); own(c, `${id}-${scenes.length}`); const [, , w, h] = v.split(' '); c.style.maxWidth = `min(100%, calc(46vh * ${w / h}))`; scenes.push({ ch: 0, html: `<div class="fig${s.nobox || g.norect === 'all' ? ' nobox' : g.norect ? ' norect' : ''}">${c.outerHTML}</div>`, steps: [] }); last = v; }
        scenes.at(-1).steps.push({ b: s.b, t });
      }
    });
    const b = Object.assign(document.createElement('button'), { className: 'tour-go', type: 'button', textContent: ui.go });
    b.onclick = () => open({ ui, chapters: ui.chapters, scenes, done: () => art.querySelector('.availability')?.scrollIntoView() });
    art.querySelector('.game-heading').after(b);
  }
}
window.OHLTour = { open, news };
/* 週報頁：網址是 /weekly/<日期>/ 或 /weekly/en/<日期>/，照頁面語言抓 /tour/ 底下的字。抓不到就維持原本的文章。 */
const issue = location.pathname.match(/\/weekly\/(?:[a-z-]+\/)?(\d{4}-\d\d-\d\d)\/(?:index\.html)?$/i)?.[1];
if (issue) {
  const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/tour/tour.css?v=20261226b' });
  const styled = new Promise((ok, no) => { css.onload = ok; css.onerror = no; }); document.head.append(css);
  const lang = document.documentElement.lang, get = f => fetch(`/tour/${f}.json`).then(r => { if (!r.ok) throw r.status; return r.json(); });
  Promise.all([get(`ui.${lang}`), get(`news/${issue}/layout`), get(`news/${issue}/text.${lang}`), styled]).then(([ui, layout, text]) => {
    news({ ui, layout, text });
    if (/^#g\d+$/.test(location.hash)) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }).catch(() => {});
}
})();
