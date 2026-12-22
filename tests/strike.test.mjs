// 規格（2026-12-22）：/strike/ 是互動作品「敲 Strike」。敲一條銀，往上推就彎成戒指；敲痕寫在網址的 # 後面，可以傳給別人接著敲。
// 頁面單檔，不載入圖片或外部程式（GoatCounter 計數除外）；分享預覽中英文都看得懂，預覽圖不先露出戒指。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REQUIRED } from '../scripts/build-dist.mjs';

const at = p => new URL(`../${p}`, import.meta.url);
const html = () => readFileSync(at('strike/index.html'), 'utf8');
const meta = name => html().match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`))?.[1] ?? '';

test('敲：部署時一定要有這一頁和預覽圖', () => {
  for (const p of ['strike/index.html', 'strike/og.jpg']) assert.ok(REQUIRED.includes(p), p);
});

test('敲：分享預覽用完整網址，標題與說明中英文都有', () => {
  assert.equal(meta('og:url'), 'https://onholdlab.com/strike/');
  for (const n of ['og:image', 'twitter:image']) assert.equal(meta(n), 'https://onholdlab.com/strike/og.jpg');
  for (const n of ['og:title', 'og:description', 'twitter:title', 'twitter:description']) {
    assert.match(meta(n), /[\u4e00-\u9fff]/, n);
    assert.match(meta(n), /[A-Za-z]{4}/, n);
  }
  assert.doesNotMatch(meta('og:description') + meta('og:title'), /戒指|\bring\b/i, '預覽文字不先說會變成戒指');
});

test('敲：預覽圖是 1200x630', () => {
  const b = readFileSync(at('strike/og.jpg'));
  let i = 2;
  while (i < b.length) {
    const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xc3) { assert.deepEqual([b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)], [1200, 630]); return; }
    i += 2 + len;
  }
  assert.fail('讀不到圖片大小');
});

test('敲：除了 GoatCounter 不載入任何外部檔案或圖片', () => {
  const src = [...html().matchAll(/<(?:script|img|link|iframe|video|audio|source)\b[^>]*\b(?:src|href)="([^"]+)"/gi)].map(m => m[1])
    .filter(u => u !== 'https://onholdlab.com/strike/');
  assert.deepEqual(src, ['//gc.zgo.at/count.js']);
  assert.doesNotMatch(html(), /url\((?!#|"data:)|\bfetch\(|XMLHttpRequest|sendBeacon/);
});

test('敲：太陽反光的算式不會溢位（部分手機會把整枚戒指畫成純黑純白）', () => {
  const s = html();
  assert.doesNotMatch(s, /pow\([^;]*,26\.\)/, '高次方改用連乘');
  const sun = s.match(/vec3 sun\(vec3 d,float b\)\{.*\}/)?.[0] ?? '';
  const exps = sun.match(/exp\(/g) ?? [];
  assert.ok(exps.length > 0 && exps.length === (sun.match(/exp\(-min\(/g) ?? []).length, 'exp 的指數要先封頂');
});
