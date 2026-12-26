// 部署時把 onholdlab/lab-notes 轉成 /lab-notes/ 底下的網頁（列表、每篇中英文、互動頁）。
// 規格見 tests/lab-notes.test.mjs。Markdown 轉換與版型在 lab-notes/lab-notes.js，瀏覽器也用同一份。
import { readFile, readdir, lstat, mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isPublicPath } from './package-site.mjs';
import { tourSlugs, tourPage, tourLink } from './tours.mjs';

const require = createRequire(import.meta.url);
const L = require('../lab-notes/lab-notes.js');

// 只讀一般檔案（不跟著符號連結走，避免把 repo 以外的檔案發布出去）。
const read = async p => (existsSync(p) && (await lstat(p)).isFile() ? readFile(p, 'utf8') : null);
const first = async (dir, names) => {
  for (const n of names) { const t = await read(join(dir, n)); if (t != null) return { path: n, text: t }; }
  return null;
};

async function walk(dir, base = '') {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...await walk(join(dir, e.name), rel));
    else if (e.isFile()) out.push(rel);
  }
  return out;
}

function articleDoc({ lang, slug, main, title, description, canonical, alternates, image }) {
  const esc = L.esc;
  const alt = alternates.map(a => `<link rel="alternate" hreflang="${a.lang}" href="https://onholdlab.com${a.href}">`).join('\n');
  return `<!doctype html>
<html lang="${lang === 'en' ? 'en' : 'zh-Hant'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}｜ONHOLDLAB LAB NOTES</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="https://onholdlab.com${canonical}">
${alt}
<meta property="og:type" content="article">
<meta property="og:site_name" content="onholdlab">
<meta property="og:title" content="${esc(title)}｜ONHOLDLAB LAB NOTES">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="https://onholdlab.com${canonical}">
<meta property="og:image" content="https://onholdlab.com${esc(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800&family=Noto+Sans+TC:wght@400;700;900&display=swap">
<link rel="stylesheet" href="/weekly/news.css?v=20261117b">
<link rel="stylesheet" href="/weekly/editorial.css?v=20261117b">
<link rel="stylesheet" href="/lab-notes/lab-notes.css?v=20261221">
<script data-goatcounter="https://onholdlab.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
</head>
<body class="news-issue lab-note" data-slug="${esc(slug)}">
<main>
${main}
</main>
</body>
</html>
`;
}

// 讀一個 lab-notes checkout，回傳 Map(發布路徑 → 內容)。shell 是 lab-notes/index.html 的原檔。
// shellEn 是 lab-notes/en/index.html 的原檔；有給才產生英文列表（語言切換跟 /weekly/ 一樣放在頁首）。
export async function renderLabNotes(dir, { shell, shellEn = null }) {
  const files = new Map();
  const rootZhHant = await read(join(dir, 'README.zh-Hant.md'));
  const indexMd = rootZhHant || (await read(join(dir, 'README.md'))) || '';
  // 根目錄有 README.zh-Hant.md 時 README.md 是英文；舊結構看 README.en.md。
  const indexEnMd = (rootZhHant != null ? await read(join(dir, 'README.md')) : await read(join(dir, 'README.en.md'))) || '';
  const notes = [];
  const tours = await tourSlugs();
  for (const e of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!e.isDirectory() || !L.isSlug(e.name)) continue;
    const slug = e.name;
    const folder = join(dir, slug);
    if ((await read(join(folder, 'README.md'))) == null) continue;
    const zhHant = await read(join(folder, 'README.zh-Hant.md'));
    const readme = zhHant != null ? zhHant : await read(join(folder, 'README.md'));
    const src = L.sources(slug, zhHant != null);
    const rel = list => list.map(p => p.slice(slug.length + 1));
    const zh = await first(folder, rel(src.zh));
    const en = await first(folder, rel(src.en));
    const hasSite = existsSync(join(folder, 'site')) && (await lstat(join(folder, 'site'))).isDirectory();
    const base = `/lab-notes/${slug}/`;
    if (hasSite) {
      for (const rel of await walk(join(folder, 'site'))) {
        const out = `lab-notes/${slug}/site/${rel}`;
        if (isPublicPath(out)) files.set(out, await readFile(join(folder, 'site', rel)));
      }
    }
    // Only link images included in the published files for this note.
    const shareImage = lang => {
      const path = site(lang === 'en' ? 'share-en.jpg' : 'share.jpg');
      return path && files.has(path.slice(1)) ? path : '/assets/site/og.jpg';
    };
    const pages = { '': '/lab-notes/', 'README.md': '/lab-notes/', 'README.zh-Hant.md': '/lab-notes/', [`${slug}/${zh.path}`]: base };
    if (en) pages[`${slug}/${en.path}`] = `${base}en/`;
    const site = sub => (hasSite ? `${base}site/${sub}` : null);
    const readmeDate = L.parse(readme).date;
    const fromName = (slug.match(/\d{4}-\d{2}$/) || [''])[0];
    const pick = (...ds) => ds.filter(Boolean).sort((a, b) => b.length - a.length)[0] || '';
    const zp = L.parse(zh.text);
    const date = pick(readmeDate, zp.date, fromName);
    const summary = L.summaryFromIndex(indexMd, slug) || L.parse(readme).summary || zp.summary;
    const siteHref = hasSite ? `${base}site/` : '';
    const alternates = [{ lang: 'zh-Hant', href: base }, ...(en ? [{ lang: 'en', href: `${base}en/` }] : [])];

    // 有「用圖帶我看」的實驗：文章標題下加連結，另外產生中英文帶看頁（scripts/tours.mjs）。
    const tour = tours.includes(slug) && en;
    const withLink = async (main, lang) => (tour ? main.replace('<article class="article-prose note-body">', await tourLink({ slug, lang }) + '<article class="article-prose note-body">') : main);
    files.set(`lab-notes/${slug}/index.html`, articleDoc({
      lang: 'zh', slug, title: L.plain(zp.title || slug), description: summary || L.plain(zp.title), canonical: base, alternates, image: shareImage('zh'),
      main: await withLink(L.articleMain({ lang: 'zh', slug, parsed: zp, date, siteHref, otherHref: en ? `${base}en/` : '',
        link: L.makeLinker({ from: `${slug}/${zh.path}`, slug, pages, site }) }), 'zh-Hant'),
    }));
    let enTitle = '';
    let enSummary = '';
    if (en) {
      const ep = L.parse(en.text);
      enSummary = L.summaryFromIndex(indexEnMd, slug) || (zhHant != null ? L.parse(await read(join(folder, 'README.md'))).summary : '') || ep.summary;
      enTitle = L.plain(ep.title);
      files.set(`lab-notes/${slug}/en/index.html`, articleDoc({
        lang: 'en', slug, title: enTitle || slug, description: ep.summary || enTitle, canonical: `${base}en/`, alternates, image: shareImage('en'),
        main: await withLink(L.articleMain({ lang: 'en', slug, parsed: ep, date, siteHref, otherHref: base,
          link: L.makeLinker({ from: `${slug}/${en.path}`, slug, pages, site }) }), 'en'),
      }));
    }
    if (tour) for (const [lang, src2, sub] of [['zh-Hant', zh, ''], ['en', en, 'en/']]) {
      const p = L.parse(src2.text);
      const article = `<p><strong>${L.inline(p.title, x => x)}</strong></p>\n<p>ONHOLDLAB　${L.esc(date)}</p>\n` + L.render(p.body, L.makeLinker({ from: `${slug}/${src2.path}`, slug, pages, site })).replace(/<(\/?)h2>/g, '<$1h3>');
      files.set(`lab-notes/${slug}/tour/${sub}index.html`, await tourPage({ slug, lang, article, image: shareImage(lang) }));
    }
    notes.push({ slug, date, title: zp.title, summary, href: base, en: en ? { title: enTitle, summary: enSummary, href: `${base}en/` } : null });
  }
  notes.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  let list = shell.replace('<!--LAB_NOTES_LIST-->', notes.map(L.listItem).join('\n'));
  if (notes.length) list = list.replace(/<!--LAB_NOTES_EMPTY-->[\s\S]*?<!--\/LAB_NOTES_EMPTY-->/, '');
  files.set('lab-notes/index.html', list);
  if (shellEn != null) {
    const enItems = notes.map(n => n.en
      ? L.listItem({ slug: n.slug, date: n.date, title: n.en.title, summary: n.en.summary, href: n.en.href })
      : L.listItem({ slug: n.slug, date: n.date, title: n.title, summary: '', href: n.href, zhOnly: true }));
    let enList = shellEn.replace('<!--LAB_NOTES_LIST-->', enItems.join('\n'));
    if (notes.length) enList = enList.replace(/<!--LAB_NOTES_EMPTY-->[\s\S]*?<!--\/LAB_NOTES_EMPTY-->/, '');
    files.set('lab-notes/en/index.html', enList);
  }
  return files;
}

// 下載 onholdlab/lab-notes 的 main（公開 repo，不需要 token），解壓到暫存目錄，回傳路徑。
export async function fetchLabNotes() {
  const res = await fetch(`https://codeload.github.com/${L.REPO}/tar.gz/refs/heads/${L.BRANCH}`);
  if (!res.ok) throw new Error(`lab-notes download failed: HTTP ${res.status}`);
  const tmp = await mkdtemp(join(tmpdir(), 'ohl-lab-notes-'));
  const tgz = join(tmp, 'lab-notes.tgz');
  await writeFile(tgz, Buffer.from(await res.arrayBuffer()));
  const out = join(tmp, 'src');
  await mkdir(out);
  execFileSync('tar', ['-xzf', tgz, '-C', out, '--strip-components=1', '--no-same-owner']);
  return out;
}
