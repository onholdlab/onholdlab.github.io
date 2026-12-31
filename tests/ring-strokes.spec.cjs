// 規格（2026-12-24，OHL1224-R1）：畫了幾筆就敲幾筆。「敲」這個字就有 14 筆；敲進銀條、分享連結、3D 檔都不能少一筆。
const { test, expect } = require('@playwright/test');
const open = async (page, hash = '') => {
  await page.goto('/ring/?dpr=.4&lang=zh&manual' + hash);
  await page.waitForFunction(() => window.__ring, null, { timeout: 40000 });
  test.skip(!await page.evaluate(() => window.__ring.ok), '這台機器沒有 WebGL2');
};
const draw = async (page, lines) => { for (const [a, b] of lines) { await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move(...b, { steps: 6 }); await page.mouse.up(); } };
const ring = page => page.evaluate(() => { for (let i = 0; i < 900 && __ring.S.mode !== 'ring'; i++) __ring.tick(50, 1, false); });
// 兩排、每排 7 筆，最後一筆在右下角
const FOURTEEN = Array.from({ length: 14 }, (_, i) => { const x = 117 + i % 7 * 26, y = i < 7 ? 340 : 420; return [[x, y], [x, y + 45]]; });
test.use({ viewport: { width: 390, height: 844 } });

test('敲：畫 14 筆，敲痕、分享連結、3D 檔都是 14 筆', async ({ page, browser }) => {
  test.setTimeout(120000);
  await open(page); await draw(page, FOURTEEN);
  await page.locator('#use').click(); await page.evaluate(() => __ring.tick(50, 20));
  expect(await page.evaluate(() => __ring.S.men[0].st.length)).toBe(14);
  await page.evaluate(() => __ring.finish()); await ring(page); await page.evaluate(() => __ring.tick(50, 110, false));
  const sum = await page.evaluate(() => __ring.sum());
  await page.locator('#send').click(); const hash = new URL(page.url()).hash;
  // 每一筆在 STL 的實際頂點上都比兩筆之間的空隙低
  const depth = await page.evaluate(() => {
    const D = new DataView(__ring.solid()), n = D.getUint32(80, true), h = __ring.S.hits[0], z = .2 + .42 * h.w, s = 17 / 2 / (__ring.Ro - .165), R = new Map();
    for (let i = 0; i < n * 3; i++) { const o = 84 + (i / 3 | 0) * 50 + 12 + i % 3 * 12, x = D.getFloat32(o, true), y = D.getFloat32(o + 4, true), k = Math.round((Math.atan2(y, x) / 2 / Math.PI + 1) * 720) % 720 + ',' + Math.round(D.getFloat32(o + 8, true) / s * 127); R.set(k, Math.max(R.get(k) || 0, Math.hypot(x, y))); }
    const at = (u, v) => R.get(((Math.round((u / 5 + .5) * 720) % 720) + 720) % 720 + ',' + Math.round((v + .5) * 127));
    return __ring.S.men[0].st.map(p => { const m = p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]), u = h.u + m[1] * z, v = h.v + m[0] * z, g = 13 / 180 * z; return Math.max(at(u, v - g), at(u, v + g)) - at(u, v); });
  });
  expect(depth.length).toBe(14); for (const d of depth) expect(d).toBeGreaterThan(.1);
  // 另一個乾淨的瀏覽環境
  const other = await browser.newContext({ viewport: { width: 390, height: 844 } }), p2 = await other.newPage();
  await open(p2, hash); await ring(p2);
  expect(await p2.evaluate(() => [__ring.S.men[0].st.length, __ring.sum()])).toEqual([14, sum]);
  await other.close();
});

test('敲：畫到存不下就不再出筆，不會畫了又消失；連結不會比以前的上限長', async ({ page }) => {
  test.setTimeout(120000);
  await open(page);
  const many = Array.from({ length: 70 }, (_, i) => { const x = 100 + i % 10 * 20, y = 300 + (i / 10 | 0) * 28; return [[x, y], [x + 8, y + 16]]; });
  await draw(page, many.slice(0, 63));
  const before = await page.evaluate(() => __ring.sum());
  await draw(page, many.slice(63));
  expect(await page.evaluate(() => __ring.sum())).toBe(before); // 第 64 筆起沒有留下痕跡
  await page.locator('#use').click();
  expect(await page.evaluate(() => __ring.S.men[0].st.length)).toBe(63);
  await page.locator('#redo').evaluate(b => b.click());
  // 30 筆長塗鴉：筆數都在，總點數不超過以前的上限 12 × 62
  await page.evaluate(() => { document.getElementById('again').click(); });
  for (let i = 0; i < 30; i++) { await page.mouse.move(100, 260 + i * 9); await page.mouse.down(); for (let k = 0; k < 4; k++) await page.mouse.move(k % 2 ? 100 : 290, 262 + i * 9 + k, { steps: 30 }); await page.mouse.up(); }
  await page.locator('#use').click();
  const [n, pts, back] = await page.evaluate(() => { const st = __ring.S.men[0].st; return [st.length, st.reduce((a, p) => a + p.length, 0), __ring.dec('#' + __ring.enc()).men[0].st.length]; });
  expect(n).toBe(30); expect(back).toBe(30); expect(pts).toBeLessThanOrEqual(744);
});

test('敲：以前傳出去的連結，打開還是一樣', async ({ page }) => {
  await open(page, '#RDNTLALFLLLQLVLaLgLlLqLvL1L6L_NTL_P_S_V_Z_c_g_j_m_q_t_w_0_HTLjQjVjajfjkjpjhZ-mAs1_nTe'); await ring(page);
  expect(await page.evaluate(() => [__ring.S.men[0].st.length, __ring.S.hits.length, __ring.sum()])).toEqual([3, 2, 520310483]); // 官網 45f7770 量到的值
});
