// 規格（2026-12-24）：輪一圈看得到七種形式；每一種都看得出點哪裡去玩（或即將推出）；點按鈕是去玩，不會被貓打掉；換語言時廣告跟著換。
const { test, expect } = require('@playwright/test');
const FORMS = ['app', 'video', 'poster', 'pic', 'chat', 'window', 'dialog'];
for (const [name, size] of [['手機', { width: 390, height: 844 }], ['桌面', { width: 1280, height: 900 }]]) {
  test(`首頁廣告：${name}輪一圈，七種形式都出現、都有去處、不出界`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize(size); await page.goto('/index.html?lang=zh');
    const seen = {}, end = Date.now() + 75000;
    while (Object.keys(seen).length < 7 && Date.now() < end) {
      for (const a of await page.evaluate(() => [...document.querySelectorAll('.ad:not(.hit)')].map(e => {
        const b = e.getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(), c = e.querySelector('.cta'), cb = c && c.getBoundingClientRect();
        return { k: e.className.split(' ').find(x => !['ad', 'pop', 'tgt'].includes(x)), w: Math.round(b.width), h: Math.round(b.height), inside: b.left >= s.left - 1 && b.right <= s.right + 1 && b.bottom <= s.bottom + 1,
          go: c ? c.getAttribute('href') : (e.querySelector('.soon') || {}).textContent, tap: cb ? Math.min(cb.width, cb.height) : 44, face: !!e.querySelector('.face').getAttribute('aria-label') };
      }))) seen[a.k] = a;
      await page.waitForTimeout(700);
    }
    expect(Object.keys(seen).sort()).toEqual([...FORMS].sort());
    for (const a of Object.values(seen)) { expect(a.inside, a.k + ' 超出舞台').toBe(true); expect(a.go, a.k).toBeTruthy(); expect(a.tap, a.k + ' 按鈕太小').toBeGreaterThanOrEqual(38); expect(a.face).toBe(true); }
    expect(errors).toEqual([]);
  });
}
test('首頁廣告：點按鈕是去玩，不會叫貓來打；換語言時跟著換', async ({ page }) => {
  await page.goto('/index.html?lang=zh');
  const cta = page.locator('.ad.video .cta').first(); await cta.waitFor();
  await expect(cta).toHaveText('去玩「敲」→');
  await cta.evaluate(e => { e.addEventListener('click', v => v.preventDefault()); e.click(); });
  await expect(page.locator('.ad.video.tgt')).toHaveCount(0);
  await page.evaluate(() => { document.getElementById('language').open = true; document.querySelector('[data-lang="en"]').click(); });
  await expect(page.locator('.ad.video .cta').first()).toHaveText('Play "Make your mark" →');
});
test('首頁廣告：沒人碰的時候，頁面不會自己捲動', async ({ browser, baseURL }) => {
  // 只有手機模式會發生：作品飛到畫面外把頁面撐寬，瀏覽器就重算捲動位置
  test.setTimeout(60000);
  const page = await (await browser.newContext({ baseURL, isMobile: true, viewport: { width: 390, height: 844 } })).newPage();
  await page.goto('/index.html?lang=zh');
  await page.locator('.ad').first().waitFor();
  await page.evaluate(() => { document.querySelector('.stage-info').scrollIntoView(); window.__w = 0; window.__y = [scrollY, scrollY];
    (function k() { __w = Math.max(__w, innerWidth, document.documentElement.scrollWidth); __y = [Math.min(__y[0], scrollY), Math.max(__y[1], scrollY)]; requestAnimationFrame(k); })(); });
  await page.waitForFunction(() => +document.getElementById('artn').textContent >= 4, null, { timeout: 50000 });
  expect(await page.evaluate(() => __w)).toBe(390); // 修之前會到 748～1308
  const y = await page.evaluate(() => __y); expect(y[1] - y[0]).toBeLessThanOrEqual(2);
});
