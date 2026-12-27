// 規格：中英文日誌的分區用深淺兩色，不再把次要文字調淡一次。鍵盤走到哪一區，哪一區才亮紅色。
const {test, expect} = require('@playwright/test');

for (const path of ['/devlog/', '/devlog/en/']) {
  for (const colorScheme of ['light', 'dark']) {
    test(path + ' ' + colorScheme + ' 分區文字與鍵盤焦點', async ({page}) => {
      await page.emulateMedia({colorScheme});
      await page.goto(path);
      const current = page.locator('.jump a[aria-current]');
      const other = page.locator('.jump a:not([aria-current])');
      const color = link => link.evaluate(el => getComputedStyle(el).color);
      const accent = await color(page.locator('.series'));
      const ink = await color(page.locator('h1'));
      const muted = await color(page.locator('footer'));
      expect(await color(current)).toBe(ink);
      expect(await color(other)).toBe(muted);
      await page.locator('.top a').last().focus();
      for (const link of [current, other]) {
        await page.keyboard.press('Tab');
        await expect(link).toBeFocused();
        expect(await color(link)).toBe(accent);
        await expect(link).toHaveCSS('opacity', '1');
      }
      expect(await color(current)).toBe(ink);
    });
  }
}
