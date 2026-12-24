// 規格：列表上那個人，進了聊天室還是他（同一張臉、同一個名字）；臉只跟著他真的傳出來的話，還在打、會被刪掉的那句沒有臉。
const { test, expect } = require('@playwright/test');
const open = async (page, q) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/goatcounter|zgo\.at/, r => r.abort());
  await page.addInitScript(() => {
    let now = 1000, raf = [], q = [], id = 1; performance.now = () => now;
    window.setTimeout = (f, ms = 0) => { q.push([now + ms, f, id]); return id++; }; window.clearTimeout = i => { q = q.filter(e => e[2] !== i); };
    window.requestAnimationFrame = f => { raf.push(f); return 1; };
    window.__step = s => { for (let i = 0; i < Math.round(s * 30); i++) { now += 1000 / 30; const d = q.filter(e => e[0] <= now); q = q.filter(e => e[0] > now); for (const e of d) e[1](); const r = raf; raf = []; for (const f of r) f(now); } };
  });
  await page.goto('/typing/' + q); return errors;
};
// 每一則他的話：有沒有臉、字
const his = page => page.evaluate(() => [...document.querySelectorAll('#log .y')].map(p => [getComputedStyle(p, '::before').content !== 'none' && getComputedStyle(p, '::before').backgroundImage.startsWith('url("data:image/png'), p.textContent]));
const until = (page, c) => page.evaluate(c => { const f = new Function('return ' + c); for (let i = 0; i < 400 && !f(); i++) __step(.1); return !!f(); }, c);

for (const [q, name] of [['?lang=zh', '阿哲'], ['?lang=en', 'Sam']])
  test(`聊天室上面是列表上那個人（${name}），臉的資料跟列表一樣`, async ({ page }) => {
    await page.goto('/chats/' + q); const list = await page.evaluate(() => [STORIES[0][LK.lang][0], JSON.stringify(STORIES[0].face)]);
    await open(page, q); await page.evaluate(() => __step(3));
    expect(await page.evaluate(() => [document.querySelector('#who span').textContent, JSON.stringify(ZHE)])).toEqual(list);
    expect(list[0]).toBe(name);
  });
test('他打了又刪的話沒有臉；傳出來的都有，連著傳兩句也一樣', async ({ page }) => {
  const errors = await open(page, '?lang=zh');
  expect(await until(page, 'document.querySelector("#log .d b")&&document.querySelector("#log .d b").textContent==="搬去哪"')).toBe(true);
  expect(await his(page)).toEqual([[false, '搬去哪']]);
  expect(await until(page, 'phase==="said"')).toBe(true);
  expect(await his(page)).toEqual([[true, '喔，這麼突然']]);
  await page.evaluate(() => line('還好你有講', 'y'));
  expect(await his(page)).toEqual([[true, '喔，這麼突然'], [true, '還好你有講']]);
  expect(errors).toEqual([]);
});
test('他最後真的傳出來：同一句從沒有臉變成有臉，字不會跳位置', async ({ page }) => {
  await open(page, '?lang=zh'); await page.evaluate(() => { __step(4); run_++; wipe(); round = 3; phase = 'wait'; send('你怎麼知道', 1100, () => {}); });
  expect(await until(page, 'dE&&dE.querySelector("b").textContent==="你怎麼知道"')).toBe(true);
  const x = () => page.evaluate(() => { const r = document.querySelector('#log .y:last-of-type span').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; });
  const a = await x(); expect((await his(page)).at(-1)[0]).toBe(false);
  expect(await until(page, '!dE')).toBe(true); expect((await his(page)).at(-1)).toEqual([true, '你怎麼知道']); expect(await x()).toEqual(a);
});
for (const w of [320, 390, 1280]) for (const l of ['zh', 'en'])
  test(`${w}px（${l}）：時間、名字、狀態不疊在一起`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 700 }); await open(page, '?lang=' + l); await page.evaluate(() => __step(5));
    const [a, b, c] = await page.evaluate(() => ['#ck', '#who', '#st'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.right]; }));
    expect(b[0]).toBeGreaterThan(a[1] + 6); expect(c[0]).toBeGreaterThan(b[1] + 6);
  });
test('320px：狀態字放大時，名字先讓開，不疊在一起', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await open(page, '?lang=zh'); await page.evaluate(() => { __step(5); document.querySelector('#st').classList.add('big'); });
  await expect(page.locator('#who')).toHaveCSS('opacity', '0');
  await page.evaluate(() => document.querySelector('#st').classList.remove('big')); await expect(page.locator('#who')).toHaveCSS('opacity', '1');
});
test('畫面縮進他手上的手機時，他自己的臉和名字退掉；回來再出現', async ({ page }) => {
  await open(page, '?lang=zh'); await page.evaluate(() => { __step(4); run_++; wipe(); round = 2; phase = 'type'; line('還好', 'y'); const d = { s: S.R[2].d[2], g: 8, b: { g: 8 }, i: 0 }; dots = [d]; tt = -99; pull(d); });
  const wo = () => page.evaluate(() => document.querySelector('#ui').style.getPropertyValue('--wo'));
  expect(await until(page, 'X_.q')).toBe(true); await page.evaluate(() => __step(1)); expect(await wo()).toBe('0');
  await page.evaluate(() => { tt = -99; }); expect(await until(page, '!X_.q&&!fly.length')).toBe(true); await page.evaluate(() => __step(.2)); expect(await wo()).toBe('1');
});
