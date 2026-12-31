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

  test('手指從他正在打的那句開始滑，滑到一半那句被刪掉：放手後照樣能回最新，之後也會自己跟著走', async ({ page, context }) => {
    test.setTimeout(90000);
    await open(page); const cdp = await context.newCDPSession(page);
    await page.waitForFunction(() => phase === 'type', null, { timeout: 40000 });
    await page.evaluate(() => { run_++; phase = 'x'; for (let i = 0; i < 24; i++) line('第 ' + i + ' 句', 'y'); beginD(); textD('他正在打的這一句'); });
    const left = () => page.evaluate(() => { const l = document.querySelector('#log'); return l.scrollHeight - l.clientHeight - l.scrollTop; });
    await expect.poll(left, { timeout: 5000 }).toBeLessThan(3);
    const y = await page.evaluate(() => { const r = document.querySelector('#log .d b').getBoundingClientRect(); return (r.top + r.bottom) / 2; });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 60, y }] });
    for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 60, y: y + i * 16 }] }); await wait(16); }
    await page.evaluate(() => endD());
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(300);
    await expect(page.locator('#dn')).toHaveClass(/on/);
    await page.locator('#dn').tap(); await expect.poll(left, { timeout: 4000 }).toBeLessThan(3);
    await page.evaluate(() => { for (let i = 0; i < 4; i++) line('新的 ' + i, 'y'); }); await expect.poll(left, { timeout: 4000 }).toBeLessThan(3);
    // 沒有滑，只是按著，手指底下那句被刪掉：放手後還是跟著走
    await page.evaluate(() => { beginD(); textD('又在打'); }); await expect.poll(left, { timeout: 4000 }).toBeLessThan(3);
    const y2 = await page.evaluate(() => { const r = document.querySelector('#log .d b').getBoundingClientRect(); return (r.top + r.bottom) / 2; });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 40, y: y2 }] }); await wait(80);
    await page.evaluate(() => endD()); await wait(80);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.evaluate(() => { for (let i = 0; i < 4; i++) line('再來 ' + i, 'y'); }); await expect.poll(left, { timeout: 4000 }).toBeLessThan(3);
  });

  test('從回覆的字上面往上滑是在捲對話，不會替你送出去；點一下照樣會送', async ({ page, context }) => {
    test.setTimeout(90000);
    await open(page); const cdp = await context.newCDPSession(page);
    await page.waitForFunction(() => phase === 'type', null, { timeout: 40000 });
    await page.evaluate(() => { run_++; phase = 'said'; for (let i = 0; i < 24; i++) line('第 ' + i + ' 句', 'y'); window.__sent = 0; choose(['這句不能自己送出去'], () => { window.__sent++; }); });
    await wait(700);
    const at = () => page.evaluate(() => { const r = document.querySelector('#say button').getBoundingClientRect(), l = document.querySelector('#log'); return [r.left + r.width / 2, r.top + r.height / 2, l.scrollTop, document.querySelectorAll('#log p').length, document.querySelector('#say button').textContent]; });
    const [x, y, top, n, s] = await at();
    for (const step of [10, 28]) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y - 6 }] });
      for (let i = 1; i <= 9; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 6 - 8 * i }] }); await wait(step); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(900);
    }
    await swipe(cdp, x, y - 4, y + 34); await wait(900);
    const b = await at();
    expect([await page.evaluate(() => window.__sent), b[3], b[4]]).toEqual([0, n, s]); expect(b[2]).toBeLessThan(top + 1);
    // 舊訊息在上面：手指往下拉才看得到，從回覆的字往下拉也要捲得動
    expect(b[2]).toBeLessThan(top - 15);
    await page.locator('#say button').tap(); await expect.poll(() => page.evaluate(() => window.__sent), { timeout: 5000 }).toBe(1);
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

test('每一句都搶先回一次：畫面提早收，字和聊天畫面都恢復原狀，不會一直歪著', async ({ page }) => {
  test.setTimeout(300000);
  await page.setViewportSize({ width: 390, height: 780 });
  await page.addInitScript(() => {
    let now = 1000, raf = [], q = [], id = 1; performance.now = () => now;
    window.setTimeout = (f, ms = 0) => { q.push([now + ms, f, id]); return id++; }; window.clearTimeout = i => { q = q.filter(e => e[2] !== i); };
    window.requestAnimationFrame = f => { raf.push(f); return 1; };
    window.__step = s => { for (let i = 0; i < Math.round(s * 30); i++) { now += 1000 / 30; const d = q.filter(e => e[0] <= now); q = q.filter(e => e[0] > now); for (const e of d) e[1](); const r = raf; raf = []; for (const f of r) f(now); } };
  });
  const errors = await open(page); await page.evaluate(() => __step(4.5));
  const bad = await page.evaluate(() => {
    const out = [], say = () => ct_ && document.querySelector('#say.now button');
    for (const g of Object.keys(S.x).map(Number).filter(g => S.x[g])) {
      run_++; wipe(); phase = 'type'; round = 1; const d = { s: S.R.flatMap(r => r.d)[g], g, b: { g }, i: 0 }; dots = [d]; tt = -99; pull(d);
      let i = 0; for (; i < 60 && !say(); i++) __step(.2);
      if (!say()) { out.push([g, '沒有可以回的話']); continue; }
      say().click(); for (i = 0; i < 80 && fly.length; i++) { __step(.2); tt = -99; } __step(1);
      const r = [document.body.className.trim(), document.querySelector('#ui').style.transform, parseFloat(LG.style.getPropertyValue('--lean')) || 0, document.querySelectorAll('#log .d,#log .k,#hop,#log .go,#log .sq').length, sc];
      if (JSON.stringify(r) !== '["","",0,0,0]') out.push([g, ...r]);
    }
    return out;
  });
  expect(bad).toEqual([]); expect(errors).toEqual([]);
});

test('剛開頁面很卡（一秒四格）：開頭自己打的兩句都要傳出去，他才開始打字', async ({ page }) => {
  await page.addInitScript(() => {
    let now = 1000, raf = [], q = [], id = 1; performance.now = () => now;
    window.setTimeout = (f, ms = 0) => { q.push([now + ms, f, id]); return id++; }; window.clearTimeout = i => { q = q.filter(e => e[2] !== i); };
    window.requestAnimationFrame = f => { raf.push(f); return 1; };
    window.__slow = n => { for (let i = 0; i < n; i++) { now += 250; const d = q.filter(e => e[0] <= now); q = q.filter(e => e[0] > now); for (const e of d) e[1](); const r = raf; raf = []; for (const f of r) f(now); } };
  });
  const errors = await open(page);
  expect(await page.evaluate(() => { for (let i = 0; i < 200 && phase !== 'type'; i++) __slow(1); return [phase, document.querySelector('#log').innerText.trim().split(/\s+/)]; })).toEqual(['type', ['在嗎', '我明天要搬走了']]);
  expect(errors).toEqual([]);
});
