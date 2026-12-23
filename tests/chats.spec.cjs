// 規格（onholdlab 2026-12-23 19:38）：開頭先看到聊天列表，點進聊天框才開始故事；不同的聊天框是不同的故事。
// 列表只放點得進去的故事；加一個故事＝在 STORIES 加一筆。
const { test, expect } = require('@playwright/test');
const go = async (page, q = '') => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/goatcounter|zgo\.at/, r => r.abort());
  await page.goto('/chats/' + q); return errors;
};
for (const [w, h] of [[390, 780], [360, 640], [1280, 720]]) test(`${w}x${h}：先停在列表，不會自己開始；點聊天框才進故事`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  const errors = await go(page, '?lang=zh');
  await page.waitForTimeout(1500);
  expect(new URL(page.url()).pathname).toBe('/chats/');
  const row = page.locator('#list button').first(), b = await row.boundingBox();
  expect(b.height).toBeGreaterThanOrEqual(56); expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(w);
  expect(errors).toEqual([]);
  await row.click(); await page.waitForURL('**/typing/**', { timeout: 6000 });
  await page.waitForFunction(() => typeof phase !== 'undefined');
});
test('每個聊天框都通到真的頁面，亮著的窗跟故事一樣多', async ({ page, request }) => {
  await go(page);
  const s = await page.evaluate(() => ({ urls: STORIES.map(x => x.url), lit: windows().filter(x => x.story >= 0).length, rows: document.querySelectorAll('#list button').length }));
  expect(s.rows).toBe(s.urls.length); expect(s.lit).toBe(s.urls.length);
  for (const u of s.urls) expect((await request.get(u)).status()).toBe(200);
});
test('點亮著的窗也能進故事', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 }); await go(page); await page.waitForTimeout(300);
  const [x, y] = await page.evaluate(() => { const q = windows().find(v => v.story === 0); return [q.x + q.w / 2, q.y + q.h / 2]; });
  await page.mouse.click(x, y); await page.waitForURL('**/typing/**', { timeout: 6000 });
});
test('換語言，列表跟著換，進故事也是那個語言', async ({ page }) => {
  await go(page, '?lang=zh'); const row = page.locator('#list button').first();
  await expect(row).toContainText('那就先這樣吧'); await page.locator('#lg button').click();
  await expect(row).not.toContainText(/[\u4e00-\u9fff]/); await row.click();
  await page.waitForURL('**/typing/**'); await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
test('從故事按上一頁，回到能再點的列表', async ({ page }) => {
  await go(page, '?lang=zh'); const row = page.locator('#list button').first();
  await row.click(); await page.waitForURL('**/typing/**'); await page.goBack(); await page.waitForURL('**/chats/**');
  await expect(row).toBeVisible(); await expect.poll(() => page.evaluate(() => +getComputedStyle(document.querySelector('#ui')).opacity)).toBe(1);
  await row.click(); await page.waitForURL('**/typing/**', { timeout: 6000 });
});

// 規格（onholdlab 2026-12-23 20:16）：有劇情的好朋友，頭像不能是預設的灰色人形；用 ASCII 畫他的臉。
test('每個聊天的頭像都是用字畫出來的臉，不是預設人形', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 }); const errors = await go(page, '?lang=zh');
  const a = await page.evaluate(() => [...document.querySelectorAll('#list button')].map((b, n) => {
    const c = b.querySelector('canvas'), f = STORIES[n].face; if (!c || !f) return null;
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let lit = 0, warm = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i] + d[i + 1] + d[i + 2] > 240) lit++; if (d[i] > 120 && d[i] > d[i + 2] * 1.6) warm++; }
    const r = c.getBoundingClientRect(); return { lit: lit / (c.width * c.height), warm, kinds: new Set(f.t).size, len: f.t.length === f.c * f.r && f.b.length === f.t.length && f.w.length === f.t.length, w: r.width, h: r.height, sharp: c.width / r.width };
  }));
  expect(await page.locator('#list svg').count()).toBe(0); expect(errors).toEqual([]);
  for (const v of a) { expect(v).not.toBeNull(); expect(v.len).toBe(true); expect(v.kinds).toBeGreaterThan(15); expect(v.lit).toBeGreaterThan(.1); expect(v.warm).toBeGreaterThan(50); expect(v.w).toBeGreaterThanOrEqual(56); expect(v.w).toBe(v.h); expect(v.sharp).toBeGreaterThanOrEqual(2); }
});
