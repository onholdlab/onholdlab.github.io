// 規格（2026-12-24，OHL1224-R1 F1）：煙火的連結打開後，收件者看到的是寄件者畫的同一朵。
// 1. 方向、筆畫、顏色都一樣，畫面多寬多高都一樣；以前傳出去的連結照樣打得開。
// 2. 同一個分頁換開另一條連結，放的是新的那條。
// 3. 連結尾巴黏到標點、文字、參數，或底線被編碼，畫還是完整的。
// 4. 放到一半手機轉向，圖還是在正中間、不被切掉、比例不變。
// 5. 每一筆畫到哪裡就到哪裡，尾端不被截掉。
const { test, expect } = require('@playwright/test');
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
// 一個 F 加一支往右的箭頭，2026-12-22 的第一版頁面畫出來的連結：左右反、上下反、轉半圈都不會跟自己一樣
const OLD = '2z2v2q2m2i2d2Z2V2Q2M2H2D292420_2050A0E0H0M0R0V0Y0_2P6P9PCPGPJPMPPP_GnJnMnPnSnVnYnbnenhnknnnrnunxn_kdmengphrjtkvmxnvptrrspunvmxky';
async function open(page, path) {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
  await page.goto(path); return errors;
}
// 等到炸開，回傳每個光點要去的位置（換算成螢幕座標）和顏色；外圈的火花壽命短，不算
const burst = page => page.evaluate(() => new Promise((ok, no) => {
  const from = performance.now(); (function look() {
    const p = P.filter(a => a.l >= 2.3);
    if (p.length) return ok({ W, HZ, dots: p.map(a => [a.tx, a.ty, a.c.join()]) });
    if (performance.now() - from > 20000) return no(new Error('沒有炸開'));
    requestAnimationFrame(look);
  })();
}));
const box = d => { const x = d.map(p => p[0]), y = d.map(p => p[1]); return { l: Math.min(...x), r: Math.max(...x), t: Math.min(...y), b: Math.max(...y) }; };
function same({ W, HZ, dots }) {
  const b = box(dots), w = b.r - b.l, h = b.b - b.t;
  expect(b.l).toBeGreaterThan(0); expect(b.r).toBeLessThan(W); expect(b.t).toBeGreaterThan(0); expect(b.b).toBeLessThan(HZ);
  expect(Math.abs((b.l + b.r) / 2 - W / 2)).toBeLessThan(W * .03);
  expect(w / h).toBeGreaterThan(.88); expect(w / h).toBeLessThan(.98);
  const of = c => { const k = box(dots.filter(p => p[2] === c)); return { l: (k.l - b.l) / w, r: (k.r - b.l) / w, t: (k.t - b.t) / h, b: (k.b - b.t) / h }; };
  const pole = of('255,196,92'), top = of('255,84,96'), mid = of('92,190,255'), arrow = of('214,130,255');
  expect(pole.r).toBeLessThan(.06); expect(pole.b - pole.t).toBeGreaterThan(.9);
  expect(top.b).toBeLessThan(.06); expect(top.r).toBeGreaterThan(.5);
  expect(mid.r).toBeLessThan(.5); expect(mid.b).toBeLessThan(.5);
  expect(arrow.l).toBeGreaterThan(.65); expect(arrow.r).toBeGreaterThan(.95); expect(arrow.t).toBeGreaterThan(.55);
}

for (const [width, height] of [[390, 844], [320, 568], [844, 390], [1440, 900]])
  test(`煙火：以前傳出去的連結在 ${width}×${height} 打開，方向、筆畫、顏色都對`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const errors = await open(page, '/firework/#' + OLD);
    await expect(page.locator('#m')).toContainText('1 發');
    same(await burst(page));
    expect(await page.evaluate(() => enc())).toBe(OLD);
    expect(errors).toEqual([]);
  });

test('煙火：同一個分頁換開另一條連結，放的是新的那條', async ({ page }) => {
  await open(page, '/firework/#0z0V_0VUV');
  await burst(page);
  await page.evaluate(h => { location.hash = h; }, OLD);
  await expect.poll(() => page.evaluate(() => enc()).catch(() => ''), { timeout: 8000 }).toBe(OLD);
  await expect(page.locator('#m')).toContainText('1 發');
  same(await burst(page));
});

test('煙火：第一條還沒放完就換連結，不會混進舊的；換回沒有畫的網址就是空白的天空', async ({ page }) => {
  const errors = await open(page, '/firework/#0z0V_0VUV.0z0V');
  await page.waitForFunction(() => R.length === 1);
  await page.evaluate(h => { location.hash = '0z0V'; location.hash = h; }, OLD);
  await page.waitForFunction(() => enc().length > 20);
  expect(await page.evaluate(() => R.length + P.length)).toBe(0);
  same(await burst(page));
  await expect(page.locator('#u.on #snd')).toBeVisible({ timeout: 12000 });
  expect(await page.evaluate(() => R.length)).toBe(0);
  await page.evaluate(() => { location.hash = ''; });
  await expect(page.locator('#m')).toContainText('用手指畫');
  expect(await page.evaluate(() => enc())).toBe('');
  expect(errors).toEqual([]);
});

for (const [name, hash] of [['中文標點', OLD + '，'], ['空格和文字', OLD + '%20hello'], ['?utm 參數', OLD + '?utm_source=x'], ['被編碼的底線', OLD.replace(/_/g, '%5F')]])
  test(`煙火：連結帶著${name}，畫還是完整的`, async ({ page }) => {
    await open(page, '/firework/#' + hash);
    await expect(page.locator('#m')).toContainText('1 發');
    expect(await page.evaluate(() => enc())).toBe(OLD);
  });

test('煙火：還在往上飛的時候手機轉橫，炸開的圖完整、在正中間', async ({ page }) => {
  await open(page, '/firework/#' + OLD);
  await page.waitForFunction(() => R.length === 1);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(() => W === 844);
  same(await burst(page));
});

test('煙火：炸開以後手機才轉橫，圖還是完整、在正中間', async ({ page }) => {
  await open(page, '/firework/#' + OLD);
  await burst(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(() => W === 844);
  same(await burst(page));
});

test('煙火：長筆畫和短筆畫的尾端都留著', async ({ page }) => {
  await open(page, '/firework/');
  const off = await page.evaluate(() => {
    const spiral = Array.from({ length: 400 }, (_, i) => { const a = i / 400 * Math.PI * 10, r = 8 + i * .3; return [195 + r * Math.cos(a), 320 + r * Math.sin(a)]; });
    const flat = Array.from({ length: 30 }, (_, i) => [100 + i * 6.1, 300]);
    return [spiral, flat].map(l => {
      const x = l.map(p => p[0]), y = l.map(p => p[1]), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), s = Math.max(x1 - x0, y1 - y0);
      const e = l.at(-1), out = norm([l])[0], z = out.at(-1);
      return { far: Math.hypot(((e[0] - (x0 + x1) / 2) / s + .5) * 61 - z[0], ((e[1] - (y0 + y1) / 2) / s + .5) * 61 - z[1]), n: out.length };
    });
  });
  for (const o of off) { expect(o.far).toBeLessThan(.75); expect(o.n).toBeLessThanOrEqual(110); }
});

test('煙火：網址 # 後面不是畫，是追蹤參數，就當作沒有收到煙火', async ({ page }) => {
  await page.goto('/firework/?lang=zh#utm_source=threads');
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => shells.length)).toBe(0);
});
