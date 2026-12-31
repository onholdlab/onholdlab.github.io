// 規格（2026-12-23，使用者看過第一版後定的）：長作品（對方正在輸入）的語言鍵一直在左下角，碰畫面、演到全螢幕的一幕都不會消失，不會一閃一閃；
// 唯一的例外是「算了」那一句他把手機按掉、整個螢幕全黑的一秒。隨時可以換語言，故事停在原地，畫面上的對話一起換。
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

test('對方正在輸入：演到全螢幕的一幕、最好的結局，鍵都還在、按得到', async ({ page }) => {
  await open(page, '/typing/?lang=en');
  const top = () => page.evaluate(() => { const r = document.querySelector('#lg button').getBoundingClientRect(); return [[r.left + 4, r.bottom - 4], [r.right - 4, r.top + 4], [r.left + 22, r.top + 22]].map(([x, y]) => !!document.elementFromPoint(x, y)?.closest('#lg')); });
  for (const m of ['film', 'solo', 'hush', 'slam', 'full']) {
    await page.evaluate(m => { run_++; mood(m); }, m); await page.waitForTimeout(450);
    await expect(page.locator('#lg'), m).toHaveCSS('opacity', '1');
    expect(await top(), m).toEqual([true, true, true]);
  }
  await page.evaluate(() => { mood('film'); end('a'); });
  expect(await top()).toEqual([true, true, true]);
  // 選項亮著的時候，鍵的整個範圍都按得到（除非被長句子的按鈕蓋到）
  await page.evaluate(() => { mood(''); run_++; choose(S.R[0].a, () => 1); });
  expect(await top()).toEqual([true, true, true]);
});

test('對方正在輸入：先換語言再接話，他回的也是新語言', async ({ page }) => {
  test.setTimeout(90000);
  await open(page, '/typing/?lang=en');
  await page.waitForFunction(() => ct_ && document.querySelector('#say.now button'), null, { timeout: 60000 });
  await key(page).click();
  await page.locator('#say button').first().click();
  await expect(page.locator('#log')).toContainText('好遠', { timeout: 15000 });
  await expect(page.locator('#log')).not.toContainText('thats far');
});

test('對方正在輸入：他說出來的那句打到一半換語言，照進度接著打', async ({ page }) => {
  await open(page, '/typing/?lang=en');
  await page.evaluate(() => { run_++; wipe(); phase = 'idle'; send(S.A[1], 1100, () => {}); });
  await page.waitForTimeout(1200);
  await key(page).click();
  const now = await page.evaluate(() => document.querySelector('#log .d b').textContent);
  expect('幾點的車，我去送你'.startsWith(now)).toBe(true); expect(now.length).toBeGreaterThan(1);
  await expect(page.locator('#log .y:not(.d)')).toHaveText('幾點的車，我去送你', { timeout: 10000 });
});

// 60fps 的手機第一格只走 0.017 秒；原本「我不知道怎麼開頭」要 0.02 秒才準備好，第一格就出錯，整頁停住
test('對方正在輸入：60fps 時 22 句都演得完，中途換語言也不會壞', async ({ page }) => {
  test.setTimeout(240000);
  await page.addInitScript(() => {
    const G = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === 'webgl2' && !window.__gl ? null : G.call(this, t, ...a); };
    let now = 1000, q = [], raf = [], id = 1;
    performance.now = () => now;
    window.setTimeout = (f, ms = 0) => { q.push([now + ms, f, id]); return id++; };
    window.clearTimeout = i => { q = q.filter(e => e[2] !== i); };
    window.requestAnimationFrame = f => { raf.push(f); return 1; };
    window.__step = sec => { for (let i = 0; i < Math.round(sec * 60); i++) { now += 1000 / 60; const due = q.filter(e => e[0] <= now); q = q.filter(e => e[0] > now); for (const e of due) e[1](); const r = raf; raf = []; for (const f of r) f(now); } };
  });
  await open(page, '/typing/?lang=zh');
  const bad = await page.evaluate(() => {
    const out = [], n = TOTAL, press = () => document.querySelector('#lg button').click(); __step(5);
    for (let k = 0; k < n; k++) {
      run_++; const d = { s: S.R.flatMap(r => r.d)[k], g: k, b: { g: k }, i: 0 }; dots = [d]; fly = []; phase = 'x'; pull(d);
      __step(1.4); press(); __step(1.3); press(); __step(1.3); press(); __step(14); press();
      if (fly.length || document.querySelector('#log .d,#log .k') || document.body.className) out.push([k, fly.length, document.body.className]);
    }
    return out;
  });
  expect(bad).toEqual([]);
});
