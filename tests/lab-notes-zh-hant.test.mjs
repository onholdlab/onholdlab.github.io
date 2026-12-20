import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { renderLabNotes } from '../scripts/lab-notes.mjs';

// 規格（2026-12-21）：GitHub 不能切換語言，所以 onholdlab/lab-notes 以英文為準：
// 資料夾裡有 README.zh-Hant.md 時，它是中文頁、README.md 是英文頁；根目錄同理（列表的中文摘要讀 README.zh-Hant.md）。
// 沒有 README.zh-Hant.md 的舊資料夾照舊（README.md 中文、README.en.md 英文）。中英互指的連結要連到官網的對應頁。
const repo = fileURLToPath(new URL('..', import.meta.url));
const fixture = join(repo, 'tests/fixtures/lab-notes-zh-hant');
const shell = readFileSync(join(repo, 'lab-notes/index.html'), 'utf8');
const L = createRequire(import.meta.url)('../lab-notes/lab-notes.js');
const text = (files, p) => { assert.ok(files.has(p), `missing ${p}`); return files.get(p).toString('utf8'); };

test('README.zh-Hant.md is the Chinese page and README.md the English page', async () => {
  const files = await renderLabNotes(fixture, { shell });
  const zh = text(files, 'lab-notes/gamma-2026-12/index.html');
  const en = text(files, 'lab-notes/gamma-2026-12/en/index.html');
  assert.match(zh, /伽瑪中文標題/);
  assert.doesNotMatch(zh, /Gamma English Title/);
  assert.match(en, /Gamma English Title/);
  assert.match(zh, /href="\/lab-notes\/gamma-2026-12\/en\/"/, 'Chinese page links to English page');
  assert.match(en, /href="\/lab-notes\/gamma-2026-12\/"/, 'English page links back');
});

test('list page uses the Chinese title and the Chinese root summary', async () => {
  const files = await renderLabNotes(fixture, { shell });
  const list = text(files, 'lab-notes/index.html');
  assert.match(list, /伽瑪中文標題/);
  assert.match(list, /伽瑪實驗的一句話摘要/);
  assert.doesNotMatch(list, /Gamma one-line summary/);
});

test('browser reader picks the same sources', () => {
  assert.deepEqual(L.sources('g', true), {
    zh: ['g/article/article.zh.md', 'g/README.zh-Hant.md'],
    en: ['g/article/article.en.md', 'g/README.en.md', 'g/README.md'],
  });
  assert.deepEqual(L.sources('g', false), {
    zh: ['g/article/article.zh.md', 'g/README.md'],
    en: ['g/article/article.en.md', 'g/README.en.md'],
  });
});
