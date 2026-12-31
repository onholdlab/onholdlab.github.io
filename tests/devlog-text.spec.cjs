const { test, expect } = require('@playwright/test');

// 開發資訊展開後，所有作品以無底色、無框的文字在頁內換行，清單不另設捲軸。
for (const path of ['/devlog/', '/devlog/en/']) {
  test(path + ' 作品清單完整展開', async ({ page }) => {
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 640 });
      await page.goto(path + '#updates-typing-page');
      await page.locator('.picker-key').click();
      const list = page.locator('.picker-options');
      await expect(list.locator('button:visible')).toHaveCount(await page.locator('.pick option').count());
      expect(await list.evaluate(el => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(await page.locator('.pick, .pick .picker, .pick .picker-options, .pick button').evaluateAll(nodes =>
        nodes.every(node => {
          const s = getComputedStyle(node);
          return s.backgroundColor === 'rgba(0, 0, 0, 0)' && s.borderWidth === '0px' && s.boxShadow === 'none';
        }))).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await list.locator('button').last().click();
    }
  });
}
