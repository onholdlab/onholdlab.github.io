const { test, expect } = require('@playwright/test');

// 開發資訊與隱私權沿用首頁的自製下拉，保留網址、語言設定和鍵盤操作。
for (const path of ['/devlog/', '/devlog/en/']) {
  test(path + ' 作品選單連動網址與上一頁', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    await page.goto(path + '#updates-crossroad');
    const key = page.locator('.picker-key');
    await expect(key).toHaveText(await page.locator('option:checked').textContent(), { timeout: 1800 });
    await key.press('ArrowDown');
    const list = page.locator('.picker-options');
    await expect(list.locator('button').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(key).toBeFocused();
    await expect(list).toBeHidden();
    await key.click();
    await list.locator('button[value="ring-page"]').click();
    await expect(page).toHaveURL(/#updates-ring-page$/);
    await expect(key).toBeFocused();
    await page.goBack();
    await expect(key).toHaveText(await page.locator('option[value=crossroad]').textContent());
    await key.click();
    await expect(list.locator('[aria-pressed=true]')).toHaveAttribute('value', 'crossroad');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
}

test('隱私權沿用八語選擇、記得設定，點外面收起', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto('/privacy/');
  const key = page.locator('.picker-key');
  await expect(key).toBeVisible({ timeout: 1800 });
  await key.click();
  const list = page.locator('.picker-options');
  await expect(list.locator('button')).toHaveCount(8);
  await list.getByText('日本語').click();
  await expect(page.locator('#ja')).toBeVisible();
  await expect(key).toHaveText('日本語');
  await page.goto('/privacy/');
  await expect(key).toHaveText('日本語');
  await key.click();
  await page.mouse.click(8, 24);
  await expect(list).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
