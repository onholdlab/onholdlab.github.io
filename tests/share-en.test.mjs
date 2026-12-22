// 規格（2026-12-23）：發英文貼文用的分享網址 /<作品>/en/，預覽卡片的標題、說明、圖片都是英文，沒有中文字；
// 打開後直接進作品的英文版。社群平台只讀網頁裡寫死的那一份預覽，所以中英文要各有一個網址。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REQUIRED } from '../scripts/build-dist.mjs';

for (const p of ['ring', 'firework']) test(`${p}/en：分享卡片全英文、部署一定要有`, () => {
  assert.ok(REQUIRED.includes(`${p}/en/index.html`), 'REQUIRED');
  const h = readFileSync(new URL(`../${p}/en/index.html`, import.meta.url), 'utf8');
  assert.doesNotMatch(h, /[\u3400-\u9fff]/, '不能有中文字');
  const meta = n => h.match(new RegExp(`<meta (?:property|name)="${n}" content="([^"]*)"`))?.[1] ?? '';
  for (const n of ['og:title', 'og:description', 'twitter:title', 'twitter:description']) assert.match(meta(n), /[A-Za-z]{3}/, n);
  assert.equal(meta('og:url'), `https://onholdlab.com/${p}/en/`);
  assert.equal(meta('twitter:card'), 'summary_large_image');
  const img = meta('og:image');
  assert.equal(meta('twitter:image'), img);
  assert.ok(REQUIRED.includes(img.replace('https://onholdlab.com/', '')), img);
});
