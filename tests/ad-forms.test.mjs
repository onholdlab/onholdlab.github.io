// 規格（onholdlab 本人 2026-12-24）：首頁廣告要「展示不同的型態」。改其中一種時，其他種不能不見。
// 起因：第 1 版有五種，照回饋加按鈕時改成只剩三種（同型：12-23「敲」影片三種剪法改成兩種）。
// 測試只能新增，所以之後要少一種，得先由本人同意改這個檔。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const pool = html.slice(html.indexOf('const AD_POOL=['), html.indexOf('const AD_TX='));
const rows = [...pool.matchAll(/\{k:'(\w+)',id:'(\w+)'([^}]*)\}/g)].map(m => ({ k: m[1], id: m[2], rest: m[3] }));
const FORMS = ['app', 'video', 'poster', 'pic', 'chat', 'window', 'dialog'];

test('七種廣告形式都在', () => {
  for (const k of FORMS) assert.ok(rows.some(r => r.k === k), '少了這種形式：' + k);
});
test('每一種形式有自己的版面，不是同一個框換內容', () => {
  for (const k of FORMS) {
    assert.match(html, new RegExp('\\.ad\\.' + k + '[ .,{]'), k + ' 沒有自己的樣式');
    assert.match(html, new RegExp('\\n ' + k + ':\\(P,A,'), k + ' 沒有自己的畫法');
  }
});
test('每張廣告都有地方去；還沒公開的要標即將推出', () => {
  for (const r of rows) assert.ok(/url:'/.test(r.rest) || r.k === 'chat', r.id + ' 點了沒地方去');
  assert.match(html, /class="soon">\$\{esc\(A\.soon\)\}/);
});
test('七種語言的廣告文字都齊', () => {
  const tx = html.slice(html.indexOf('const AD_TX='), html.indexOf('const adT='));
  for (const l of ['zh', 'en', 'ja', 'ko', 'es', 'de', 'fr']) {
    const line = tx.split('\n').find(x => x.startsWith(` ${l}:{`));
    assert.ok(line, '缺語言 ' + l);
    for (const id of ['game', 'story', 'play', 'go', 'soon', 'chat', ...new Set(rows.map(r => r.id))]) assert.match(line, new RegExp('[{,]' + id + ':'), l + ' 缺 ' + id);
  }
});
