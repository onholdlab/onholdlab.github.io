import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderLabNotes } from '../scripts/lab-notes.mjs';
import { REQUIRED } from '../scripts/build-dist.mjs';

// 規格（2026-12-21，onholdlab 本人：「點進這個專欄跟點進那個專欄是不一樣的……必須一致」）：
// /lab-notes/ 的語言切換跟 /weekly/ 一樣——中文列表 /lab-notes/、英文列表 /lab-notes/en/，
// 切換放在頁首導覽列（class="lang"），不在每篇下面各放一個 English 連結。
// 首頁選英文（或其他非中文語言）時，AI 實驗入口跟週報入口一樣直接連到英文版。
// 英文列表裡沒有英文版的實驗照樣列出，連中文頁並標「Chinese only」（首頁對中文限定遊戲用同一個詞）。
const repo = fileURLToPath(new URL('..', import.meta.url));
const read = p => readFileSync(join(repo, p), 'utf8');
const shell = read('lab-notes/index.html');
const shellEn = read('lab-notes/en/index.html');
const text = (files, p) => { assert.ok(files.has(p), `missing ${p}`); return files.get(p).toString('utf8'); };

test('中文列表：頁首有 English 切換到 /lab-notes/en/，每篇下面不再各放 English 連結', async () => {
  const files = await renderLabNotes(join(repo, 'tests/fixtures/lab-notes'), { shell, shellEn });
  const zh = text(files, 'lab-notes/index.html');
  assert.match(zh, /<nav class="top">[\s\S]*?<a class="lang" href="\/lab-notes\/en\/" hreflang="en" lang="en">English<\/a>[\s\S]*?<\/nav>/);
  assert.doesNotMatch(zh, /class="en"/);
  assert.doesNotMatch(zh, /English versions are linked/);
  assert.match(zh, /<link rel="alternate" hreflang="en" href="https:\/\/onholdlab\.com\/lab-notes\/en\/">/);
});

test('英文列表：英文標題與摘要、連英文頁；沒英文的標 Chinese only 連中文頁；頁首可切回中文', async () => {
  const files = await renderLabNotes(join(repo, 'tests/fixtures/lab-notes'), { shell, shellEn });
  const en = text(files, 'lab-notes/en/index.html');
  assert.match(en, /<html lang="en">/);
  assert.match(en, /<a class="lang" href="\/lab-notes\/" hreflang="zh-Hant" lang="zh-Hant">中文<\/a>/);
  assert.match(en, /href="\/lab-notes\/alpha-2026-12\/en\/">Alpha article title<\/a>/);
  assert.doesNotMatch(en, /阿爾法/);
  assert.match(en, /href="\/lab-notes\/beta-2026-11\/">貝塔實驗<\/a>/);
  assert.match(en, /Chinese only/);
  assert.ok(en.indexOf('alpha-2026-12') < en.indexOf('beta-2026-11'), 'newest first');
});

test('英文列表的摘要取英文根 README（README.zh-Hant.md 存在時 README.md 是英文），去掉文章連結', async () => {
  const files = await renderLabNotes(join(repo, 'tests/fixtures/lab-notes-zh-hant'), { shell, shellEn });
  const en = text(files, 'lab-notes/en/index.html');
  assert.match(en, /Gamma English Title/);
  assert.match(en, /Gamma one-line summary in English/);
  assert.doesNotMatch(en, /伽瑪/);
});

test('英文文章頁的「All experiments」回英文列表', async () => {
  const files = await renderLabNotes(join(repo, 'tests/fixtures/lab-notes'), { shell, shellEn });
  assert.match(text(files, 'lab-notes/alpha-2026-12/en/index.html'), /<a href="\/lab-notes\/en\/">← All experiments<\/a>/);
  assert.match(text(files, 'lab-notes/alpha-2026-12/index.html'), /<a href="\/lab-notes\/">← 所有實驗<\/a>/);
});

test('英文列表殼要部署', () => {
  assert.ok(REQUIRED.includes('lab-notes/en/index.html'));
  assert.match(shellEn, /<!--LAB_NOTES_LIST-->/);
});

test('首頁：非中文時 AI 實驗入口連 lab-notes/en/，跟週報入口同一套', () => {
  const html = read('index.html');
  assert.match(html, /lang==='zh'\?'lab-notes\/':'lab-notes\/en\/'/);
  assert.match(html, /lang==='zh'\?'weekly\/':'weekly\/en\/'/);
});
