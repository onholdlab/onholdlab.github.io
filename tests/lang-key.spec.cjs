// 規格（2026-12-23，使用者看過第一版後定的）：網頁作品的語言鍵。
// 1. 開場不多一個畫面；鍵在左下角，只有一個圖示，手指按得到（至少 44px）。
// 2. 短作品（戒指、煙火）：開頭出現一下，沒點、去碰畫面就消失，玩的時候不再冒出來。
// 3. 短作品一局結束、有分享的那個畫面，鍵再出現，而且在那個畫面上不閃。重來又沒點過，之後就不再出現；點過就再輪一次。
// 4. 換語言不重新載入，做到一半的東西留著，畫面上已經出現的字一起換。
// 5. 親手選過的語言全站通用，也比貼文連結的語言優先；這頁沒有那個語言時，不洗掉原本的選擇。
const { test, expect } = require('@playwright/test');
const phone = { width: 390, height: 844 };
test.use({ viewport: phone, hasTouch: true, isMobile: true });

async function open(page, path) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
  await page.goto(path);
  await page.evaluate(() => { window.__same = 1; });
  return errors;
}
const key = page => page.locator('#lg button.k');
const shown = (page, timeout = 8000) => expect(page.locator('#lg')).not.toHaveClass(/off/, { timeout });
const gone = page => expect(page.locator('#lg')).toHaveClass('off');
// 記下鍵出現、消失幾次
const watch = page => page.evaluate(() => { window.__flips = 0; let was = document.querySelector('#lg').className; new MutationObserver(() => { const c = document.querySelector('#lg').className; if (c !== was) { was = c; window.__flips++; } }).observe(document.querySelector('#lg'), { attributes: true, attributeFilter: ['class'] }); });
const draw = async page => { await page.mouse.move(120, 300); await page.mouse.down(); await page.mouse.move(260, 420, { steps: 8 }); await page.mouse.up(); };
// 等到戒指可以畫；不能算圖的機器回傳 false
async function ring(page) {
  await page.waitForFunction(() => window.__ring, null, { timeout: 40000 });
  if (!await page.evaluate(() => window.__ring.ok)) return false;
  await page.waitForFunction(() => window.__ring.S.mode === 'draw' && document.querySelector('#hint.on'), null, { timeout: 60000 });
  return true;
}
const bend = page => page.evaluate(() => { for (let i = 0; i < 7; i++) __ring.hit(-.2 + i * .09, (i % 3 - 1) * .3, .6); __ring.finish(); });

test('開頭：鍵在左下角、按得到、只有圖示，沒有多寫別的語言', async ({ page }) => {
  await open(page, '/firework/en/');
  await expect(page.locator('#m')).toContainText('Draw');
  await shown(page);
  await expect(page.locator('#lg button')).toHaveCount(1);
  await expect(page.locator('#lg')).toHaveText('');
  const b = await key(page).boundingBox();
  expect(b.width).toBeGreaterThanOrEqual(44); expect(b.height).toBeGreaterThanOrEqual(44);
  expect(b.x).toBeLessThan(30); expect(phone.height - b.y - b.height).toBeLessThan(30);
  expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('#lg'), [b.x + b.width / 2, b.y + b.height / 2])).toBe(true);
});

test('畫什麼，炸什麼：開頭一次、結束一次，重來沒點過就不再出現', async ({ page }) => {
  test.setTimeout(120000);
  const errors = await open(page, '/firework/?lang=en');
  await watch(page);
  await draw(page); await gone(page);
  await page.waitForTimeout(2500); await gone(page);
  await page.click('#go');
  await page.waitForTimeout(2000); await gone(page);
  await expect(page.locator('#u.on #snd')).toBeVisible({ timeout: 8000 });
  await shown(page);
  await page.click('#re'); await gone(page);
  await draw(page); await page.click('#go');
  await expect(page.locator('#u.on #snd')).toBeVisible({ timeout: 8000 });
  await page.waitForTimeout(1000); await gone(page);
  expect(await page.evaluate(() => window.__flips)).toBe(3);
  expect(errors).toEqual([]);
});

test('畫什麼，炸什麼：結束畫面點過語言，下一局結束還會再出現一次', async ({ page }) => {
  test.setTimeout(120000);
  await open(page, '/firework/?lang=en');
  await draw(page); await page.click('#go');
  await expect(page.locator('#u.on #snd')).toBeVisible({ timeout: 8000 });
  await key(page).click(); await page.click('#lg button:has-text("日本語")');
  await expect(page.locator('#re')).toHaveText('もう一発');
  await shown(page);
  await page.click('#re'); await gone(page);
  await draw(page); await page.click('#go');
  await expect(page.locator('#u.on #snd')).toBeVisible({ timeout: 8000 });
  await shown(page);
});

test('畫什麼，炸什麼：朋友傳來的煙火看完，還沒碰畫面，鍵一直都在', async ({ page }) => {
  await open(page, '/firework/?lang=en');
  await draw(page); await page.click('#go');
  await expect.poll(() => page.evaluate(() => location.hash.length)).toBeGreaterThan(5);
  const hash = await page.evaluate(() => location.hash);
  await page.goto('about:blank'); await page.goto('/firework/?lang=en' + hash);
  await watch(page);
  await expect(page.locator('#u.on #snd')).toBeVisible({ timeout: 12000 });
  await shown(page);
  expect(await page.evaluate(() => window.__flips)).toBe(0);
});

test('畫什麼，炸什麼：看完朋友的，畫自己的時候讓開，自己那局結束再出現', async ({ page }) => {
  test.setTimeout(60000);
  await open(page, '/firework/?lang=en#0099_9900');
  await expect(page.locator('#u.on #snd')).toBeVisible({ timeout: 12000 });
  await draw(page); await gone(page);
  await page.click('#go');
  await expect(page.locator('#u.on #snd')).toBeVisible({ timeout: 8000 });
  await shown(page);
});

test('畫什麼，炸什麼：看朋友的煙火時點過畫面，自己那局結束還是看得到鍵；按分享時鍵不會跑掉', async ({ page }) => {
  test.setTimeout(60000);
  await open(page, '/firework/?lang=en#0099_9900');
  await page.waitForTimeout(500); await page.mouse.click(200, 200); await gone(page);
  await expect(page.locator('#u.on #snd')).toBeVisible({ timeout: 12000 });
  await shown(page);
  await page.click('#snd'); await page.waitForTimeout(300); await shown(page);
  await draw(page); await gone(page);
  await page.click('#go');
  await expect(page.locator('#u.on #snd')).toBeVisible({ timeout: 8000 });
  await shown(page);
});

test('敲：撥過朋友傳來的戒指，加上我的圖案，自己彎好時還是看得到鍵', async ({ page }) => {
  test.setTimeout(180000);
  await open(page, '/ring/?dpr=.5&lang=en');
  test.skip(!await ring(page), '這台機器不能算圖');
  await draw(page); await page.click('#use'); await page.waitForFunction(() => __ring.S.mode === 'flat', null, { timeout: 20000 });
  await bend(page);
  await expect(page.locator('#send.on')).toBeVisible({ timeout: 60000 });
  await expect.poll(() => page.evaluate(() => location.hash.length)).toBeGreaterThan(20);
  const hash = await page.evaluate(() => location.hash);
  await page.goto('about:blank'); await page.goto('/ring/?dpr=.5&lang=en' + hash);
  await expect(page.locator('#add.on')).toBeVisible({ timeout: 90000 });
  await page.mouse.move(120, 400); await page.mouse.down(); await page.mouse.move(260, 400, { steps: 5 }); await page.mouse.up();
  await shown(page);
  await page.click('#add'); await draw(page); await gone(page);
  await page.click('#use'); await page.waitForFunction(() => __ring.S.mode === 'flat', null, { timeout: 20000 });
  await bend(page);
  await expect(page.locator('#send.on')).toBeVisible({ timeout: 60000 });
  await shown(page);
});

test('敲：敲的時候不冒出來，彎成戒指後出現，轉戒指時不閃，重來就不再出現', async ({ page }) => {
  test.setTimeout(150000);
  const errors = await open(page, '/ring/?dpr=.5&lang=en');
  test.skip(!await ring(page), '這台機器不能算圖');
  await shown(page);
  await draw(page); await gone(page);
  await page.click('#use');
  await expect(page.locator('#hint.on')).toHaveText('Tap to stamp it', { timeout: 20000 });
  await gone(page);
  await bend(page);
  await expect(page.locator('#again.on')).toBeVisible({ timeout: 60000 });
  await shown(page);
  await watch(page);
  for (let i = 0; i < 2; i++) { await page.mouse.move(120, 400); await page.mouse.down(); await page.mouse.move(260, 400, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(900); }
  await shown(page);
  expect(await page.evaluate(() => window.__flips)).toBe(0);
  await page.click('#again'); await gone(page);
  await draw(page); await page.click('#use'); await page.waitForFunction(() => __ring.S.mode === 'flat', null, { timeout: 20000 });
  await bend(page);
  await expect(page.locator('#again.on')).toBeVisible({ timeout: 60000 });
  await gone(page);
  expect(errors).toEqual([]);
});

test('敲：結束畫面換語言，戒指還在，字換了，沒有重新載入', async ({ page }) => {
  test.setTimeout(120000);
  const errors = await open(page, '/ring/?dpr=.5&lang=en');
  test.skip(!await ring(page), '這台機器不能算圖');
  await draw(page); await page.click('#use'); await page.waitForFunction(() => __ring.S.mode === 'flat', null, { timeout: 20000 });
  await bend(page);
  await expect(page.locator('#send.on')).toHaveText('Send it', { timeout: 60000 });
  const before = await page.evaluate(() => [__ring.S.mine, __ring.S.mode, __ring.sum()]);
  await key(page).click(); await page.click('#lg button:has-text("Français")');
  await expect(page.locator('#send')).toHaveText('Envoyer');
  await expect(page.locator('#hint')).toHaveText('Fais-la tourner');
  expect(await page.evaluate(() => [__ring.S.mine, __ring.S.mode, __ring.sum()])).toEqual(before);
  expect(await page.evaluate(() => [window.__same, document.title, document.documentElement.lang])).toEqual([1, 'Ta marque', 'fr']);
  expect(errors).toEqual([]);
});

test('開頭點了語言：說明換了，鍵留到碰畫面為止', async ({ page }) => {
  await open(page, '/firework/?lang=en');
  await key(page).click(); await page.click('#lg button:has-text("日本語")');
  await expect(page.locator('#m')).toContainText('指で');
  expect(await page.evaluate(() => [window.__same, document.documentElement.lang, location.search])).toEqual([1, 'ja', '']);
  await shown(page);
  await draw(page); await gone(page);
  await expect(page.locator('#go')).toHaveText('打ち上げ');
});

test('選過一次全站通用：首頁選的，作品照用；作品選的，比貼文連結優先', async ({ page }) => {
  await open(page, '/firework/');
  await page.evaluate(() => localStorage.setItem('ohl_lang', JSON.stringify('ko')));
  await page.goto('/firework/');
  await expect(page.locator('#m')).toContainText('손가락');
  await key(page).click(); await page.click('#lg button:has-text("Deutsch")');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ohl_lang')))).toBe('de');
  await page.goto('/firework/en/');
  await expect(page.locator('#m')).toContainText('Finger');
});

test('從貼文連結看十字路口，不算親手選過語言', async ({ page }) => {
  await open(page, '/crossroad/?lang=en');
  expect(await page.evaluate(() => localStorage.getItem('ohl_lang'))).toBe(null);
});

test('清單打開時點旁邊會關掉，那一下不會畫到畫面上、也不會按到底下的按鈕', async ({ page }) => {
  test.setTimeout(60000);
  await open(page, '/firework/?lang=en');
  await key(page).click();
  await expect(page.locator('#lg button:has-text("Español")')).toBeVisible();
  await page.touchscreen.tap(300, 200);
  await expect(page.locator('#lg .l')).toHaveCount(0);
  expect(await page.evaluate(() => cur.length)).toBe(0);
  await draw(page); await page.click('#go');
  await expect(page.locator('#u.on #snd')).toBeVisible({ timeout: 8000 });
  const b = await page.locator('#re').boundingBox();
  await key(page).click();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page.locator('#lg .l')).toHaveCount(0);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => mode)).toBe('idle');
});

// 結束畫面的按鈕一排，鍵在左下角：每種語言、窄手機都不能疊到
test('鍵不會壓到說明文字，也不會搶走按鈕的觸控範圍', async ({ page }) => {
  test.setTimeout(180000);
  const hit = () => page.evaluate(() => {
    const k = document.querySelector('#lg svg').getBoundingClientRect(), out = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n = walk.currentNode, e = n.parentElement; if (!n.data.trim() || e.closest('#lg,script,style') || !e.checkVisibility()) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const a of r.getClientRects()) if (a.width && a.left < k.right && a.right > k.left && a.top < k.bottom && a.bottom > k.top) out.push(n.data);
    }
    const t = document.querySelector('#lg .k').getBoundingClientRect();
    for (const e of document.querySelectorAll('button')) { const r = e.getBoundingClientRect(); if (!e.closest('#lg') && r.width && e.checkVisibility() && ((r.left < t.right && r.right > t.left && r.top < t.bottom && r.bottom > t.top) || r.left < 0 || r.right > innerWidth)) out.push('按鈕：' + e.textContent); }
    return out;
  });
  for (const width of [320, 390]) for (const lang of ['zh', 'en', 'ja', 'ko', 'es', 'de', 'fr']) {
    await page.setViewportSize({ width, height: 640 });
    await page.goto('about:blank'); await page.goto(`/firework/?lang=${lang}`);
    expect(await hit(), `煙火開頭 ${lang} @${width}`).toEqual([]);
    await page.evaluate(() => { $('#re').textContent = T.more; ui('re', 'snd', 'all'); });
    expect(await hit(), `煙火結束 ${lang} @${width}`).toEqual([]);
  }
  await page.goto('/ring/?dpr=.5&lang=en');
  if (!await ring(page)) return;
  for (const width of [320, 390]) for (const lang of ['中文', 'English', '日本語', '한국어', 'Español', 'Deutsch', 'Français']) {
    await page.setViewportSize({ width, height: 640 });
    await key(page).click(); await page.click(`#lg button:has-text("${lang}")`);
    expect(await hit(), `戒指開頭 ${lang} @${width}`).toEqual([]);
    await page.evaluate(() => { const w = document.querySelector('#w'); for (const e of w.children) e.classList.toggle('on', ['send', 'again'].includes(e.id)); });
    expect(await hit(), `戒指結束 ${lang} @${width}`).toEqual([]);
  }
});
