const { test, expect } = require('@playwright/test');

// 同一條標題連結裡，作品名、版本、狀態必須各有自己的字級與字重。
for (const path of ['/devlog/', '/devlog/en/']) {
  test(path + ' 每則標題有三層文字', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path + '#updates');
    const links = page.locator('.up h4 a');
    expect(await links.count()).toBeGreaterThan(0);
    expect(await links.evaluateAll(items => items.every(a => {
      const parts = ['.work-name', '.version', '.status'].map(s => a.querySelector(s));
      if (!parts.every(p => p && p.textContent.trim())) return false;
      const [name, version, status] = parts.map(p => getComputedStyle(p));
      return /^V\d+\.\d+$/.test(parts[1].textContent) &&
        parseFloat(name.fontSize) > parseFloat(status.fontSize) &&
        parseFloat(status.fontSize) > parseFloat(version.fontSize) &&
        +name.fontWeight > +status.fontWeight && +status.fontWeight > +version.fontWeight &&
        name.color !== version.color && status.color !== version.color &&
        a.textContent === parts.map(p => p.textContent).join(' ') + ' →';
    }))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
}
