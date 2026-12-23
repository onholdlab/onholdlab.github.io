// 規格（onholdlab 本人 2026-12-24 04:55）：印出來的樣子要像真的材質，有光照、有材質的聲音，並說明用什麼方法印得好。
// 還沒跟文章一起發之前，只有網址加 ?new 才看得到；平常打開不能出現。
const { test, expect } = require('@playwright/test');
const ready = async (page, q) => {
  await page.goto('/ring/?dpr=.4&lang=zh&manual' + q);
  await page.waitForFunction(() => window.__ring, null, { timeout: 40000 });
  test.skip(!await page.evaluate(() => window.__ring.ok), '這台機器沒有 WebGL2');
  const v = page.viewportSize();
  await page.mouse.move(v.width / 2, v.height / 2); await page.mouse.down();
  await page.mouse.move(v.width / 2 + 70, v.height / 2 - 50, { steps: 6 }); await page.mouse.up();
  await page.evaluate(() => { document.getElementById('use').click(); __ring.tick(50, 20); __ring.finish(); __ring.tick(50, 110, false); });
};
test('敲：五種做法各有自己的樣子、說明和聲音', async ({ page }) => {
  test.setTimeout(120000);
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/WebGL|shader|GLSL/i.test(m.text()) && m.type() === 'error') errors.push(m.text()); });
  await ready(page, '&new');
  await page.locator('#see').click();
  await expect(page.locator('#way button')).toHaveText(['一般列印', '絲光線材', '打磨上漆', '樹脂機', '送去鑄銀']);
  const looks = [], how = [], rings = [];
  for (let k = 0; k < 5; k++) {
    await page.locator('#way button').nth(k).click();
    await expect(page.locator('#way button').nth(k)).toHaveAttribute('aria-pressed', 'true');
    how.push(await page.locator('#how').textContent());
    looks.push(await page.evaluate(() => { __ring.render(); const c = document.getElementById('c'), x = document.createElement('canvas'); x.width = x.height = 24; const g = x.getContext('2d'); g.drawImage(c, c.width * .2, c.height * .3, c.width * .6, c.height * .4, 0, 0, 24, 24); return [...g.getImageData(0, 0, 24, 24).data]; }));
    rings.push(await page.evaluate(async () => { const [x] = await __ring.wav([[100, 'clink', 3.4]], 0, 1); let a = 0; for (let i = 13230; i < 22050; i++) a = Math.max(a, Math.abs(x[i])); return a; })); // 敲完 0.2 秒後還剩多大聲
  }
  expect(new Set(how).size).toBe(5);
  for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) expect(looks[a].reduce((s, v, i) => s + Math.abs(v - looks[b][i]), 0) / looks[a].length, `第 ${a + 1} 和第 ${b + 1} 種看起來一樣`).toBeGreaterThan(1.2);
  for (const k of [0, 1, 2, 3]) expect(rings[k] * 4, '塑膠不能像銀一樣一直響').toBeLessThan(rings[4]);
  // 字不能疊在一起，也不能出界
  for (const [width, height] of [[320, 568], [390, 844], [844, 390], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => { const B = ['#see', '#mm', '#stl', '#how', ...[1, 2, 3, 4, 5].map(i => `#way button:nth-child(${i})`), '#send', '#again', '#lg', '#more'].map(q => [q, document.querySelector(q)]).filter(x => x[1] && x[1].checkVisibility({ opacityProperty: true, visibilityProperty: true })).map(([q, e]) => [q, e.getBoundingClientRect()]); const bad = [];
      B.forEach(([q, r], i) => { if (r.left < 0 || r.right > innerWidth + .5 || r.top < 0 || r.bottom > innerHeight + .5) bad.push(q + ' 出界'); B.slice(i + 1).forEach(([p, s]) => { if (/way|how/.test(q + p) && r.left < s.right - 1 && r.right > s.left + 1 && r.top < s.bottom - 1 && r.bottom > s.top + 1) bad.push(q + ' 疊到 ' + p); }); }); return bad; }), `${width}×${height}`).toEqual([]);
  }
  await page.evaluate(() => document.getElementById('again').click());
  await expect(page.locator('#way')).toBeHidden();
  expect(errors).toEqual([]);
});
test('敲：新版還沒公開，平常打開看不到', async ({ page }) => {
  await ready(page, '');
  await page.locator('#see').click();
  await expect(page.locator('#way')).toBeHidden();
  await expect(page.locator('#how')).toBeHidden();
});
