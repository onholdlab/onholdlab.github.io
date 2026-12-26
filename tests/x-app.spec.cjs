// 規格（使用者 2026-12-26 20:15：「每一個專案，如果傳連結到 X，都要有這樣的保證」）：
// 用 X 的內建瀏覽器打開任何作品，開頭、玩到一半、結束，要按的東西都不會落在 X 面板蓋住的底部 142px，按鈕的字也不會互相疊到。
// 可以捲的頁面，捲到底時最後一個連結也要露得出來。頁面清單自己找（有 x-app 那一段的），新作品不用來這裡登記也會檢查開頭。
const { test, expect } = require('@playwright/test');
const { execSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), COVER = 142;
const works = execSync('git ls-files -co --exclude-standard "*index.html"', { cwd: root, encoding: 'utf8' }).trim().split('\n').filter(f => fs.existsSync(path.join(root, f)) && fs.readFileSync(path.join(root, f), 'utf8').includes('id="x-app"')).map(f => f.replace('/index.html', ''));
const UA = {
  android: 'Mozilla/5.0 (Linux; Android 16; SM-S9280; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/151.0.0.0 Mobile Safari/537.36 TwitterAndroid/12.41.0-prod.01',
  ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22A000 Twitter for iPhone/12.41',
};
const js = f => page => page.evaluate(f);
// 其他時刻：直接跳過去，讓頁面自己畫出那個畫面
const STATES = {
  boba: { 喝完: js(() => { B = []; up_ = []; tea = .01; mode = 'drink'; }) },
  tape: { 斷掉: js(() => { L = 300; buckle(); }) },
  usb: { 插完: js(() => { drag = null; lv = 4; lvT = 0; st = 'idle'; tries = 11; attempt(); }) },
  snooze: { 醒來: js(() => { i = E.length - 1; $('#b').onclick(); }), 起床: page => page.click('#b') },
  receipt: { 對完: js(() => { k = 8; stage = 7; busy = 0; done(); }) },
  rehearse: { 練習: page => page.click('#st') },
  firework: { 畫好: async page => { await page.mouse.move(80, 200); await page.mouse.down(); for (let i = 0; i < 20; i++) await page.mouse.move(80 + i * 9, 200 + Math.sin(i / 3) * 60); await page.mouse.up(); } },
  'wish-lamp': { 選願望: js(() => showChoices()) },
  'midterm-sim': { 考試: async page => { await page.waitForFunction(() => { try { return sel, document.readyState !== 'loading'; } catch { return false; } }); await page.evaluate(() => start()); } },
  'crossroad/survive': { 開始: js(() => document.querySelector('#sStart .btn').click()) },
  ring: { 做成戒指: js(() => { if (!__ring.ok) return; for (let i = 0; i < 7; i++) __ring.hit(-.2 + i * .09, (i % 3 - 1) * .3, .6); __ring.finish(); for (let i = 0; i < 900 && __ring.S.mode !== 'ring'; i++) __ring.tick(50, 1, false); __ring.tick(50, 110, false); }) },
};
const check = async (page, when) => {
  await page.waitForTimeout(1000);
  const bad = await page.evaluate(COVER => {
    const line = innerHeight - COVER, out = [], seen = e => { for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < .05) return false; } return true; };
    const all = [...document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && e.checkVisibility() && seen(e) && getComputedStyle(e).pointerEvents !== 'none'; });
    const name = e => (e.innerText || e.getAttribute('aria-label') || e.id || e.tagName).trim().slice(0, 24);
    for (const e of all) {
      let r = e.getBoundingClientRect(); if (r.bottom <= line + 1 || r.right < 0 || r.left > innerWidth) continue;
      const at = [scrollX, scrollY]; e.scrollIntoView({ block: 'start', behavior: 'instant' }); r = e.getBoundingClientRect(); // 捲得上來就不算被蓋住
      if (Math.min(r.bottom, r.top + 44) > line + 1) out.push(`被蓋住：${name(e)} ${Math.round(r.top)}–${Math.round(r.bottom)}`);
      scrollTo(...at);
    }
    // 按鈕的字疊在一起
    const ink = e => { const t = document.createRange(); t.selectNodeContents(e); return [...t.getClientRects()].filter(r => r.width > 2 && r.height > 2); }, flat = all.filter(e => !e.querySelector('button,a[href]')).map(e => [e, ink(e)]);
    flat.forEach(([a, A], i) => flat.slice(i + 1).forEach(([b, B]) => { if (A.some(p => B.some(q => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 3 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 6))) out.push(`疊到：${name(a)}／${name(b)}`); }));
    return out;
  }, COVER);
  expect(bad, when).toEqual([]);
};
for (const [os, userAgent] of Object.entries(UA)) for (const locale of ['zh-TW', 'en-US']) test.describe(`X ${os} ${locale}`, () => {
  test.use({ userAgent, locale, viewport: { width: 360, height: 632 }, hasTouch: true, isMobile: true });
  for (const w of works) {
    if (os === 'ios' && (locale === 'en-US' || w !== 'snooze')) continue; // 兩種手機只差辨識字串，iPhone 測一頁就好
    test(w, async ({ page }) => {
      test.setTimeout(90000);
      await page.route(/goatcounter|gc\.zgo\.at|supabase|workers\.dev/, r => r.abort());
      if (process.env.THREE_FILE) await page.route(/three\.min\.js/, r => r.fulfill({ path: process.env.THREE_FILE, contentType: 'text/javascript' }));
      await page.goto(`/${w}/` + (w === 'ring' ? '?dpr=0.4&tex=low' : w === 'strike' ? '#hgAPCAgAPCBe' : ''), { waitUntil: 'domcontentloaded' });
      expect(await page.evaluate(() => SAFE_B)).toBe(150);
      await check(page, '開頭');
      if (/crossroad|midterm/.test(w) && !await page.evaluate(() => Boolean(window.THREE && document.createElement('canvas').getContext('webgl')))) return; // 沒有 3D（程式庫載不到，或 GitHub 的機器沒有 WebGL），後面進不去
      if (locale === 'zh-TW') return; // 英文字比較長，其他時刻只測英文
      for (const [k, go] of Object.entries(STATES[w] || {})) { await go(page); await check(page, k); }
    });
  }
});
// 對方正在輸入：回覆的選項和結局。時間用假的快轉，不畫圖
test.describe('X typing', () => {
  test.use({ userAgent: UA.android, viewport: { width: 360, height: 632 }, hasTouch: true, isMobile: true });
  for (const [lang, wide] of [['zh', ''], ['en', ''], ['en', '字比較寬的手機']]) test(`對方正在輸入 ${lang}${wide}：每次出現的回覆選項和結局都不會被蓋住`, async ({ page }) => {
    test.setTimeout(240000); await page.route(/goatcounter|zgo\.at/, r => r.abort());
    await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return k === 'webgl2' ? null : g.call(this, k, ...a); }; });
    await page.addInitScript(() => { let now = 0, q = [], id = 0, tm = []; performance.now = () => now; window.requestAnimationFrame = f => { q.push(f); return ++id; }; window.setTimeout = (f, ms = 0, ...a) => { tm.push({ t: now + ms, f, a, id: ++id }); return id; }; window.clearTimeout = i => { tm = tm.filter(x => x.id !== i); };
      window.__step = (ms, h = 50) => { const e = now + ms; while (now < e) { now += h; tm.sort((a, b) => a.t - b.t); while (tm.length && tm[0].t <= now) { const x = tm.shift(); x.f(...x.a); } const r = q; q = []; r.forEach(f => f(now)); } }; });
    await page.goto('/typing/?lang=' + lang); if (wide) await page.addStyleTag({ content: '#say button{letter-spacing:.09em}' }); let seen = 0;
    for (let i = 0; i < 900; i++) {
      const r = await page.evaluate(() => { __step(500); const s = $('#say'), end = phase === 'end' && $('#fin').classList.contains('on') && s.classList.contains('on'), open = s.classList.contains('on') || s.classList.contains('now');
        const low = open ? [...s.querySelectorAll('button')].map(b => Math.round(b.getBoundingClientRect().bottom)) : [], fin = end ? $('#fin').getBoundingClientRect() : null, top = low.length ? s.getBoundingClientRect().top : 0;
        const b = s.querySelector('button'); if (!end && !me && b && s.classList.contains('on') && (phase === 'said' || wt)) begin(b, b._s, 0, 0); return { end, low, fin: fin && [fin.top, fin.bottom], top, h: innerHeight }; });
      for (const y of r.low) { seen++; expect(y).toBeLessThanOrEqual(r.h - COVER); }
      if (r.end) { await page.waitForTimeout(300); Object.assign(r, await page.evaluate(() => { const f = $('#fin').getBoundingClientRect(); return { fin: [f.top, f.bottom], top: $('#say').getBoundingClientRect().top }; })); // 等瀏覽器排一次版再量
        expect(r.fin[0]).toBeGreaterThan(40); expect(r.fin[1]).toBeLessThanOrEqual(r.top + 1); await page.screenshot({ path: test.info().outputPath('end.png') }); expect(seen).toBeGreaterThan(0); return; }
    }
    throw new Error('沒有走到結局');
  });
});
test('不在 X 裡：底部照舊', async ({ page }) => {
  await page.goto('/snooze/');
  expect(await page.evaluate(() => [SAFE_B, document.documentElement.className.includes('in-x'), document.documentElement.style.getPropertyValue('--safe-b')])).toEqual([0, false, '']);
});
