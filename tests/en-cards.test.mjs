// 規格（2026-12-23）：英文貼文貼的連結，預覽卡不能出現中文。/ring/en/、/firework/en/ 只給分享用：
// 卡片是英文（標題、說明、圖各自有），打開後直接進同一頁的英文版，網址後面原本帶的東西（別人畫的圖）不能弄丟。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REQUIRED } from '../scripts/build-dist.mjs';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
for (const p of ['ring', 'firework']) {
  test(`/${p}/en/：預覽卡沒有中文，圖是英文版，部署時一定要有`, () => {
    const h = read(`${p}/en/index.html`);
    assert.doesNotMatch(h, /[\u3400-\u9fff]/);
    assert.match(h, new RegExp(`og:url" content="https://onholdlab.com/${p}/en/"`));
    assert.match(h, /og:title" content="[A-Za-z]/);
    assert.match(h, new RegExp(`og:image" content="https://onholdlab.com/${p}/(en/)?og.jpg"`));
    assert.ok(REQUIRED.includes(`${p}/en/index.html`));
  });
  test(`/${p}/en/：打開直接進英文版，網址帶的東西留著`, () => {
    const js = read(`${p}/en/index.html`).match(/<script>([\s\S]*?)<\/script>/)[1];
    let to = '';
    const go = (search, hash) => { new Function('location', 'URLSearchParams', js)({ search, hash, replace: u => { to = u; } }, URLSearchParams); return to; };
    assert.equal(go('', ''), `/${p}/?lang=en`);
    assert.equal(go('?utm_source=x', '#abc'), `/${p}/?utm_source=x&lang=en#abc`);
  });
}
test('/ring/en/：英文卡的圖上沒有中文字，所以要有自己的圖', () => {
  assert.ok(REQUIRED.includes('ring/en/og.jpg'));
  assert.match(read('ring/en/index.html'), /ring\/en\/og\.jpg/);
});
