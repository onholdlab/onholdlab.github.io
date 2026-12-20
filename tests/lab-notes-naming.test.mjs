import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// 規格（2026-12-21，Notion 代理同步信箱 SYNC-36）：AI 實驗區的中文名稱叫「AI 實驗」，
// 不叫「實驗紀錄」——陌生人看到「紀錄」會以為是作者日誌。英文系列名 LAB NOTES 不在這次範圍。
const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(repo, p), 'utf8');

test('首頁入口的中文說明是「AI 實驗」，不是「實驗紀錄」', () => {
  const html = read('index.html');
  assert.match(html, /<a class="onn" href="lab-notes\/"><b>LAB NOTES<\/b><span>AI 實驗 →<\/span>/);
  assert.match(html, /lang==='zh'\?'AI 實驗 →'/, '切換語言後的中文也一樣');
  assert.doesNotMatch(html, /實驗紀錄/);
});

test('/lab-notes/ 列表與即時閱讀頁的標題、說明、分享描述都不用「實驗紀錄」', () => {
  for (const p of ['lab-notes/index.html', 'lab-notes/read/index.html']) {
    const html = read(p);
    assert.doesNotMatch(html, /實驗紀錄/, p);
  }
  const list = read('lab-notes/index.html');
  assert.match(list, /<title>AI 實驗｜ONHOLDLAB LAB NOTES<\/title>/);
  assert.match(list, /<meta property="og:title" content="AI 實驗｜ONHOLDLAB LAB NOTES">/);
  assert.match(list, /<h1>AI 實驗<\/h1>/);
});
