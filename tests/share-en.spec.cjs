// 規格（2026-12-23）：/<作品>/en/ 打開後直接進作品的英文版，朋友的畫（網址 # 後面）也帶過去。
const { test, expect } = require('@playwright/test');
for (const p of ['ring', 'firework']) test(`${p}/en：進到英文版`, async ({ page }) => {
  await page.goto(`/${p}/en/?fbclid=x`);
  await expect(page).toHaveURL(new RegExp(`/${p}/\\?.*lang=en`));
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
