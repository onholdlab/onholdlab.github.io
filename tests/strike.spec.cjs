// 規格：/strike/ 打得開、沒有 JS 錯誤；能算圖就能敲，敲痕寫進網址；不能算圖就請人換瀏覽器，不留空白畫面。
const { test, expect } = require('@playwright/test');
for (const [name, viewport] of [['手機', { width: 390, height: 844 }], ['桌面', { width: 1280, height: 800 }]]) {
  test(`敲：${name}打得開、敲得動或有說明`, async ({ page }) => {
    test.setTimeout(90000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize(viewport);
    await page.goto('/strike/?dpr=0.4&tex=low');
    await page.waitForFunction(() => window.__ring?.ok || !document.getElementById('no').hidden, null, { timeout: 40000 });
    if (await page.evaluate(() => Boolean(window.__ring?.ok))) {
      await page.waitForFunction(() => window.__ring.S.mode === 'flat', null, { timeout: 40000 });
      await page.mouse.click(viewport.width / 2, viewport.height / 2);
      await expect.poll(() => page.evaluate(() => location.hash.length), { timeout: 30000 }).toBeGreaterThan(1);
    } else await expect(page.locator('#why')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}
