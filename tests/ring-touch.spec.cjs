// 規格（onholdlab 本人 2026-12-25，iPad 從 Threads 打開）：
// 1.「敲」和煙火全螢幕用手指拖，往下拖不能把 App 的網頁面板拉掉：頁面停在離頂端 1px、觸控由頁面接手（跟十字路口、閃身犬同一招）。
// 2.「敲」的推近開場只在打開時出現一次；按「重畫」「重來」直接就能畫，不用再等一次。
const { test, expect } = require('@playwright/test');
const ready = async page => {
  await page.waitForFunction(() => window.__ring, null, { timeout: 40000 });
  test.skip(!await page.evaluate(() => window.__ring.ok), '這台機器沒有 WebGL2');
};
const drag = async (page, from, to) => { // 真的觸控，不是滑鼠
  const c = await page.context().newCDPSession(page), p = (x, y) => [{ x, y }];
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: p(...from) });
  for (let i = 1; i <= 8; i++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: p(from[0] + (to[0] - from[0]) * i / 8, from[1] + (to[1] - from[1]) * i / 8) });
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};

for (const [name, url] of [['敲', '/ring/?dpr=.4&lang=zh'], ['敲（舊網址）', '/strike/?dpr=.4&lang=zh'], ['煙火', '/firework/?lang=zh']])
  for (const [device, viewport] of [['iPad 直', { width: 820, height: 1180 }], ['iPad 橫', { width: 1180, height: 820 }], ['手機', { width: 390, height: 844 }]])
    test(`${name}・${device}：往下拖不會把 App 的網頁面板拉掉`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport, hasTouch: true, isMobile: true, locale: 'zh-TW' }), page = await ctx.newPage();
      await page.goto(url); await page.waitForTimeout(500);
      expect(await page.evaluate(() => scrollY)).toBe(1);
      await page.evaluate(() => { window.seen = []; for (const n of ['touchstart', 'touchmove']) addEventListener(n, e => seen.push([n, e.defaultPrevented]), { passive: true }); });
      const x = viewport.width / 2, y = viewport.height * .35;
      await drag(page, [x, y], [x, y + 300]);
      const seen = await page.evaluate(() => window.seen);
      expect(seen.some(s => s[0] === 'touchmove')).toBe(true);
      expect(seen.every(s => s[1])).toBe(true);
      expect(await page.evaluate(() => scrollY)).toBe(1);
      await page.evaluate(() => scrollTo(0, 0)); // App 或轉向把它捲回頂端，會自己回來
      await page.waitForFunction(() => scrollY === 1);
      await ctx.close();
    });

test('敲：手指畫、按鈕點得到；「重畫」「重來」直接到位，不再推近一次', async ({ browser }) => {
  test.setTimeout(120000);
  const ctx = await browser.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, locale: 'zh-TW' }), page = await ctx.newPage();
  await page.goto('/ring/?dpr=.4&lang=zh&manual'); await ready(page);
  expect(await page.evaluate(() => __ring.cam.z)).toBeGreaterThan(1.5); // 第一次打開還是先看到整條
  await drag(page, [380, 560], [460, 640]);
  await expect(page.locator('#redo')).toHaveClass(/on/);
  await page.locator('#redo').tap();
  expect(await page.evaluate(() => [__ring.S.mode, __ring.cam.z])).toEqual(['draw', 1]);
  await page.evaluate(() => __ring.tick(100, 3));
  expect(await page.evaluate(() => __ring.cam.z)).toBe(1);
  await drag(page, [380, 560], [460, 640]);
  await page.locator('#use').tap();
  await page.evaluate(() => { __ring.tick(50, 20); __ring.finish(); for (let i = 0; i < 900 && __ring.S.mode !== 'ring'; i++) __ring.tick(50, 1, false); __ring.tick(50, 110, false); });
  await page.locator('#again').tap();
  expect(await page.evaluate(() => [__ring.S.mode, __ring.cam.z])).toEqual(['draw', 1]);
  await ctx.close();
});

test('敲：打開朋友傳來的戒指再按「重來」，也直接就能畫', async ({ page }) => {
  await page.goto('/ring/?dpr=.4&lang=zh&manual#RDNTLALFLLLQLVLaLgLlLqLvL1L6L_NTL_P_S_V_Z_c_g_j_m_q_t_w_0_HTLjQjVjajfjkjpjhZ-mAs1_nTe'); await ready(page);
  await page.evaluate(() => { for (let i = 0; i < 900 && __ring.S.mode !== 'ring'; i++) __ring.tick(50, 1, false); document.getElementById('again').click(); });
  expect(await page.evaluate(() => [__ring.S.mode, __ring.cam.z])).toEqual(['draw', 1]);
});
