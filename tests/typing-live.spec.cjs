// 規格（onholdlab 本人 2026-12-25 17:20）：「對方正在輸入」直接上官網，不另外宣傳，來官網的人看得到、點得進去。
// 入口是聊天列表（本人 12-23 19:38：開頭先看到聊天畫面，點進去才開始）。
// 往下拖不能把 App 的網頁面板拉掉：跟「敲」同一條（tests/ring-touch.spec.cjs，本人 12-25 用 iPad 發現）。
const { test, expect } = require('@playwright/test');
const quiet = page => page.route(/goatcounter|zgo\.at/, r => r.abort());

for (const [lang, name] of [['zh', '對方正在輸入'], ['en', 'Still typing'], ['de', 'Schreibt noch']])
  test(`首頁清單第一件就是它（${lang}），連到聊天列表`, async ({ page }) => {
    await quiet(page); await page.goto('/index.html?lang=' + lang);
    const a = page.locator('#news a[href="https://onholdlab.com/chats/"]');
    await expect(a).toContainText(name);
    await expect(page.locator('#news a').first()).toHaveAttribute('href', 'https://onholdlab.com/chats/');
  });

for (const [device, size] of [['手機', { width: 390, height: 844 }], ['小手機', { width: 360, height: 640 }], ['桌面', { width: 1280, height: 900 }]])
  for (const lang of ['zh', 'en', 'de'])
    test(`首頁那張廣告可以直接去玩，不再寫即將推出，字沒有被切掉：${device}・${lang}`, async ({ page }) => {
      await quiet(page); await page.setViewportSize(size); await page.goto('/index.html?lang=' + lang);
      const ad = page.locator('.ad.chat').first(); await ad.waitFor({ timeout: 30000 });
      const longest = { zh: '我也有東西沒還你', en: 'i have something of yours too', de: 'ich hab auch noch was von dir' }[lang];
      const v = await ad.evaluate(async (e, longest) => {
        await Promise.all(e.getAnimations().map(x => x.finished)); // 等彈出的動畫演完再量大小
        const face = e.querySelector('.face'), c = e.querySelector('.cta');
        e.querySelector('.him').textContent = longest; const full = face.scrollHeight;
        const b = c.getBoundingClientRect(), a = e.getBoundingClientRect(), m = face.querySelector('.me').getBoundingClientRect(), f = face.getBoundingClientRect();
        return { href: c.getAttribute('href'), soon: e.querySelectorAll('.soon').length, tap: Math.min(b.width, b.height), inside: b.bottom <= a.bottom + 1 && b.right <= a.right + 1, cut: m.top < f.top - 1 || full > face.clientHeight + 1 };
      }, longest);
      expect(v).toEqual({ href: 'https://onholdlab.com/chats/', soon: 0, tap: expect.any(Number), inside: true, cut: false });
      expect(v.tap).toBeGreaterThanOrEqual(38);
    });

for (const url of ['/chats/?lang=zh', '/typing/?lang=zh'])
  for (const [device, viewport] of [['iPad 直', { width: 820, height: 1180 }], ['iPad 橫', { width: 1180, height: 820 }], ['手機', { width: 390, height: 844 }]])
    test(`${url}・${device}：停在離頂端 1px，往下拖不會把 App 的網頁面板拉掉`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport, hasTouch: true, isMobile: true, locale: 'zh-TW' }), page = await ctx.newPage();
      await quiet(page); await page.goto(url);
      await page.waitForFunction(() => scrollY === 1);
      const c = await ctx.newCDPSession(page), x = viewport.width / 2, y = viewport.height * .35;
      await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let i = 1; i <= 8; i++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + i * 35 }] });
      await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      expect(await page.evaluate(() => scrollY)).toBe(1);
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForFunction(() => scrollY === 1);
      await ctx.close();
    });
