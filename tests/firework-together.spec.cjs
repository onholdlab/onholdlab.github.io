// 規格（2026-12-26，使用者 17:44「我们是怎么达到传给别人，然后别人接着做的」；18:55 同意上官網）：
// 煙火記得自己畫在天上的哪裡。收到的人看得到前面的人在哪，把自己的畫在旁邊，最後大家一起亮在各自的位子上。
// 1. 後面的人畫在右邊，放出來就在右邊；不管螢幕多寬，兩個人的左右、大小都一樣。
// 2. 傳出去的連結，下一個人打開是同一張天空。
// 3. 十個人站成一排，每個人都在畫面裡。
const { test, expect } = require('@playwright/test');
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
async function open(page, path) {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
  await page.goto(path); return errors;
}
const stroke = async (page, a) => { await page.mouse.move(...a[0]); await page.mouse.down(); for (const p of a.slice(1)) await page.mouse.move(...p, { steps: 6 }); await page.mouse.up(); };
const done = page => expect(page.locator('#u.on #snd')).toBeVisible({ timeout: 30000 });
// 每一發現在在畫面上的左右上下
const where = page => page.evaluate(() => shells.map(s => { const [x, y, z] = at(s), p = s.flat(); const X = p.map(q => x + (q[0] - 30.5) * z), Y = p.map(q => y + (q[1] - 30.5) * z); return { l: Math.min(...X), r: Math.max(...X), t: Math.min(...Y), b: Math.max(...Y), W, HZ }; }));

test('煙火：第二個人畫在第一個人右邊，第三個人打開看到兩個人並排，大小螢幕都一樣', async ({ page }) => {
  test.setTimeout(120000);
  const errors = await open(page, '/firework/?lang=zh');
  await stroke(page, [[150, 250], [150, 420], [230, 420]]);
  await page.locator('#go').click(); await done(page);
  const one = await page.evaluate(() => enc());
  await page.goto('about:blank'); await open(page, '/firework/?lang=zh#' + one);
  await done(page); await expect(page.locator('#m')).toContainText('旁邊');
  await page.locator('#re').click();
  const a = (await where(page))[0];
  expect(a.r).toBeLessThan(a.W * .72);
  await stroke(page, [[a.r + 25, a.t], [a.r + 25, a.b], [a.r + 70, a.b]]);
  await page.locator('#go').click(); await done(page);
  const two = await page.evaluate(() => enc());
  const ratio = [];
  for (const [width, height] of [[320, 568], [844, 390], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.goto('about:blank'); await open(page, '/firework/?lang=zh#' + two);
    await expect(page.locator('#m')).toContainText('2 發');
    await page.waitForFunction(() => P.length > 200);
    const [p, q] = await where(page);
    expect(q.l).toBeGreaterThan(p.r);
    for (const k of [p, q]) { expect(k.l).toBeGreaterThan(0); expect(k.r).toBeLessThan(k.W); expect(k.t).toBeGreaterThan(0); expect(k.b).toBeLessThan(k.HZ); }
    expect(await page.evaluate(() => enc())).toBe(two);
    ratio.push((q.l - p.r) / (p.b - p.t));
  }
  expect(Math.max(...ratio) - Math.min(...ratio)).toBeLessThan(.01);
  expect(errors).toEqual([]);
});

test('煙火：十個人站一排，每個人都在畫面裡，最後一起亮', async ({ page }) => {
  test.setTimeout(60000);
  await open(page, '/firework/?lang=zh');
  const link = await page.evaluate(() => { shells = Array.from({ length: 10 }, (_, i) => put([[[30, 0], [30, 61]]], [600 + i * 260, 1900, 300])); return enc(); });
  await page.goto('about:blank'); await open(page, '/firework/?lang=zh#' + link);
  await expect(page.locator('#m')).toContainText('10 發');
  await page.waitForFunction(() => new Set(P.filter(p => p.l >= 2.2).map(p => Math.round(p.cx))).size === 10, null, { timeout: 25000 });
  for (const k of await where(page)) { expect(k.l).toBeGreaterThan(0); expect(k.r).toBeLessThan(k.W); }
});

test('煙火：畫到一半手機轉向，自己的畫還是在前一個人旁邊；放到一半轉向，每個人都還在畫面裡', async ({ page }) => {
  test.setTimeout(90000);
  const errors = await open(page, '/firework/?lang=zh');
  const link = await page.evaluate(() => { shells = [put([[[30, 0], [30, 61]]], [1900, 1900, 300])]; return enc(); });
  await page.goto('about:blank'); await open(page, '/firework/?lang=zh#' + link);
  await done(page); await page.locator('#re').click();
  const a = (await where(page))[0];
  await stroke(page, [[a.r + 30, a.t], [a.r + 30, a.b]]);
  const gap = () => page.evaluate(() => { const [x, , z] = at(shells[0]); return (cur[0][0][0] - x) / z; });
  const before = await gap();
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForFunction(() => W === 844);
  expect(Math.abs(await gap() - before)).toBeLessThan(1);
  await page.locator('#go').click(); await page.waitForTimeout(600);
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForFunction(() => W === 390 && P.filter(p => p.l > 2.1).length > 200);
  await page.waitForTimeout(400);
  const d = await page.evaluate(() => P.filter(p => p.l > 2.1).map(p => p.tx)); expect(Math.min(...d)).toBeGreaterThan(0); expect(Math.max(...d)).toBeLessThan(390);
  expect(errors).toEqual([]);
});
