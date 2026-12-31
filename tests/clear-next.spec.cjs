// 規格（使用者 2026-12-30 看過「套到現在的專案」後同意）：
// 1. 煙火：自己放完，「傳給朋友」排第一，比「再畫一發」大、粗。
// 2. 煙火：收到的人還沒畫過，按鈕寫「畫我的」，不寫「再畫」；自己畫過才是「再畫一發」。
// 3. 敲：「撥它」只是提示，比按鈕淡、離按鈕遠，手指放在上面一樣撥得到戒指。
// 4. 敲：往上推之前，說清楚會彎成戒指。
const { test, expect } = require('@playwright/test');
const draw = async (page, x, y) => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 60, y + 40, { steps: 6 }); await page.mouse.up(); };
const look = (page, id) => page.locator(id).evaluate(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return { l: r.left, r: r.right, t: r.top, b: r.bottom, size: parseFloat(s.fontSize), weight: +s.fontWeight }; });
const block = page => page.route(/goatcounter|gc\.zgo\.at/, r => r.abort());

for (const [lang, more, mine, send] of [['zh', '再畫一發', '畫我的', '傳給朋友'], ['en', 'One more', 'Draw mine', 'Send to a friend']])
  test(`煙火（${lang}）：放完先看到傳給朋友；朋友第一次畫是「${mine}」，畫過才是「${more}」`, async ({ page }) => {
    test.setTimeout(120000); await block(page);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width: 390, height: 844 });
    const main = async () => {
      await expect(page.locator('#u.on #snd')).toBeVisible({ timeout: 30000 });
      await expect(page.locator('#snd')).toHaveText(send); await expect(page.locator('#re')).toHaveText(more);
      const s = await look(page, '#snd'), r = await look(page, '#re');
      expect(s.size).toBeGreaterThan(r.size * 1.3); expect(s.weight).toBeGreaterThan(r.weight);
      expect(s.t < r.t - 20 || s.r <= r.l).toBe(true);
    };
    await page.goto('/firework/?lang=' + lang); await draw(page, 150, 300);
    await page.locator('#go').click(); await main();
    const hash = await page.evaluate(() => location.hash);
    await page.goto('about:blank'); await page.goto(`/firework/?lang=${lang}${hash}`);
    await expect(page.locator('#u.on #re')).toBeVisible({ timeout: 30000 });
    await expect(page.locator('#re')).toHaveText(mine);
    const s = await look(page, '#snd'), r = await look(page, '#re');
    expect(r.size).toBe(s.size); expect(r.r).toBeLessThanOrEqual(s.l);
    await page.locator('#re').click(); await draw(page, 290, 470);
    await expect(page.locator('#re')).toHaveText(lang === 'zh' ? '重畫' : 'Redraw');
    await page.locator('#go').click(); await main();
    expect(await page.evaluate(() => shells.length)).toBe(2);
    expect(errors).toEqual([]);
  });

test('煙火：每種語言、每種寬度，放完的按鈕都在畫面裡，不疊到語言鍵', async ({ page }) => {
  test.setTimeout(120000); await block(page);
  for (const lang of ['zh', 'en', 'ja', 'ko', 'es', 'de', 'fr', 'vi']) for (const [width, height] of [[320, 568], [390, 844], [844, 390], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.goto('about:blank'); await page.goto('/firework/?lang=' + lang);
    for (const got of [0, 1]) {
      const bad = await page.evaluate(got => { seq++; shells = [put([[[30, 0], [30, 61]]], [1700, 1900, 300]), put([[[30, 0], [30, 61]]], [2000, 1900, 300])]; given = got; after();
        const k = document.querySelector('#lg').getBoundingClientRect();
        return [...document.querySelectorAll('#u button:not([hidden])')].filter(b => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || k.width && r.left < k.right && r.bottom > k.top + 1; }).map(b => b.textContent); }, got);
      expect(bad, `${lang} ${width} ${got}`).toEqual([]);
    }
  }
});

test('敲：往上推之前說會變成戒指；「撥它」看得出只是提示', async ({ page }) => {
  test.setTimeout(150000); await block(page);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/ring/?dpr=.4&lang=zh&manual');
  await page.waitForFunction(() => window.__ring, null, { timeout: 40000 });
  test.skip(!await page.evaluate(() => window.__ring.ok), '這台機器沒有 WebGL2');
  await draw(page, 170, 400);
  await page.evaluate(() => { document.getElementById('use').click(); __ring.tick(50, 40); });
  for (let k = 0; k < 40 && !/推/.test(await page.locator('#hint').textContent()); k++) { await page.mouse.click(120 + k * 67 % 170, 200 + k * 131 % 420); await page.evaluate(() => __ring.tick(50, 22, false)); }
  await expect(page.locator('#hint.on')).toHaveText('往上推，彎成戒指');
  await page.evaluate(() => { __ring.finish(); __ring.tick(50, 110, false); });
  await expect(page.locator('#hint.on')).toHaveText('撥它');
  await page.waitForTimeout(700);
  const h = await look(page, '#hint'), b = await look(page, '#send');
  expect(h.size).toBeLessThan(b.size + 1); expect(h.b).toBeLessThan(b.t - 30);
  expect(await page.locator('#hint').evaluate(e => +getComputedStyle(e).opacity)).toBeLessThan(.8);
  expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y).id, [195, (h.t + h.b) / 2])).toBe('c'); // 點到的是戒指那張畫布
  expect(errors).toEqual([]);
});
