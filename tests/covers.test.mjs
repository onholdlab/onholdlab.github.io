// 規格（2026-12-23，使用者 10:46 同意）：封面。每個作品只在自己的 cover.mjs 寫「拍哪一刻、主體在哪、標題和說明」，尺寸和平台規則只在 scripts/covers/specs.json。
// 圖、分享標籤、分頁圖示、/en/ 頁都由 scripts/covers.mjs 產生，手改會被這裡擋下來；遊戲改了而圖沒重拍，由 covers.spec.cjs 擋。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { REQUIRED, latestCover, withCover } from '../scripts/build-dist.mjs';
import { works, load, specs, withShare, enPage, root, frame } from '../scripts/covers.mjs';

const read = p => readFileSync(root + p, 'utf8');
function jpegSize(b) { for (let i = 2; i < b.length;) { const m = b[i + 1]; if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } }

for (const work of works()) {
  const c = await load(work), page = c.page || `${work}/index.html`;
  test(`${work}：分享資料和 cover.mjs 一致（沒過就跑 node scripts/covers.mjs --tags ${work}）`, () => {
    const h = read(page);
    assert.equal(withShare(h, work, c), h);
    if (c.share.en) assert.equal(read(`${work}/en/index.html`), enPage(work, c, /name="robots" content="noindex"/.test(h)));
  });
  test(`${work}：圖是 1200x630、夠小，圖示也在，部署時一定要有`, () => {
    for (const f of [`${work}/og.jpg`, ...(c.text ? [`${work}/en/og.jpg`] : [])]) {
      const b = readFileSync(root + f);
      assert.deepEqual(jpegSize(b), [specs.card.w, specs.card.h], f);
      assert.ok(b.length < specs.card.maxKB * 1024, f);
      assert.ok(REQUIRED.includes(f), f);
    }
    assert.ok(REQUIRED.includes(`${work}/icon.png`) && existsSync(`${root}${work}/icon.png`));
    if (c.share.en) { assert.ok(REQUIRED.includes(`${work}/en/index.html`)); assert.doesNotMatch(c.share.en.join(''), /[\u3400-\u9fff]/); }
    if (!c.keep) assert.ok(c.moments[c.use]?.why, 'use 要指到有寫理由的時刻');
  });
}
test('首頁列出的每個作品、首頁、週報、實驗：貼連結都有標題和圖', () => {
  const urls = JSON.parse(read('works.json')).works.map(w => w.url).filter(u => u.startsWith('https://onholdlab.com/')).map(u => u.slice(22) + 'index.html');
  const issues = ['weekly', 'weekly/en'].flatMap(d => readdirSync(`${root}${d}`).filter(n => /^\d{4}-/.test(n)).map(n => `${d}/${n}/index.html`));
  for (const p of ['index.html', 'lab-notes/index.html', 'lab-notes/en/index.html', ...urls, ...issues]) for (const k of ['og:title', 'og:image']) assert.match(read(p), new RegExp(`<meta property="${k}" content="[^"]+"`), `${p} ${k}`);
});
test('週報列表的封面跟著最新一期走，不用改列表頁', () => {
  assert.equal(latestCover(['weekly/en/2026-12-22/medium/cover.png', 'weekly/en/2027-01-05/medium/cover.png', 'boba/og.jpg']), 'weekly/en/2027-01-05/medium/cover.png');
  for (const p of ['weekly/index.html', 'weekly/en/index.html']) assert.match(withCover(read(p), 'weekly/en/2027-01-05/medium/cover.png'), /og:image" content="https:\/\/onholdlab\.com\/weekly\/en\/2027-01-05\/medium\/cover\.png"/);
});
test('裁切跟著主體走：主體變大、搬家，都還在畫面裡，也在正中的方形裡', () => {
  const view = { width: 1300, height: 844 };
  for (const s of [{ x: 500, y: 200, w: 300, h: 400 }, { x: 200, y: 100, w: 120, h: 300 }, { x: 600, y: 300, w: 260, h: 260 }]) {
    const f = frame(s, specs.card, view), mid = f.x + f.width / 2;
    assert.ok(s.x >= f.x && s.x + s.w <= f.x + f.width && s.y >= f.y - .01 && s.y + s.h <= f.y + f.height + .01);
    assert.ok(s.x >= mid - f.height / 2 - 1 && s.x + s.w <= mid + f.height / 2 + 1);
  }
});
const more = read('js/more-key.js');
test('「看別的作品」：每一頁和正本 js/more-key.js 一字不差', () => {
  const pages = readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => `${d.name}/index.html`).filter(p => existsSync(root + p) && read(p).includes('id="more-key"'));
  for (const p of ['ring', 'firework', 'receipt', 'boba', 'tape', 'usb', 'snooze', 'greenman', 'rehearse', 'wish-lamp', 'dodge-dog', 'clapping-cat']) assert.ok(pages.includes(`${p}/index.html`), p);
  for (const p of pages) assert.equal(read(p).match(/<script id="more-key">\n([\s\S]*?)<\/script>/)[1], more, p);
  for (const p of ['relay-ai-guess/index.html', 'midterm-sim/index.html', 'crossroad/js/survive.js', 'crossroad/js/bump.js']) assert.match(read(p), /https:\/\/onholdlab\.com\/[^"]*#works/, p);
});
