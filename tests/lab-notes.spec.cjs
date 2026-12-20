// 規格：/lab-notes/ 在瀏覽器裡也會向 GitHub 查 onholdlab/lab-notes 的資料夾清單，
// 還沒進到部署版的新實驗會自動補進列表，連到 /lab-notes/read/?n=<資料夾> 即時閱讀。
// GitHub 查不到（離線、額度用完）時頁面照常顯示，沒有 JS 錯誤。
const { test, expect } = require('@playwright/test');

const README = '# 伽瑪新實驗\n\nONHOLDLAB　2027-01-02　[English](README.en.md)\n\n## 為什麼做這個\n\n伽瑪的第一段，有 <b>標籤</b>。\n\n[規格](files/spec.md)\n';
const README_EN = '# Gamma experiment\n\nONHOLDLAB　2027-01-02\n\nGamma body.\n';

async function mockGitHub(page, { fail = false } = {}) {
  await page.route('https://api.github.com/**', route => fail ? route.abort() : route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify([
      { name: 'gamma-2027-01', type: 'dir' },
      { name: '.github', type: 'dir' },
      { name: 'README.md', type: 'file' },
    ]),
  }));
  await page.route('https://raw.githubusercontent.com/**', route => {
    const url = route.request().url();
    if (fail) return route.abort();
    if (url.endsWith('/gamma-2027-01/README.md')) return route.fulfill({ contentType: 'text/plain', body: README });
    if (url.endsWith('/gamma-2027-01/README.en.md')) return route.fulfill({ contentType: 'text/plain', body: README_EN });
    return route.fulfill({ status: 404, body: '404: Not Found' });
  });
  await page.route('**/gc.zgo.at/**', route => route.abort());
}

for (const width of [390, 1280]) {
  test(`lab-notes list adds folders found on GitHub @${width}px`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await mockGitHub(page);
    await page.goto('/lab-notes/');
    const item = page.locator('[data-slug="gamma-2027-01"] a');
    await expect(item).toHaveText('伽瑪新實驗');
    await expect(item).toHaveAttribute('href', '/lab-notes/read/?n=gamma-2027-01');
    await expect(page.locator('[data-slug=".github"]')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
    await ctx.close();
  });
}

test('lab-notes list still works when GitHub cannot be reached', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await mockGitHub(page, { fail: true });
  await page.goto('/lab-notes/');
  await expect(page.locator('h1')).toBeVisible();
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});

test('reader renders a folder straight from GitHub, escaped, with a language switch', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await mockGitHub(page);
  await page.goto('/lab-notes/read/?n=gamma-2027-01');
  await expect(page.locator('h1')).toHaveText('伽瑪新實驗');
  await expect(page).toHaveTitle(/伽瑪新實驗/);
  await expect(page.locator('main h2').first()).toHaveText('為什麼做這個');
  await expect(page.locator('.note-body b')).toHaveCount(0);
  await expect(page.locator('.note-body')).toContainText('<b>標籤</b>');
  await expect(page.locator('.note-body a', { hasText: '規格' })).toHaveAttribute('href', 'https://github.com/onholdlab/lab-notes/blob/main/gamma-2027-01/files/spec.md');
  await expect(page.locator('a.lang')).toHaveAttribute('href', '/lab-notes/read/?n=gamma-2027-01&lang=en');
  await page.locator('a.lang').click();
  await expect(page.locator('h1')).toHaveText('Gamma experiment');
  expect(errors).toEqual([]);
});

test('reader refuses folder names that are not plain names', async ({ page }) => {
  await mockGitHub(page);
  await page.goto('/lab-notes/read/?n=../secrets');
  await expect(page.locator('h1')).toHaveText(/找不到/);
});
