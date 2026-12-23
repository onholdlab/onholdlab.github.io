// 規格（2026-12-23）：每個網頁作品用同一段語言鍵程式。正本是 js/lang-key.js，頁面是單檔，所以整段放進 <script id="lang-key">，
// 內容要和正本一字不差；語言鍵的規則改了，只改正本再放回每一頁。有放的頁面會自動檢查，不用列名單。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8').replace(/\r\n/g, '\n');
const pages = readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => `${d.name}/index.html`)
  .filter(p => existsSync(new URL(p, root)) && read(p).includes('id="lang-key"'));

test('戒指和煙火都有放語言鍵', () => { for (const p of ['ring', 'firework']) assert.ok(pages.includes(`${p}/index.html`), p); });
for (const p of pages) {
  test(`${p}：語言鍵和正本 js/lang-key.js 一字不差`, () => {
    assert.equal(read(p).match(/<script id="lang-key">\n([\s\S]*?)<\/script>/)?.[1], read('js/lang-key.js'));
  });
  test(`${p}：換語言不重新載入；短作品要說什麼時候結束、什麼時候重來`, () => {
    const h = read(p).replace(read('js/lang-key.js'), '');
    assert.doesNotMatch(h, /location\.reload\(/);
    assert.match(h, /LK\.onchange\s*=/, '頁面要自己把畫面上的字換掉');
    if (!/OhlLang\([^)]*stay/.test(h)) for (const m of [/LK\.end\(/, /LK\.again\(/]) assert.match(h, m);
  });
}
