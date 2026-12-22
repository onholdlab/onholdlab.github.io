// 規格（2026-12-22）：存貨作品分階段發佈。十個互動網頁先放在自己的網址上線，還沒發的不列在首頁（works.json）也不給搜尋引擎收錄；
// 發佈那天才加進 works.json，同時拿掉 noindex。每頁單檔、中英文都有、有 1200x630 分享圖，部署時少一頁就停。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REQUIRED } from '../scripts/build-dist.mjs';

const PAGES = ['ring', 'rehearse', 'typing', 'greenman', 'snooze', 'boba', 'firework', 'tape', 'usb', 'receipt'];
const at = p => new URL(`../${p}`, import.meta.url);
const read = p => readFileSync(at(p), 'utf8');
const works = JSON.parse(read('works.json')).works.map(w => w.url);

function jpegSize(b) {
  let i = 2;
  while (i < b.length) {
    const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + len;
  }
  return null;
}

for (const p of PAGES) {
  const html = () => read(`${p}/index.html`);
  const meta = n => html().match(new RegExp(`<meta (?:property|name)="${n}" content="([^"]*)"`))?.[1] ?? '';

  test(`${p}：部署時一定要有頁面和分享圖`, () => {
    for (const f of [`${p}/index.html`, `${p}/og.jpg`]) assert.ok(REQUIRED.includes(f), f);
  });
  test(`${p}：還沒發的不收錄，發了才收錄`, () => {
    const listed = works.includes(`https://onholdlab.com/${p}/`), hidden = /noindex/.test(meta('robots'));
    assert.equal(hidden, !listed, listed ? '已經在首頁，要拿掉 noindex' : '還沒發，要有 noindex');
  });
  test(`${p}：分享預覽用完整網址，中英文都有，圖是 1200x630`, () => {
    assert.equal(meta('og:url'), `https://onholdlab.com/${p}/`);
    assert.equal(meta('og:image'), `https://onholdlab.com/${p}/og.jpg`);
    for (const n of ['og:title', 'og:description']) {
      assert.match(meta(n), /[\u4e00-\u9fff]/, n);
      assert.match(meta(n), /[A-Za-z]{3}/, n);
    }
    assert.deepEqual(jpegSize(readFileSync(at(`${p}/og.jpg`))), [1200, 630]);
  });
  test(`${p}：單檔、不用 100vh、有計數、不用底線`, () => {
    const h = html();
    assert.doesNotMatch(h, /\b100vh\b/);
    assert.doesNotMatch(h, /text-decoration:\s*underline/);
    assert.match(h, /data-goatcounter="https:\/\/onholdlab\.goatcounter\.com\/count"/);
    assert.deepEqual([...h.matchAll(/<(?:script|img|link)[^>]+(?:src|href)="(?!https?:|\/\/|data:|#)([^"]+)"/g)].map(m => m[1]), []);
  });
}
