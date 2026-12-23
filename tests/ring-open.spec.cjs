// 規格（2026-12-23）：「敲」一開始先看到整條銀條再推近；手一碰就直接到可以畫的位置；連敲同一個地方，印子會往旁邊空的地方讓開。
const { test, expect } = require('@playwright/test');
test('敲：開場先拍整條銀條，手一碰就到位，可以馬上畫', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('/ring/?dpr=.4&lang=zh&manual');
  await page.waitForFunction(() => window.__ring, null, { timeout: 40000 });
  test.skip(!await page.evaluate(() => window.__ring.ok), '這台機器沒有 WebGL2，看不到銀條');
  await page.waitForFunction(() => window.__ring.S.mode === 'draw');
  expect(await page.evaluate(() => __ring.cam.z)).toBeGreaterThan(1.5);
  const v = page.viewportSize();
  await page.mouse.move(v.width / 2, v.height / 2); await page.mouse.down();
  expect(await page.evaluate(() => __ring.cam.z)).toBe(1);
  await page.mouse.move(v.width / 2 + 80, v.height / 2 - 60, { steps: 6 }); await page.mouse.up();
  await expect(page.locator('#use')).toHaveClass(/on/);
  await page.evaluate(() => { document.getElementById('use').click(); __ring.tick(600); });
  for (let i = 0; i < 3; i++) { await page.mouse.move(v.width / 2, v.height / 2); await page.mouse.down(); await page.evaluate(() => __ring.tick(60)); await page.mouse.up(); await page.evaluate(() => __ring.tick(16, 40)); }
  const h = await page.evaluate(() => __ring.S.hits.map(h => [h.u, h.v]));
  expect(h.length).toBe(4);
  for (let i = 1; i < h.length; i++) expect(Math.hypot(h[i][0] - h[0][0], h[i][1] - h[0][1])).toBeGreaterThan(.03);
  expect(errors).toEqual([]);
});
