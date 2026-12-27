import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from '../scripts/updates.mjs';

// 規格（2026-12-25，onholdlab 本人：官網要有更新公告，放在日誌那邊，某段期間的改動算在同一則）：
// 日誌頁分「筆記」「更新」兩區；更新的正本是 devlog/updates.json，中英兩頁和首頁日期都由它產生。
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const { updates } = JSON.parse(read('devlog/updates.json'));
const { works } = JSON.parse(read('works.json'));

test('每則都有日期、中文、英文、出處；同一作品同一天只有一則', () => {
  const seen = new Set();
  for (const u of updates) {
    assert.match(u.date, /^\d{4}-\d\d-\d\d$/);
    assert.ok(u.zh && u.en && u.src, JSON.stringify(u));
    assert.doesNotMatch(u.en, /[\u3400-\u9fff]/);
    const k = u.date + u.work;
    assert.ok(!seen.has(k), `${k} 重複，合成一則`);
    seen.add(k);
  }
});

test('收錄官網和首頁作品，排除未列出的遊戲', () => {
  const listed = works.map(w => w.repo);
  assert.ok(updates.some(u => u.work === 'site'));
  for (const u of updates) assert.ok(u.work === 'site' || listed.includes(u.work), `${u.work} 不在 works.json`);
  for (const r of listed) assert.ok(updates.some(u => u.work === r), `${r} 還沒有任何一則更新`);
});

test('寫給玩家看：沒有內部用語、PR 編號、GitHub 連結', () => {
  for (const u of updates) assert.doesNotMatch(u.zh + u.en, /審查|使用者|commit|\bPR\b|github|珠骰|Supabase|#\d/i, u.zh);
});

test('頁面和 updates.json 一致（改完要跑 node scripts/updates.mjs）', () => {
  for (const [p, html] of Object.entries(build())) assert.equal(html, read(p), p);
});

test('兩頁都有筆記和更新兩區；首頁作品清單下面有入口', () => {
  for (const p of ['devlog/index.html', 'devlog/en/index.html']) {
    const h = read(p);
    assert.match(h, /href="#notes"/); assert.match(h, /href="#updates"/);
    assert.ok(h.indexOf('id="notes"') < h.indexOf('id="updates"'));
  }
  assert.match(read('index.html'), /devlog\/'\s*:\s*'devlog\/en\/'\)\s*\+\s*'#updates'/);
});
