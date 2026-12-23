// 規格（2026-12-23，使用者看過第一版後定的）：長作品（對方正在輸入）的語言鍵一直在左下角，碰畫面也不會消失，不會一閃一閃；
// 只有整個聊天畫面讓給全螢幕的一幕時，跟著聊天畫面一起讓開。隨時可以換語言，故事停在原地，畫面上的對話一起換。
const { test, expect } = require('@playwright/test');
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
async function open(page, path) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
  await page.goto(path);
  await page.evaluate(() => { window.__same = 1; });
  return errors;
}
const key = page => page.locator('#lg button');
const all = page => page.evaluate(() => [...document.querySelectorAll('#log p:not(.d):not(.k):not(.t),#say button,#hint,#st')].filter(e => e.checkVisibility()).map(e => e.innerText).join('\n'));

test('對方正在輸入：鍵一直在左下角，碰了畫面也不消失', async ({ page }) => {
  test.setTimeout(60000);
  const errors = await open(page, '/typing/?lang=en');
  const b = await key(page).boundingBox();
  expect(b.width).toBeGreaterThanOrEqual(44); expect(b.x).toBeLessThan(30); expect(844 - b.y - b.height).toBeLessThan(30);
  await page.evaluate(() => { window.__off = 0; new MutationObserver(() => { if (document.querySelector('#lg').className) window.__off++; }).observe(document.querySelector('#lg'), { attributes: true }); });
  for (let i = 0; i < 5; i++) { await page.mouse.click(195, 420); await page.waitForTimeout(600); }
  expect(await page.evaluate(() => window.__off)).toBe(0);
  await expect(page.locator('#lg')).toHaveCSS('opacity', '1');
  expect(errors).toEqual([]);
});

test('對方正在輸入：開頭訊息還在打的時候換語言，後面全是新語言', async ({ page }) => {
  test.setTimeout(60000);
  const errors = await open(page, '/typing/?lang=en');
  await page.waitForTimeout(900);
  await key(page).click();
  await expect(page.locator('#log .m')).toHaveCount(2, { timeout: 15000 });
  await expect(page.locator('#log')).toHaveText(/在嗎\s*我明天要搬走了/);
  expect(await all(page)).not.toMatch(/[a-z]{3}/);
  expect(errors).toEqual([]);
});

test('對方正在輸入：走到一半來回換語言，進度不變，畫面上的話一起換', async ({ page }) => {
  test.setTimeout(120000);
  const errors = await open(page, '/typing/?lang=en');
  const state = () => page.evaluate(() => ({ round, phase, got: got.map(q => q.g), left: dots.map(q => q.g) }));
  // 他打到一半、可以接話的時候
  await page.waitForFunction(() => ct_ && document.querySelector('#say.now button'), null, { timeout: 60000 });
  const a = await state();
  await key(page).click();
  expect(await state()).toEqual(a);
  expect(await all(page)).not.toMatch(/[a-z]{3}/);
  await page.locator('#say button').first().click();
  await expect(page.locator('#log .m')).toHaveCount(3, { timeout: 15000 });
  expect(await all(page)).not.toMatch(/[a-z]{3}/);
  // 換回去也對得回來
  await key(page).click();
  expect(await all(page)).not.toMatch(/[\u4e00-\u9fff]/);
  // 他傳出來、輪到我選的時候
  await page.waitForFunction(() => phase === 'said' && document.querySelectorAll('#say.on button').length === 2, null, { timeout: 60000 });
  await key(page).click();
  expect(await all(page)).not.toMatch(/[a-z]{3}/);
  await page.locator('#say button').first().click();
  await expect(page.locator('#log')).toContainText('對，早上的車', { timeout: 10000 });
  expect(await page.evaluate(() => window.__same)).toBe(1);
  expect(errors).toEqual([]);
});

test('對方正在輸入：缺字的句子換語言還是缺字；結局也會換', async ({ page }) => {
  const errors = await open(page, '/typing/?lang=en');
  await page.evaluate(() => { run_++; line(hole(S.R[0].r[0], .3), 'y'); });
  await key(page).click();
  await expect(page.locator('#log .y')).toContainText('＿');
  await page.evaluate(() => end('b'));
  await expect(page.locator('#fin h1')).toHaveText('最後那句，誰都沒講');
  await key(page).click();
  await expect(page.locator('#fin h1')).toHaveText('Nobody said the last part');
  await expect(page.locator('#fin p')).toContainText('Two other endings');
  expect(errors).toEqual([]);
});

test('這頁沒有他選過的語言：在這頁換語言，不會洗掉他在別頁的選擇', async ({ page }) => {
  await open(page, '/firework/?lang=en');
  await page.click('#lg button'); await page.click('#lg button:has-text("日本語")');
  await page.goto('/typing/');
  const was = await page.evaluate(() => document.documentElement.lang);
  await key(page).click();
  const now = await page.evaluate(() => document.documentElement.lang);
  expect(now).not.toBe(was);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', now);
  await page.goto('/firework/');
  await expect(page.locator('#m')).toContainText('指で');
});
