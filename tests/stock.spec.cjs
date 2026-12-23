// 規格（2026-12-22）：十個存貨作品在手機與桌面寬度都能開、沒有 JS 錯誤，而且第一個操作有反應。
const { test, expect } = require('@playwright/test');
const open = async (page, path, size) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
  if (size) await page.setViewportSize(size);
  await page.goto(path);
  await page.waitForTimeout(700);
  return errors;
};
const phone = { width: 390, height: 844 };
test.use({ locale: 'zh-TW' });

for (const p of ['ring', 'rehearse', 'typing', 'greenman', 'snooze', 'boba', 'firework', 'tape', 'usb', 'receipt'])
  for (const size of [phone, { width: 1280, height: 800 }])
    test(`${p} @${size.width}px：能開、沒有 JS 錯誤、不會左右捲`, async ({ page }) => {
      const errors = await open(page, `/${p}/`, size);
      expect(errors).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });

test('再五分鐘：按一下就多睡，一直按到底會回到 6:59', async ({ page }) => {
  await open(page, '/snooze/', phone);
  await page.click('#b');
  await expect(page.locator('#day')).toHaveText('多睡了 5 分鐘', { timeout: 5000 });
  for (let i = 0; i < 30 && await page.locator('#b').textContent() === '再五分鐘'; i++) await page.click('#b');
  await expect(page.locator('#clk')).toHaveText('6:59');
  await expect(page.locator('#b')).toHaveText('起床');
});

test('差一碼：對到第七碼都中，第八碼差一', async ({ page }) => {
  await open(page, '/receipt/', phone);
  for (let i = 0; i < 8; i++) { await page.mouse.click(195, 400); await page.waitForTimeout(120); }
  await expect(page.locator('#say')).toContainText('差一碼');
  const a = await page.locator('#a').innerText(), b = await page.locator('#b').innerText();
  const n = s => s.replace(/\D/g, '');
  expect(n(b).slice(0, 7)).toBe(n(a).slice(0, 7));
  expect(+n(a)[7] - +n(b)[7]).toBe(1);
});

test('再翻一次：第一次一定插不進去', async ({ page }) => {
  await open(page, '/usb/', phone);
  await page.mouse.move(195, 540); await page.mouse.down(); await page.mouse.move(195, 100, { steps: 12 }); await page.mouse.up();
  await expect(page.locator('#say')).toContainText('插反了');
  await expect(page.locator('#k')).toContainText('1');
});

test('講到哪，指到哪：練完會列出時間，稿子可以換', async ({ page }) => {
  await open(page, '/rehearse/', phone);
  await page.click('#st');
  await expect(page.locator('#now')).toContainText('今天要講');
  for (let i = 0; i < 40 && await page.locator('#pr.on').count(); i++) { await page.mouse.click(300, 700); await page.waitForTimeout(30); }
  await expect(page.locator('#re')).toContainText('練完了');
});

test('畫什麼，炸什麼：發射後網址帶著畫，朋友打開看得到幾發', async ({ page }) => {
  await open(page, '/firework/', phone);
  await page.mouse.move(120, 200); await page.mouse.down(); await page.mouse.move(260, 220, { steps: 8 }); await page.mouse.move(180, 330, { steps: 8 }); await page.mouse.up();
  await page.click('#go');
  await expect.poll(() => page.evaluate(() => location.hash.length)).toBeGreaterThan(10);
  const hash = await page.evaluate(() => location.hash);
  await page.goto('about:blank'); await page.goto('/firework/' + hash);
  await expect(page.locator('#m')).toContainText('1 發');
});

test('畫什麼，炸什麼：壞掉的網址當作沒有，照樣可以畫', async ({ page }) => {
  const errors = await open(page, '/firework/#%E0%A4%A..__!!', phone);
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
  await expect(page.locator('#m')).toContainText('用手指畫');
});

// 規格（2026-12-23）：網址 ?lang= 直接決定語言；左下角可以換語言，手碰到畫面就淡掉，不多一個步驟。
for (const [lang, text] of [['ja', '指で'], ['ko', '손가락'], ['es', 'Dibuja'], ['de', 'Finger'], ['fr', 'Dessine'], ['en', 'Draw'], ['zh', '手指']])
  test(`畫什麼，炸什麼：?lang=${lang} 直接是那個語言`, async ({ page }) => {
    await open(page, `/firework/?lang=${lang}`, phone);
    await expect(page.locator('#m')).toContainText(text);
  });

test('換語言：點了會換、會記住，碰到畫面就淡掉', async ({ page }) => {
  await open(page, '/firework/?lang=en', phone);
  await page.click('#lg button'); await page.click('#lg button:has-text("日本語")');
  await expect(page.locator('#m')).toContainText('指で');
  await page.goto('/firework/');
  await expect(page.locator('#m')).toContainText('指で');
  await page.mouse.click(200, 300);
  await expect(page.locator('#lg')).toHaveClass('off');
});

test('對方正在輸入：把點丟出去，看得到他刪掉的話；沒有 3D 也能玩', async ({ page }) => {
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === 'webgl2' ? null : g.call(this, t, ...a); }; });
  const errors = await open(page, '/typing/', phone);
  await expect(page.locator('#st')).toHaveText('他正在輸入', { timeout: 15000 });
  await page.waitForTimeout(900);
  const [x, y] = await page.evaluate(() => [dots[0].x, dots[0].y]);
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 60, y - 200, { steps: 5 }); await page.mouse.up();
  expect(await page.evaluate(() => [got.length, dots.length])).toEqual([1, 2]);
  await expect(page.locator('#say.on')).toBeVisible({ timeout: 20000 });
  expect(errors).toEqual([]);
});

test('捲尺不要倒：按住就會長，放開不會再長', async ({ page }) => {
  await open(page, '/tape/', phone);
  await page.mouse.move(195, 600); await page.mouse.down(); await page.waitForTimeout(1200);
  const a = await page.evaluate(() => L); expect(a).toBeGreaterThan(12);
  await page.mouse.up(); await page.waitForTimeout(400);
  expect(await page.evaluate(() => L)).toBeLessThanOrEqual(a + 1);
});

test('畫一個印：可以調粗細，粗細會寫進網址，朋友打開一樣粗', async ({ page }) => {
  test.setTimeout(120000);
  const errors = await open(page, '/ring/?dpr=.5&lang=zh', phone);
  // 測試機可能沒有 WebGL2：那就只確認有請人換瀏覽器的說明
  await page.waitForFunction(() => window.__ring, null, { timeout: 40000 });
  if (!await page.evaluate(() => window.__ring.ok)) { await expect(page.locator('#why')).toBeVisible(); expect(errors).toEqual([]); return; }
  await page.waitForFunction(() => window.__ring.S.mode === 'draw', null, { timeout: 60000 });
  const b = await page.locator('#wd').boundingBox();
  await page.mouse.click(b.x + 14 + 208, b.y + 26);
  await page.mouse.move(195, 300); await page.mouse.down(); await page.mouse.move(200, 330, { steps: 4 }); await page.mouse.up();
  await page.click('#use');
  await expect.poll(() => page.evaluate(() => location.hash), { timeout: 20000 }).toMatch(/^#H/);
  const read = () => page.evaluate(() => window.__ring.S.men[0].st[0].r);
  const r = await read(); expect(r).toBeGreaterThan(.2);
  const hash = await page.evaluate(() => location.hash);
  await page.goto('about:blank'); await page.goto('/ring/?dpr=.5' + hash);
  await page.waitForFunction(() => window.__ring?.S?.men?.length, null, { timeout: 60000 });
  expect(Math.abs(await read() - r)).toBeLessThan(.03);
  expect(errors).toEqual([]);
});

test('對方正在輸入：每一句刪掉的話都是一棟樓，拆掉就倒，他傳出來的字也跟著缺', async ({ page }) => {
  test.setTimeout(90000);
  const errors = await open(page, '/typing/', phone);
  await page.waitForFunction(() => phase === 'type', null, { timeout: 40000 });
  const before = await page.evaluate(() => dots.map(d => [d.g, BL.includes(d.b)]));
  expect(before).toEqual([[0, true], [1, true], [2, true]]);
  await page.evaluate(() => { document.activeElement?.blur?.(); });
  await page.keyboard.press(' '); await page.keyboard.press(' ');
  await page.waitForFunction(() => !BL.some(q => q.g === 0 || q.g === 1), null, { timeout: 40000 });
  await expect(page.locator('#say.on')).toBeVisible({ timeout: 40000 });
  await expect(page.locator('#log')).toContainText('＿');
  expect(errors).toEqual([]);
});

test('對方正在輸入：中間平常是空的，拔到有畫面的那句才出現，演完會跟著話一起刪掉', async ({ page }) => {
  test.setTimeout(90000);
  const errors = await open(page, '/typing/', phone);
  await page.waitForFunction(() => phase === 'type', null, { timeout: 40000 });
  await page.waitForFunction(() => sc === 0, null, { timeout: 20000 });
  await page.keyboard.press(' ');
  await page.waitForFunction(() => sc === 1, null, { timeout: 20000 });
  await page.waitForFunction(() => sc === 0 && !fly.length, null, { timeout: 30000 });
  expect(await page.evaluate(() => got.map(q => q.g))).toEqual([0]);
  expect(errors).toEqual([]);
});

test('對方正在輸入：沒點圓圈就沒有畫面；他打到一半的話在左邊、我的在右邊', async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => { window.__seen = []; setInterval(() => { try { if (sc && !got.length) window.__seen.push(sc); } catch (e) {} }, 30); });
  const errors = await open(page, '/typing/', phone);
  await page.waitForFunction(() => phase === 'type', null, { timeout: 40000 });
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__seen)).toEqual([]);
  await page.keyboard.press(' ');
  await page.waitForFunction(() => document.querySelector('#log .d b')?.textContent.length > 0, null, { timeout: 20000 });
  const [d, m] = await page.evaluate(() => ['.d span', '.m span'].map(s => { const r = document.querySelector('#log ' + s).getBoundingClientRect(); return [r.left, innerWidth - r.right]; }));
  expect(d[0]).toBeLessThan(40); expect(m[1]).toBeLessThan(40);
  await page.waitForFunction(() => !fly.length && !document.querySelector('#log .d'), null, { timeout: 60000 });
  await page.evaluate(() => { tt = 99; });
  await page.click('#say.on button', { timeout: 30000 });
  await page.waitForFunction(() => phase === 'type' && round === 1, null, { timeout: 30000 });
  expect(await page.evaluate(() => sc)).toBe(0);
  expect(errors).toEqual([]);
});
