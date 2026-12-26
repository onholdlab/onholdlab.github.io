// 規格：週報頁預設是文章；按「用圖帶我看」才打開，可以走完、上一步、跳段、關掉；手機寬度不溢出、框不被切。
// 帶看的資料抓不到時，文章照常能讀，沒有 JS 錯誤。
const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => { await page.route('**/gc.zgo.at/**', r => r.abort()); });

for (const [url, go, done, lang, width] of [['/weekly/2026-12-22/', '用圖帶我看', '看完了，回文章', 'zh-Hant', 390], ['/weekly/en/2026-12-22/', 'Walk me through it', 'Back to article', 'en', 360]]) {
  test(`${url} tour is optional and works at ${width}px`, async ({ page }) => {
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height: 660 });
    await page.addInitScript(l => localStorage.setItem('ohl_lang', JSON.stringify(l)), lang);
    await page.goto(url);
    const open = page.locator('.tour-go');
    await expect(open).toHaveCount(3);
    await expect(page.locator('#tour')).toHaveCount(0);
    await expect(page.locator('#g2 .fig svg')).toBeVisible();
    await open.nth(1).click();
    await expect(page.locator('#tour')).toBeVisible();
    await expect(open.nth(1)).toHaveText(go);
    const next = page.locator('#tour .nx'), total = +(await next.locator('small').innerText()).split('/')[1];
    expect(total).toBeGreaterThan(3);
    for (let i = 0; i < total; i++) {
      await expect(next.locator('small')).toHaveText(`${i + 1} / ${total}`);
      await page.waitForTimeout(450);
      const ok = await page.evaluate(() => { const r = s => document.querySelector(`#tour ${s}`).getBoundingClientRect(), f = r('.frame'), s = r('.stage'); return f.width > 8 && f.top >= s.top - 1 && f.bottom <= s.bottom + 1 && document.documentElement.scrollWidth <= innerWidth; });
      expect(ok, `step ${i + 1}`).toBe(true);
      if (i === 1) { await page.locator('#tour .pv').click(); await expect(next.locator('small')).toHaveText(`1 / ${total}`); await next.click(); }
      if (i === total - 1) await expect(next).toContainText(done);
      await next.click();
    }
    await expect(page.locator('#tour')).toBeHidden();
    await open.nth(1).click();
    await page.locator('#tour .chs button').nth(1).click();
    await expect(page.locator('#tour .rows')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#tour')).toBeHidden();
    await expect(open.nth(1)).toBeFocused();
    expect(errors).toEqual([]);
  });
}

test('article still reads normally when tour data cannot be loaded', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/tour/news/**', r => r.abort());
  await page.goto('/weekly/2026-12-22/');
  await page.waitForTimeout(500);
  await expect(page.locator('#g1 h2')).toBeVisible();
  await expect(page.locator('.tour-go')).toHaveCount(0);
  expect(errors).toEqual([]);
});
