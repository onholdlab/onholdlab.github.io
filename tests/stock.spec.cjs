// 規格（2026-12-22）：十個存貨作品在手機與桌面寬度都能開、沒有 JS 錯誤，而且第一個操作有反應。
const { test, expect } = require('@playwright/test');
const open = async (page, path, size) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
  if (size) await page.setViewportSize(size);
  await page.goto(path);
  await page.waitForTimeout(700);
  return errors;
};
const phone = { width: 390, height: 844 };
test.use({ locale: 'zh-TW' });

for (const p of ['ring', 'rehearse', 'typing', 'greenman', 'snooze', 'boba', 'firework', 'tape', 'usb', 'receipt'])
  for (const size of [phone, { width: 1280, height: 800 }])
    test(`${p} @${size.width}px：能開、沒有 JS 錯誤、不會左右捲`, async ({ page }) => {
      const errors = await open(page, `/${p}/`, size);
      expect(errors).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });

test('再五分鐘：按一下就多睡，一直按到底會回到 6:59', async ({ page }) => {
  await open(page, '/snooze/', phone);
  await page.click('#b');
  await expect(page.locator('#day')).toHaveText('多睡了 5 分鐘', { timeout: 5000 });
  for (let i = 0; i < 30 && await page.locator('#b').textContent() === '再五分鐘'; i++) await page.click('#b');
  await expect(page.locator('#clk')).toHaveText('6:59');
  await expect(page.locator('#b')).toHaveText('起床');
});

test('差一碼：對到第七碼都中，第八碼差一', async ({ page }) => {
  await open(page, '/receipt/', phone);
  for (let i = 0; i < 8; i++) { await page.mouse.click(195, 400); await page.waitForTimeout(120); }
  await expect(page.locator('#say')).toContainText('差一碼');
  const a = await page.locator('#a').innerText(), b = await page.locator('#b').innerText();
  const n = s => s.replace(/\D/g, '');
  expect(n(b).slice(0, 7)).toBe(n(a).slice(0, 7));
  expect(+n(a)[7] - +n(b)[7]).toBe(1);
});

test('再翻一次：第一次一定插不進去', async ({ page }) => {
  await open(page, '/usb/', phone);
  await page.mouse.move(195, 540); await page.mouse.down(); await page.mouse.move(195, 100, { steps: 12 }); await page.mouse.up();
  await expect(page.locator('#say')).toContainText('插反了');
  await expect(page.locator('#k')).toContainText('1');
});

test('講到哪，指到哪：練完會列出時間，稿子可以換', async ({ page }) => {
  await open(page, '/rehearse/', phone);
  await page.click('#st');
  await expect(page.locator('#now')).toContainText('今天要講');
  for (let i = 0; i < 40 && await page.locator('#pr.on').count(); i++) { await page.mouse.click(300, 700); await page.waitForTimeout(30); }
  await expect(page.locator('#re')).toContainText('練完了');
});

test('畫什麼，炸什麼：發射後網址帶著畫，朋友打開看得到幾發', async ({ page }) => {
  await open(page, '/firework/', phone);
  await page.mouse.move(120, 200); await page.mouse.down(); await page.mouse.move(260, 220, { steps: 8 }); await page.mouse.move(180, 330, { steps: 8 }); await page.mouse.up();
  await page.click('#go');
  await expect.poll(() => page.evaluate(() => location.hash.length)).toBeGreaterThan(10);
  const hash = await page.evaluate(() => location.hash);
  await page.goto('about:blank'); await page.goto('/firework/' + hash);
  await expect(page.locator('#m')).toContainText('1 發');
});

test('畫什麼，炸什麼：壞掉的網址當作沒有，照樣可以畫', async ({ page }) => {
  const errors = await open(page, '/firework/#%E0%A4%A..__!!', phone);
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
  await expect(page.locator('#m')).toContainText('用手指畫');
});
