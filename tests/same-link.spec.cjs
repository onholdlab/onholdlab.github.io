// 規格（2026-12-23）：同一個作品改版，已經發出去的連結要打開最新版。「畫一個印」（/ring/）是「敲」（/strike/）的新版，
// 所以 /strike/ 直接換到 /ring/；只有網址 # 後面帶著敲痕的（別人敲到一半傳出去的），新版讀不懂那種格式，留在原本那頁讓他接著敲。
const { test, expect } = require('@playwright/test');

test('敲：貼文裡的舊連結打開新版，語言參數跟著帶過去', async ({ page }) => {
  await page.goto('/strike/');
  await expect(page).toHaveURL(/\/ring\/$/);
  await page.goto('/strike/?lang=en&fbclid=x');
  await expect(page).toHaveURL(/\/ring\/\?lang=en&fbclid=x$/);
});

test('敲：別人敲到一半傳來的連結留在原本那頁，敲痕還在', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/strike/?dpr=0.4&tex=low');
  await page.waitForFunction(() => window.__ring?.ok || !document.getElementById('no').hidden, null, { timeout: 40000 });
  await page.goto('about:blank');
  await page.goto('/strike/#hgAPCAgAPCBe');
  await page.waitForTimeout(500);
  expect(new URL(page.url()).pathname).toBe('/strike/');
  if (await page.evaluate(() => Boolean(window.__ring?.ok))) expect(await page.evaluate(() => window.__ring.S.from)).toBe(2);
});

test('敲：在原本那頁按重來，會到新版', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/strike/#hgAPCAgAPCBe');
  await page.waitForFunction(() => window.__ring?.ok || !document.getElementById('no').hidden, null, { timeout: 40000 });
  test.skip(!(await page.evaluate(() => Boolean(window.__ring?.ok))), '這台機器不能算圖，頁面只顯示說明，沒有「重來」可按');
  await page.evaluate(() => document.getElementById('again').click());
  await expect(page).toHaveURL(/\/ring\/$/);
});
