// 「用圖帶我看」：檢查 tour/ 的資料，並在部署時產生實驗的帶看頁 /lab-notes/<資料夾>/tour/。
// 程式和框的位置只有一份，字每種語言一個檔，編號相同。加語言：LANGS 加一列，補 ui.<語言>.json 和每個 text.<語言>.json。
// 規格：tests/tours.test.mjs、tests/tours.spec.cjs。單獨檢查：node scripts/tours.mjs
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';

const L = createRequire(import.meta.url)('../lab-notes/lab-notes.js');
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const V = '20261226b';
export const LANGS = {
  'zh-Hant': { weekly: 'weekly', path: '', back: '← 讀文章', max: 75 },
  en: { weekly: 'weekly/en', path: 'en/', back: '← Read the article', name: 'English', max: 190 },
};
LANGS['zh-Hant'].name = '繁體中文';
const HAN = /[\u4e00-\u9fff]/;
const text = p => readFile(p, 'utf8');
const json = async p => JSON.parse(await text(p));
const dirs = async p => (existsSync(p) ? (await readdir(p, { withFileTypes: true })).filter(e => e.isDirectory()).map(e => e.name).sort() : []);

export const tourSlugs = (root = ROOT) => dirs(join(root, 'tour/labs'));

// 回傳問題清單；空的就是沒問題。
export async function checkTours(root = ROOT) {
  const bad = [], err = (...a) => bad.push(a.join(' '));
  const words = async (dir, name, where) => {
    const all = {};
    for (const lang of Object.keys(LANGS)) {
      const f = join(root, dir, `${name}.${lang}.json`);
      if (existsSync(f)) all[lang] = await json(f); else { all[lang] = {}; err(where, lang, '缺檔'); }
    }
    const base = all['zh-Hant'];
    for (const [lang, t] of Object.entries(all)) {
      for (const k of Object.keys(base)) if (!(k in t)) err(where, lang, '漏翻', k);
      for (const k of Object.keys(t)) if (!(k in base)) err(where, lang, '多出', k);
      if (!/^(zh|ja)/.test(lang)) for (const [k, v] of Object.entries(t)) if (HAN.test(JSON.stringify(v))) err(where, lang, k, '還有中文');
    }
    return all;
  };
  const long = (where, lang, k, t) => { if (t.length > LANGS[lang].max) err(where, lang, k, '太長', t.length); };
  const ui = await words('tour', 'ui', 'ui');
  for (const slug of await tourSlugs(root)) {
    const d = `tour/labs/${slug}`, all = await words(d, 'text', slug), keys = all['zh-Hant'];
    const scene = await text(join(root, d, 'scene.js')), page = await text(join(root, d, 'page.tmpl'));
    if (HAN.test(scene.replace(/\/\*[\s\S]*?\*\//g, '') + page)) err(slug, '程式或版面裡有要翻譯的字');
    for (const m of [...scene.matchAll(/T\('(\w+)'\)/g), ...page.matchAll(/\{\{(\w+)\}\}/g)]) if (!(m[1] in keys)) err(slug, '沒有這個編號', m[1]);
    const steps = [...scene.matchAll(/^\['[^']*'\]/gm)].length, said = Object.keys(keys).filter(k => /^s\d\d$/.test(k)).length;
    if (steps !== said) err(slug, '步數', steps, '說明', said);
    for (const [lang, t] of Object.entries(all)) for (const [k, v] of Object.entries(t)) if (/^s\d\d$/.test(k)) long(slug, lang, k, v);
  }
  for (const date of await dirs(join(root, 'tour/news'))) {
    const d = `tour/news/${date}`, all = await words(d, 'text', date), layout = await json(join(root, d, 'layout.json'));
    const want = Object.entries(layout).flatMap(([g, x]) => x.steps.map((_, i) => `${g}.${i + 1}`));
    for (const k of want) if (!(k in all['zh-Hant'])) err(date, '有框沒說明', k);
    for (const k of Object.keys(all['zh-Hant'])) if (!want.includes(k)) err(date, '有說明沒框', k);
    for (const [lang, t] of Object.entries(all)) for (const [k, v] of Object.entries(t)) long(date, lang, k, v);
    for (const [g, x] of Object.entries(layout)) x.steps.forEach((s, i) => {
      if (s.row) { if (!(s.row in ui['zh-Hant'].rows)) err(date, g, i + 1, '沒有這一列', s.row); return; }
      const v = s.v || [0, 0, 640, 240], b = s.b;
      if (v[0] < 0 || v[1] < 0 || v[0] + v[2] > 640 || v[1] + v[3] > 240) err(date, g, i + 1, '放大超出原圖');
      if (b[0] < v[0] || b[1] < v[1] || b[0] + b[2] > v[0] + v[2] || b[1] + b[3] > v[1] + v[3]) err(date, g, i + 1, '框超出放大範圍');
    });
    for (const { weekly } of Object.values(LANGS)) {
      const f = join(root, weekly, date, 'index.html');
      if (!existsSync(f)) { err(date, weekly, '沒有這一期的頁'); continue; }
      const ids = [...(await text(f)).matchAll(/class="item" id="(g\d+)"/g)].map(m => m[1]);
      for (const g of ids) if (!(g in layout)) err(date, weekly, g, '沒有帶看');
      for (const g of Object.keys(layout)) if (!ids.includes(g)) err(date, weekly, g, '頁上沒有這款');
    }
  }
  return bad;
}

// 實驗的帶看頁。article＝公開文章轉好的 HTML（版面裡有 <!--ARTICLE--> 才會放進去）。
export async function tourPage({ slug, lang, article = '', image = '/assets/site/og.jpg', root = ROOT }) {
  const d = join(root, 'tour/labs', slug), t = await json(join(d, `text.${lang}.json`)), ui = await json(join(root, 'tour', `ui.${lang}.json`));
  const base = `/lab-notes/${slug}/`, at = l => `${base}tour/${LANGS[l].path}`, esc = L.esc;
  let body = (await text(join(d, 'page.tmpl'))).replace(/\{\{(\w+)\}\}/g, (_, k) => t[k] ?? '');
  if (body.includes('<!--ARTICLE-->')) body = body.replace('<!--ARTICLE-->', () => `${article}\n${t.extra ? `<p class="fine">${t.extra}</p>\n` : ''}<p><a href="${L.GITHUB}/tree/${L.BRANCH}/${slug}" rel="noopener">${t.repo}</a></p>`);
  const others = Object.keys(LANGS).filter(l => l !== lang);
  const data = JSON.stringify({ ui, text: t }).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(t.title)}｜ONHOLDLAB LAB NOTES</title>
<meta name="description" content="${esc(t.desc)}">
<link rel="canonical" href="https://onholdlab.com${at(lang)}">
${Object.keys(LANGS).map(l => `<link rel="alternate" hreflang="${l}" href="https://onholdlab.com${at(l)}">`).join('\n')}
<meta property="og:type" content="article">
<meta property="og:site_name" content="onholdlab">
<meta property="og:title" content="${esc(t.title)}">
<meta property="og:description" content="${esc(t.desc)}">
<meta property="og:url" content="https://onholdlab.com${at(lang)}">
<meta property="og:image" content="https://onholdlab.com${esc(image)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700;900&display=swap">
<link rel="stylesheet" href="/tour/lab.css?v=${V}">
${existsSync(join(d, 'scene.css')) ? `<link rel="stylesheet" href="/tour/labs/${slug}/scene.css?v=${V}">\n` : ''}<link rel="stylesheet" href="/tour/tour.css?v=${V}">
<script data-goatcounter="https://onholdlab.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
</head>
<body>
<article id="read">
<nav class="nav"><a href="${base}${LANGS[lang].path}">${LANGS[lang].back}</a><span>${others.map(l => `<a href="${at(l)}" hreflang="${l}" lang="${l}">${LANGS[l].name}</a>`).join(' ')}</span></nav>
${body}</article>
<script type="application/json" id="tour-data">${data}</script>
<script src="/tour/tour.js?v=${V}"></script>
<script src="/tour/labs/${slug}/scene.js?v=${V}"></script>
<script src="/tour/lab-page.js?v=${V}"></script>
</body>
</html>
`;
}

// 文章頁上通往帶看的連結（點下去直接開始帶看）。
export async function tourLink({ slug, lang, root = ROOT }) {
  const t = await json(join(root, 'tour/labs', slug, `text.${lang}.json`));
  return `<p class="tour-link"><a href="/lab-notes/${slug}/tour/${LANGS[lang].path}#go">${L.esc(t.go)} →</a></p>\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const bad = await checkTours();
  console.log(bad.length ? bad.join('\n') : '帶看檢查通過');
  process.exitCode = bad.length ? 1 : 0;
}
