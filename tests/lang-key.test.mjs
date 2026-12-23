// 規格（2026-12-23）：每個網頁作品用同一段語言鍵程式。正本是 js/lang-key.js，頁面是單檔，所以整段放進 <script id="lang-key">，
// 內容要和正本一字不差；語言鍵的規則改了，只改正本再放回每一頁。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const PAGES = ['ring', 'firework', 'typing'];
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

for (const p of PAGES) {
  test(`${p}：語言鍵和正本 js/lang-key.js 一字不差`, () => {
    const block = read(`${p}/index.html`).match(/<script id="lang-key">\n([\s\S]*?)<\/script>/)?.[1];
    assert.ok(block, '頁面裡要有 <script id="lang-key">');
    assert.equal(block, read('js/lang-key.js'));
  });
  test(`${p}：換語言不重新載入頁面`, () => {
    const h = read(`${p}/index.html`);
    assert.doesNotMatch(h, /location\.reload\(/);
    assert.match(h, /LK\.onchange\s*=/, '頁面要自己把畫面上的字換掉');
  });
}
