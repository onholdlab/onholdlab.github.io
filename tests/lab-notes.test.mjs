import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdtemp, readdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderLabNotes } from '../scripts/lab-notes.mjs';
import { buildDist, REQUIRED } from '../scripts/build-dist.mjs';

// 規格：/lab-notes/ 由部署時讀 onholdlab/lab-notes 自動產生，不用手動改官網。
// - 每個不以「.」開頭、有 README.md 的資料夾＝一篇；列表新到舊。
// - 中文為主：有 article/article.zh.md 用它，否則用 README.md；有英文（article.en.md 或 README.en.md）就產生 en/ 並附切換。
// - 資料夾裡的 site/ 互動頁照搬到 /lab-notes/<資料夾>/site/（只搬公開副檔名）。
// - Markdown 裡的相對連結：同一篇的中英文互指、site/ 指向官網上的互動頁，其他檔案指向 GitHub；危險連結不輸出。
// - 原文裡的 HTML 一律跳脫。版型沿用週報（news.css、editorial.css），遵守「不要框、不要底線」。
const repo = fileURLToPath(new URL('..', import.meta.url));
const fixture = join(repo, 'tests/fixtures/lab-notes');
const shell = readFileSync(join(repo, 'lab-notes/index.html'), 'utf8');
const text = (files, p) => { assert.ok(files.has(p), `missing ${p}`); return files.get(p).toString('utf8'); };

test('list page has every experiment folder, newest first, and skips dot folders', async () => {
  const files = await renderLabNotes(fixture, { shell });
  const list = text(files, 'lab-notes/index.html');
  const a = list.indexOf('href="/lab-notes/alpha-2026-12/"');
  const b = list.indexOf('href="/lab-notes/beta-2026-11/"');
  assert.ok(a > 0 && b > 0, 'both experiments listed');
  assert.ok(a < b, 'newest first');
  assert.match(list, /阿爾法文章標題/);
  assert.match(list, /阿爾法實驗的一句話摘要/, 'summary comes from the root README table');
  assert.doesNotMatch(list, /文章：/, 'article links are trimmed from the summary');
  assert.match(list, /貝塔實驗的摘要/);
  assert.match(list, /data-slug="alpha-2026-12"/);
  assert.ok(![...files.keys()].some(p => p.includes('.github')), 'dot folders are not experiments');
});

test('article pages prefer article/, add an English page and a language switch', async () => {
  const files = await renderLabNotes(fixture, { shell });
  const zh = text(files, 'lab-notes/alpha-2026-12/index.html');
  const en = text(files, 'lab-notes/alpha-2026-12/en/index.html');
  assert.match(zh, /<html lang="zh-Hant">/);
  assert.match(zh, /<h1>阿爾法文章標題<\/h1>/);
  assert.match(zh, /<a class="lang" href="\/lab-notes\/alpha-2026-12\/en\/" hreflang="en" lang="en">English<\/a>/);
  assert.match(en, /<html lang="en">/);
  assert.match(en, /<h1>Alpha article title<\/h1>/);
  assert.match(en, /href="\/lab-notes\/alpha-2026-12\/" hreflang="zh-Hant" lang="zh-Hant">中文<\/a>/);
  assert.match(zh, /2026-12-20/, 'date from the README byline');
  assert.match(zh, /href="\/weekly\/news\.css[^"]*"/);
  assert.match(zh, /href="\/weekly\/editorial\.css[^"]*"/);
  assert.match(zh, /href="\/lab-notes\/lab-notes\.css[^"]*"/);
  assert.match(zh, /<link rel="canonical" href="https:\/\/onholdlab\.com\/lab-notes\/alpha-2026-12\/">/);
  assert.match(zh, /href="https:\/\/github\.com\/onholdlab\/lab-notes\/tree\/main\/alpha-2026-12"/, 'links to data and code');
  assert.match(zh, /href="\/lab-notes\/alpha-2026-12\/site\/"/, 'links to the interactive page');
  // 沒有英文的那篇不產生 en/，也不放切換
  const beta = text(files, 'lab-notes/beta-2026-11/index.html');
  assert.ok(!files.has('lab-notes/beta-2026-11/en/index.html'));
  assert.doesNotMatch(beta, /class="lang"/);
  assert.doesNotMatch(beta, /README\.en\.md/);
  assert.match(beta, /<h2>為什麼做這個<\/h2>/);
  // README 最上面的「官網版：https://onholdlab.com/lab-notes/...」是給 GitHub 讀者的，官網頁面不重複顯示，標題照常取得。
  assert.match(beta, /<h1>貝塔實驗<\/h1>/);
  assert.doesNotMatch(beta, /官網版/);
  assert.match(text(files, 'lab-notes/index.html'), />貝塔實驗<\/a>/);
});

test('markdown renders headings, lists, tables, code and rewrites links safely', async () => {
  const files = await renderLabNotes(fixture, { shell });
  const zh = text(files, 'lab-notes/alpha-2026-12/index.html');
  assert.match(zh, /<h2>第一節<\/h2>/);
  assert.match(zh, /<strong>粗體<\/strong>/);
  assert.match(zh, /<code>code<\/code>/);
  assert.match(zh, /<ul>\s*<li>第一點<\/li>\s*<li>第二點<\/li>\s*<\/ul>/);
  assert.match(zh, /<table>[\s\S]*<th>代號<\/th>[\s\S]*<td>直接做<\/td>[\s\S]*<\/table>/);
  assert.match(zh, /<pre><code>a &lt; b\n?<\/code><\/pre>/);
  assert.match(zh, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(zh, /<script>alert/);
  assert.doesNotMatch(zh, /javascript:/);
  assert.match(zh, /<a href="https:\/\/github\.com\/onholdlab\/lab-notes\/blob\/main\/alpha-2026-12\/specs\/methods\.py">規格<\/a>/);
  assert.match(zh, /<a href="https:\/\/github\.com\/onholdlab\/lab-notes\/tree\/main\/alpha-2026-12">完整紀錄<\/a>/, 'README is the full record on GitHub when an article exists');
  assert.match(zh, /<a href="\/lab-notes\/alpha-2026-12\/en\/">英文版<\/a>/);
  assert.match(zh, /<a href="\/lab-notes\/alpha-2026-12\/site\/">互動頁<\/a>/);
  assert.match(zh, /<a href="https:\/\/example\.com\/x"[^>]*>外部<\/a>/);
});

test('interactive site files are copied, private files are not', async () => {
  const files = await renderLabNotes(fixture, { shell });
  assert.match(text(files, 'lab-notes/alpha-2026-12/site/index.html'), /alpha site/);
  assert.equal(text(files, 'lab-notes/alpha-2026-12/site/data.json').trim(), '{"ok":true}');
  assert.ok(!files.has('lab-notes/alpha-2026-12/site/notes.md'));
  for (const p of files.keys()) assert.match(p, /^lab-notes\//);
});

// 與 tests/design-rules.test.mjs 相同的規則，套到 lab-notes 的頁面（含產生的頁面）。
function cssRules(html) {
  const linked = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="(\/[^"?]+\.css)(\?[^"]*)?"/g)]
    .map(m => readFileSync(join(repo, m[1]), 'utf8'));
  const css = [...[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]), ...linked].join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim(), body: m[2].replace(/\s+/g, '') }));
}
test('lab-notes pages follow the design rules: no boxes, no underlines, focus by colour', async () => {
  const files = await renderLabNotes(fixture, { shell });
  const pages = {
    'lab-notes/index.html (shell)': shell,
    'lab-notes/read/index.html': readFileSync(join(repo, 'lab-notes/read/index.html'), 'utf8'),
    'generated list': text(files, 'lab-notes/index.html'),
    'generated article': text(files, 'lab-notes/alpha-2026-12/index.html'),
  };
  for (const [name, html] of Object.entries(pages)) {
    const all = cssRules(html);
    assert.ok(all.length > 10, `${name} links the weekly styles`);
    for (const { sel, body } of all) {
      assert.doesNotMatch(body, /text-decoration:underline|text-underline-offset/, `${name} ${sel}`);
      assert.doesNotMatch(body, /border(-(top|bottom|left|right))?:(?!0|none)[^;]+/, `${name} ${sel} has a border`);
      assert.doesNotMatch(body, /box-shadow:(?!none)/, `${name} ${sel} has a shadow`);
      assert.doesNotMatch(body, /outline:(?!none)/, `${name} ${sel} has an outline`);
      if (!/^(body|html|:root)$/.test(sel)) assert.doesNotMatch(body, /background(-color)?:(?!none|transparent)/, `${name} ${sel} has a fill`);
    }
    assert.ok(all.some(r => r.sel === 'a' && /text-decoration:none/.test(r.body)), `${name}: a { text-decoration:none }`);
  }
  // 預設會畫格線的元素要在 lab-notes.css 明確設定
  const own = readFileSync(join(repo, 'lab-notes/lab-notes.css'), 'utf8');
  assert.match(own, /border-collapse:collapse/);
});

async function walk(dir, root = dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...await walk(p, root)); else out.push(relative(root, p).split('\\').join('/'));
  }
  return out;
}

test('deploy build adds the generated lab-notes pages when a lab-notes checkout is given', async () => {
  const out = join(await mkdtemp(join(tmpdir(), 'ohl-dist-lab-')), 'dist');
  await buildDist(repo, out, { labNotesDir: fixture });
  const files = await walk(out);
  for (const p of ['lab-notes/index.html', 'lab-notes/alpha-2026-12/index.html', 'lab-notes/alpha-2026-12/en/index.html',
    'lab-notes/beta-2026-11/index.html', 'lab-notes/alpha-2026-12/site/index.html', 'lab-notes/alpha-2026-12/site/data.json']) {
    assert.ok(files.includes(p), `missing ${p}`);
  }
  assert.ok(!files.some(f => f.startsWith('lab-notes/') && f.endsWith('.md')), 'no lab-notes markdown is published');
  const list = await readFile(join(out, 'lab-notes/index.html'), 'utf8');
  assert.match(list, /href="\/lab-notes\/alpha-2026-12\/"/, 'the shell list is replaced by the generated one');
});

test('the lab-notes section is required for deploy', () => {
  for (const p of ['lab-notes/index.html', 'lab-notes/read/index.html', 'lab-notes/lab-notes.css', 'lab-notes/lab-notes.js']) {
    assert.ok(REQUIRED.includes(p), `${p} in REQUIRED`);
  }
});

test('homepage links to /lab-notes/ with a plain text entry', () => {
  const html = readFileSync(join(repo, 'index.html'), 'utf8');
  assert.match(html, /<a class="onn" href="lab-notes\/"><b>LAB NOTES<\/b><span>[^<]+<\/span><small>[^<]+<\/small><\/a>/);
});
