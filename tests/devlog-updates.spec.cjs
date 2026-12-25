const { test, expect } = require('@playwright/test');

// 規格：更新可以按作品看，網址帶得走；首頁入口連到更新區；窄手機不超出畫面。
for (const [path, all] of [['/devlog/', '全部'], ['/devlog/en/', 'All']]) {
  test(`${path} 按作品看、看回全部、網址直接打開`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path);
    const total = await page.locator('.up').count();
    await page.locator('.pick a[href="#updates-ring-page"]').click();
    const shown = page.locator('.up:visible');
    expect(await shown.count()).toBeGreaterThan(0);
    expect(await shown.count()).toBeLessThan(total);
    for (const w of await shown.evaluateAll(e => e.map(x => x.dataset.w))) expect(w).toBe('ring-page');
    expect(await page.locator('.day:visible').count()).toBe(await shown.count());
    await expect(page.locator('.pick [aria-current]')).toHaveAttribute('href', '#updates-ring-page');
    await page.locator('.pick').getByText(all, { exact: true }).click();
    await expect(page.locator('.up:visible')).toHaveCount(total);
    await page.goto('about:blank');
    await page.goto(path + '#updates-crossroad');
    await expect(page.locator('.pick')).toBeInViewport();
    await expect(page.locator('.up:visible').first()).toHaveAttribute('data-w', 'crossroad');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
}

test('切換語言時留在同一個作品的更新', async ({ page }) => {
  await page.goto('/devlog/#updates-ring-page');
  await page.locator('a.lang').click();
  await expect(page).toHaveURL(/\/devlog\/en\/#updates-ring-page$/);
});

test('首頁作品清單下面的入口會到更新區，英文到英文頁', async ({ page }) => {
  await page.goto('/?lang=zh');
  await expect(page.locator('#news .upd a')).toHaveText(/最近更新 \d\d-\d\d →/);
  await page.goto('/?lang=en');
  await page.locator('#news .upd a').click();
  await expect(page).toHaveURL(/\/devlog\/en\/#updates$/);
  await expect(page.locator('#updates h2')).toBeInViewport();
});
