// 規格（2026-12-24）：首頁封面要拍到整隻貓。起因：舞台變高後貓掉到畫面下緣，重拍只剩耳朵，而比對測試仍會通過（它只比新舊是否一樣）。
const { test, expect } = require('@playwright/test');
test('首頁封面：拍照時整隻貓都在畫面裡', async ({ page }) => {
  const c = (await import('../assets/site/cover.mjs')).default, m = c.moments[c.use];
  await page.setViewportSize({ width: 1300, height: 844 }); await page.goto('/?lang=en');
  await page.addStyleTag({ content: c.css || '' }); // 貓會自己走，用拍照時同一組設定固定住
  await page.waitForTimeout(500);
  if (m.set) await page.evaluate(m.set);
  const b = await page.evaluate(m.subject);
  expect(b.y).toBeGreaterThanOrEqual(0); expect(b.y + b.h).toBeLessThanOrEqual(844);
});
