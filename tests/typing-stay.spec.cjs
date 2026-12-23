// 規格（onholdlab 2026-12-23 09:26）：對話從頭到尾都在畫面上，不會為了演動畫被拿掉；
// 手指往上滑看舊訊息、再滑回最新都不會卡住，他傳新訊息也不會把你拉走；畫面演完會留在原地變暗，不會切回全黑。
const { test, expect } = require('@playwright/test');
const wait = ms => new Promise(r => setTimeout(r, ms));
const open = async (page, q = '?lang=zh') => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/goatcounter|zgo\.at/, r => r.abort());
  await page.goto('/typing/' + q); return errors;
};
// 真的手指：用 Chrome 的觸控事件，讓瀏覽器自己決定要不要捲
const swipe = async (cdp, x, y0, y1, hold = 0) => {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
  for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + (y1 - y0) * i / 12 }] }); await wait(16); }
  if (hold) await wait(hold);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(350);
};

test.describe('手機觸控', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 780 }, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' });
  for (const [name, y] of [['手指放在對話上', 250], ['手指放在下面的畫面上', 520]])
    test(`往上滑看舊訊息再滑回來，不會卡住（${name}）`, async ({ page, context }) => {
      test.setTimeout(120000);
      const errors = await open(page), cdp = await context.newCDPSession(page);
      await page.waitForFunction(() => phase === 'type', null, { timeout: 40000 });
      await page.evaluate(() => { for (let i = 0; i < 30; i++) line('第 ' + i + ' 句', i % 2 ? 'm' : 'y'); });
      const pos = () => page.evaluate(() => { const l = document.querySelector('#log'); return { top: l.scrollTop, left: l.scrollHeight - l.clientHeight - l.scrollTop }; });
      await expect.poll(async () => (await pos()).left, { timeout: 8000 }).toBeLessThan(3);
      const a = await pos(); expect(a.top).toBeGreaterThan(300);
      await swipe(cdp, 195, y - 120, y + 120); await swipe(cdp, 195, y - 120, y + 120);
      const b = await pos(); expect(b.top).toBeLessThan(a.top - 200);
      // 這時候他開始打字、又傳來新的：你看到哪裡就停在哪裡
      await page.evaluate(() => { beginD(); textD('他打到一半'); line('他傳了新的', 'y'); }); await wait(700);
      expect(Math.abs((await pos()).top - b.top)).toBeLessThan(4);
      // 手指還按著的時候他傳來一句，手指底下的東西不能跳走
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y }] });
      for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y: y + i * 8 }] }); await wait(16); }
      await wait(150); const c = await pos(); await page.evaluate(() => line('又一句', 'y')); await wait(400);
      expect(Math.abs((await pos()).top - c.top)).toBeLessThan(6);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(300);
      for (let i = 0; i < 9 && (await pos()).left > 3; i++) await swipe(cdp, 195, y + 140, y - 140);
      await expect.poll(async () => (await pos()).left, { timeout: 4000 }).toBeLessThan(3);
      // 回到最新之後，又會自己跟著走
      await page.evaluate(() => { line('最新的一句', 'y'); line('再一句', 'y'); });
      await expect.poll(async () => (await pos()).left, { timeout: 4000 }).toBeLessThan(3);
      expect(errors).toEqual([]);
    });

  test('往上看的時候有一行字可以點回最新', async ({ page, context }) => {
    test.setTimeout(90000);
    await open(page); const cdp = await context.newCDPSession(page);
    await page.waitForFunction(() => phase === 'type', null, { timeout: 40000 });
    await page.evaluate(() => { for (let i = 0; i < 24; i++) line('第 ' + i + ' 句', 'y'); }); await wait(900);
    await expect(page.locator('#dn')).not.toHaveClass(/on/);
    await swipe(cdp, 195, 200, 480);
    await expect(page.locator('#dn')).toHaveClass(/on/); await expect(page.locator('#dn')).toContainText('回到最新');
    await page.evaluate(() => line('新的', 'y')); await expect(page.locator('#dn')).toContainText('他傳了新的');
    await page.locator('#dn').tap();
    await expect.poll(() => page.evaluate(() => { const l = document.querySelector('#log'); return l.scrollHeight - l.clientHeight - l.scrollTop; }), { timeout: 4000 }).toBeLessThan(3);
    await expect(page.locator('#dn')).not.toHaveClass(/on/);
  });
});

test('22 句從頭演到尾，對話一直都在：每一刻都看得到已經傳出來的訊息', async ({ page }) => {
  test.setTimeout(240000);
  await page.setViewportSize({ width: 390, height: 780 });
  await page.addInitScript(() => {
    let now = 1000, raf = [], q = [], id = 1; performance.now = () => now;
    window.setTimeout = (f, ms = 0) => { q.push([now + ms, f, id]); return id++; }; window.clearTimeout = i => { q = q.filter(e => e[2] !== i); };
    window.requestAnimationFrame = f => { raf.push(f); return 1; };
    window.__step = s => { for (let i = 0; i < Math.round(s * 30); i++) { now += 1000 / 30; const d = q.filter(e => e[0] <= now); q = q.filter(e => e[0] > now); for (const e of d) e[1](); const r = raf; raf = []; for (const f of r) f(now); for (const a of document.getAnimations()) { a.pause(); const e = a.effect.getComputedTiming().endTime, t = (+a.currentTime || 0) + 1000 / 30; if (t >= e) a.finish(); else a.currentTime = t; } } };
  });
  const errors = await open(page); await page.evaluate(() => __step(4.5));
  const bad = [];
  for (let r = 0; r < 4; r++) {
    const n = await page.evaluate(() => dots.length);
    for (let i = 0; i < n; i++) {
      const g = await page.evaluate(() => { tt = -99; const g = dots[0].g; pull(dots[0]); return g; });
      if (g === 11) { await page.evaluate(() => { for (let i = 0; i < 40 && fly.length; i++) __step(.4); __step(.6); }); continue; } // 「算了」：他把手機按掉，畫面黑不到一秒，那就是這一句的意思
      for (let k = 0; k < 60; k++) {
        const s = await page.evaluate(() => { __step(.4); if (!fly.length) return null; const p = [...document.querySelectorAll('#log p:not(.d):not(.k):not(.t)')].filter(q => { const r = q.getBoundingClientRect(); return r.bottom > 60 && r.top < innerHeight - 100 && r.right > 0 && r.left < innerWidth && +getComputedStyle(q).opacity >= .25; }); return p.length; });
        if (s === null) break;
        if (g !== 16 && s < 1) bad.push(`第 ${g} 句 ${(k * .4).toFixed(1)} 秒：${s}`);
      }
      await page.evaluate(() => __step(.8));
    }
    if (r < 3) await page.evaluate(() => { tt = 99; __step(1.6); document.querySelector('#say button').click(); __step(4.6); });
  }
  expect(bad).toEqual([]); expect(errors).toEqual([]);
});
