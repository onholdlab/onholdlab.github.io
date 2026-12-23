// 規格（2026-12-24）：「敲」彎成戒指後，可以切換看 3D 列印出來的樣子，並免費下載列印檔；
// 檔案是沒有破洞的 STL、單位 mm、內徑等於畫面上選的數字；重來之後按鈕收起來，變回銀的。
const { test, expect } = require('@playwright/test');
const fs = require('fs');
test('敲：看印出來的樣子、下載 3D 檔', async ({ page }) => {
  test.setTimeout(120000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('/ring/?dpr=.4&lang=zh&manual');
  await page.waitForFunction(() => window.__ring, null, { timeout: 40000 });
  test.skip(!await page.evaluate(() => window.__ring.ok), '這台機器沒有 WebGL2');
  await expect(page.locator('#pr')).toBeHidden();
  const v = page.viewportSize();
  await page.mouse.move(v.width / 2, v.height / 2); await page.mouse.down();
  await page.mouse.move(v.width / 2 + 70, v.height / 2 - 50, { steps: 6 }); await page.mouse.up();
  await page.evaluate(() => { document.getElementById('use').click(); __ring.tick(50, 20); __ring.finish(); __ring.tick(50, 110, false); });
  await expect(page.locator('#see')).toBeVisible();
  await expect(page.locator('#stl')).toBeHidden();
  await page.locator('#see').click();
  await expect(page.locator('#size')).toHaveText('內徑 17 mm');
  await page.locator('#plus').click();
  await expect(page.locator('#size')).toHaveText('內徑 17.5 mm');
  const [d] = await Promise.all([page.waitForEvent('download'), page.locator('#stl').click()]);
  expect(d.suggestedFilename()).toBe('make-your-mark-17.5mm.stl');
  const b = fs.readFileSync(await d.path()), n = b.readUInt32LE(80);
  expect(b.length).toBe(84 + n * 50);
  // 每條邊剛好被兩個三角形共用、方向相反＝沒有破洞
  const edges = new Map(), id = new Map(); let min = 1e9;
  const key = o => { const k = b.toString('latin1', o, o + 12); if (!id.has(k)) { id.set(k, id.size); min = Math.min(min, Math.hypot(b.readFloatLE(o), b.readFloatLE(o + 4))); } return id.get(k); };
  for (let i = 0; i < n; i++) { const o = 84 + i * 50 + 12, t = [key(o), key(o + 12), key(o + 24)];
    for (let e = 0; e < 3; e++) { const x = t[e], y = t[(e + 1) % 3], k = x < y ? x * 2 ** 26 + y : y * 2 ** 26 + x; edges.set(k, (edges.get(k) || 0) + (x < y ? 1 : 1000)); } }
  expect([...edges.values()].every(c => c === 1001)).toBe(true);
  expect(min * 2).toBeCloseTo(17.5, 2);
  await page.evaluate(() => { document.getElementById('again').click(); });
  await expect(page.locator('#pr')).toBeHidden();
  expect(errors).toEqual([]);
});
