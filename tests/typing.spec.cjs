// 「對方正在輸入」：每一句刪掉的話各有各的出現方式，但演完都要把聊天畫面還原
const { test, expect } = require('@playwright/test');

// 用自己的時鐘一格一格走，不等真實時間
async function open(page, q = '') {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/goatcounter|zgo\.at/, r => r.abort());
  await page.addInitScript(() => {
    let now = 1000, q = [], raf = [], id = 1;
    performance.now = () => now;
    window.setTimeout = (f, ms = 0) => { q.push([now + ms, f, id]); return id++; };
    window.clearTimeout = i => { q = q.filter(e => e[2] !== i); };
    window.requestAnimationFrame = f => { raf.push(f); return 1; };
    window.__step = sec => {
      for (let i = 0; i < Math.round(sec * 30); i++) {
        now += 1000 / 30;
        const due = q.filter(e => e[0] <= now); q = q.filter(e => e[0] > now);
        for (const e of due) e[1]();
        const r = raf; raf = []; for (const f of r) f(now);
      }
    };
  });
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/typing/' + q);
  await page.evaluate(() => { __step(4.5); });
  return errors;
}
const step = (page, s) => page.evaluate(s => { __step(s); }, s);
const drain = page => page.evaluate(() => { for (let i = 0; i < 60 && fly.length; i++) __step(.4); __step(.9); return fly.length; });
const answer = page => page.evaluate(() => { tt = 99; __step(1.6); document.querySelector('#say button').click(); __step(4.6); });
const clean = page => page.evaluate(() => ({
  body: document.body.className.trim(), ui: document.querySelector('#ui').style.transform, sc, left: document.querySelectorAll('#log .d,#log .k,#hop').length,
  mine: [...document.querySelectorAll('#log .m')].filter(q => /\b(go|sq|rd)\b/.test(q.className)).length,
  clock: document.querySelector('#ck').textContent === S.R[round].c, status: !dots.length || document.querySelector('#st').textContent === S.on, // 最後一句演完他就回話了
}));
const OK = { body: '', ui: '', sc: 0, left: 0, mine: 0, clock: true, status: true };

for (const lang of ['zh', 'en'])
  test(`對方正在輸入（${lang}）：22 句各演一次，每一句演完聊天畫面都恢復原狀`, async ({ page }) => {
    test.setTimeout(240000);
    const errors = await open(page, '?lang=' + lang);
    for (let r = 0; r < 4; r++) {
      const n = await page.evaluate(() => dots.length);
      for (let i = 0; i < n; i++) {
        const g = await page.evaluate(() => { tt = -99; const g = dots[0].g; pull(dots[0]); return g; });
        expect(await drain(page)).toBe(0);
        expect(await clean(page), `第 ${g} 句之後`).toEqual(OK);
      }
      if (r < 3) await answer(page);
    }
    expect(await page.evaluate(() => got.length)).toBe(22);
    expect(errors).toEqual([]);
  });

test('對方正在輸入：連著點兩句，前一句提早收尾，也會恢復原狀', async ({ page }) => {
  test.setTimeout(120000);
  const errors = await open(page, '?lang=zh');
  await page.evaluate(() => { tt = -99; pull(dots[0]); __step(1.5); pull(dots[0]); cut(); });
  expect(await drain(page)).toBe(0);
  expect(await clean(page)).toEqual(OK);
  expect(errors).toEqual([]);
});

test('對方正在輸入：想了很久那句，整個聊天畫面縮進他手上的手機，再回來', async ({ page }) => {
  test.setTimeout(120000);
  await open(page, '?lang=zh');
  await answer(page); await answer(page);
  const w = () => page.evaluate(() => document.querySelector('#log').getBoundingClientRect().width / innerWidth);
  expect(await w()).toBeGreaterThan(.95);
  await page.evaluate(() => { tt = -99; pull(dots.find(d => d.g === 8)); __step(2.3); });
  expect(await w()).toBeLessThan(.75);
  await drain(page);
  expect(await w()).toBeGreaterThan(.95);
});

test('對方正在輸入：算了那句，整個畫面全黑，再亮起來那句已經不在', async ({ page }) => {
  test.setTimeout(120000);
  await open(page, '?lang=zh');
  await answer(page); await answer(page);
  await page.evaluate(() => { tt = -99; pull(dots.find(d => d.g === 11)); __step(1.8); });
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#ui')).opacity)).toBe('0');
  await drain(page);
  expect(await page.evaluate(() => [document.body.classList.contains('off'), document.querySelector('#log').textContent.includes('算了')])).toEqual([false, false]);
});

for (const [name, pulls, text] of [['沒看幾句：他沒說', 0, '他沒說，你也沒問'], ['看了一些：他說出來了', 10, '他說出來了'], ['看太多：打不完', 22, '他一句話都打不完']])
  test(`對方正在輸入：結局走得到——${name}`, async ({ page }) => {
    test.setTimeout(240000);
    const errors = await open(page, '?lang=zh');
    let left = pulls;
    for (let r = 0; r < 4; r++) {
      const n = Math.min(left, await page.evaluate(() => dots.length));
      for (let i = 0; i < n; i++) { await page.evaluate(() => { tt = -99; pull(dots[0]); }); await drain(page); left--; }
      await answer(page);
    }
    for (let i = 0; i < 20 && !await page.evaluate(() => document.querySelector('#fin').classList.contains('on')); i++) {
      await step(page, 1.5);
      await page.evaluate(() => { const b = document.querySelector('#say.on button'); if (b && !document.querySelector('#fin').classList.contains('on')) b.click(); });
    }
    await expect(page.locator('#fin h1')).toHaveText(text);
    expect(errors).toEqual([]);
  });
