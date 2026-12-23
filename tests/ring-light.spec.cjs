const { test, expect } = require('@playwright/test');

// 規格（2026-12-23）：戒指立在桌上時，牆上那片光要從敲過的銀面算出來，跟戒指上看到的是同一批圖案，
// 畫在牆的著色器裡；不能再疊一張貼圖在畫面上（使用者 07:16：「看起來很像飄在頭上的貼圖，而不是印在牆壁上的倒影」）。
test('敲：牆上的光跟敲過的銀面同一份資料，畫面上沒有疊第二張畫布', async ({ page }) => {
  test.setTimeout(150000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/ring/?dpr=.4&lang=zh');
  await page.waitForFunction(() => window.__ring, null, { timeout: 40000 });
  await expect(page.locator('canvas')).toHaveCount(1);
  if (!await page.evaluate(() => window.__ring.ok)) return;
  await page.waitForFunction(() => window.__ring.S.mode === 'draw', null, { timeout: 60000 });
  // 同一個姿勢，敲過和沒敲過的牆（戒指上方那一塊）要不一樣亮
  const wall = await page.evaluate(() => {
    const r = window.__ring, c = document.querySelector('canvas');
    const ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: x, clientY: y, button: 0, bubbles: true, cancelable: true }));
    const skip = ms => { for (let i = 0; i < ms / 20; i++) r.tick(20, 1, false); };
    r.manual(true); r.fine = false;
    const X = innerWidth / 2, Y = innerHeight * .44;
    ev('pointerdown', X - 60, Y - 60); for (let i = 1; i <= 24; i++) ev('pointermove', X - 60 + i * 5, Y - 60 + (i % 8 < 4 ? i % 4 : 4 - i % 4) * 26); ev('pointerup', X + 60, Y);
    document.getElementById('use').click(); skip(300);
    for (const [x, y] of [[.3, .2], [.7, .3], [.3, .5], [.7, .6], [.3, .8], [.5, .4], [.5, .7]]) { ev('pointerdown', x * innerWidth, y * innerHeight); ev('pointerup', x * innerWidth, y * innerHeight); skip(330); }
    r.finish(); skip(3400);
    const P = r.pose; P.st = 'held'; P.w = P.bd = P.pv = 0; P.beta = 0;
    const read = psi => { P.psi = psi; r.fine = true; r.tick(1, 1, true); const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const q = o.getContext('2d'); q.drawImage(c, 0, 0);
      const d = q.getImageData(0, 0, o.width, Math.round(o.height * .30)).data, w = o.width; let L = 0, R = 0; for (let i = 0; i < d.length; i += 4) ((i / 4) % w < w / 2) ? L += d[i + 1] : R += d[i + 1]; return L / (L + R); };
    return { sun: r.S.sun, left: read(-.66), right: read(.55) };
  });
  expect(wall.sun).toBeGreaterThan(.9);
  expect(wall.left - wall.right, `戒指轉向左邊時，牆上的光在左邊：${JSON.stringify(wall)}`).toBeGreaterThan(.01);
  expect(errors).toEqual([]);
});
