// 規格（2026-12-23）：網頁作品的語言鍵。
// 1. 開場不多一個畫面；鍵在右上角，手指按得到（至少 44px）。
// 2. 手一碰畫面就讓開；手停下來，鍵就回來。第一下點在中間的人也換得到語言。
// 3. 換語言不重新載入，做到一半的東西留著，畫面上已經出現的字一起換。
// 4. 網址、瀏覽器、時區對不起來的時候，鍵旁邊直接寫出另一個語言，點一下就換。
// 5. 親手選過的語言全站通用，也比貼文連結的語言優先。
// 6. 作品自己在演的時候（煙火在炸、全螢幕的一幕），鍵不出現。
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
const key = page => page.locator('#lg button').first();
const shown = (page, timeout = 6000) => expect(page.locator('#lg')).not.toHaveClass(/off/, { timeout });
const url = p => p === 'ring' ? '/ring/?dpr=.5&' : `/${p}/?`;
// 等到作品可以玩、第一句說明出現；不能算圖的機器回傳 false
async function ready(page, p) {
  if (p === 'ring') {
    await page.waitForFunction(() => window.__ring, null, { timeout: 40000 });
    if (!await page.evaluate(() => window.__ring.ok)) return false;
    await page.waitForFunction(() => window.__ring.S.mode === 'draw' && document.querySelector('#hint.on'), null, { timeout: 60000 });
  }
  if (p === 'typing') await page.waitForFunction(() => phase === 'type' && dots.length, null, { timeout: 40000 });
  await shown(page);
  return true;
}

for (const p of ['ring', 'firework', 'typing']) {
  test(`${p}：第一下點在中間，手停下來之後語言鍵還在、按得到`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = await open(page, url(p) + 'lang=en');
    test.skip(!await ready(page, p), '這台機器不能算圖');
    await page.mouse.move(195, 422); await page.mouse.down();
    await expect(page.locator('#lg')).toHaveClass('off');
    await page.mouse.up();
    await shown(page);
    const b = await key(page).boundingBox();
    expect(b.width).toBeGreaterThanOrEqual(44); expect(b.height).toBeGreaterThanOrEqual(44);
    expect(b.x + b.width).toBeLessThanOrEqual(phone.width); expect(b.y).toBeGreaterThanOrEqual(0);
    expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('#lg'), [b.x + b.width / 2, b.y + b.height / 2])).toBe(true);
    expect(errors).toEqual([]);
  });
}

test('畫什麼，炸什麼：畫到一半換語言，畫還在，字換了，沒有重新載入', async ({ page }) => {
  const errors = await open(page, '/firework/?lang=en');
  await page.mouse.move(120, 300); await page.mouse.down(); await page.mouse.move(260, 420, { steps: 8 }); await page.mouse.up();
  await expect(page.locator('#go')).toHaveText('Launch');
  await shown(page);
  await key(page).click(); await page.click('#lg button:has-text("日本語")');
  await expect(page.locator('#go')).toHaveText('打ち上げ');
  await expect(page.locator('#re')).toHaveText('描き直す');
  expect(await page.evaluate(() => [window.__same, cur.length, document.documentElement.lang, location.search])).toEqual([1, 1, 'ja', '']);
  expect(errors).toEqual([]);
});

test('畫什麼，炸什麼：煙火在炸、畫面上沒有字的時候，語言鍵不出現', async ({ page }) => {
  await open(page, '/firework/?lang=en');
  await page.mouse.move(120, 300); await page.mouse.down(); await page.mouse.move(260, 420, { steps: 8 }); await page.mouse.up();
  await page.click('#go');
  await page.waitForTimeout(2300);
  await expect(page.locator('#lg')).toHaveClass('off');
  await expect(page.locator('#u.on')).toBeVisible({ timeout: 6000 });
  await shown(page);
});

test('敲：敲到一半換語言，敲痕還在，說明換了', async ({ page }) => {
  test.setTimeout(120000);
  const errors = await open(page, '/ring/?dpr=.5&lang=en');
  test.skip(!await ready(page, 'ring'), '這台機器不能算圖');
  await page.mouse.move(195, 300); await page.mouse.down(); await page.mouse.move(210, 340, { steps: 4 }); await page.mouse.up();
  await page.click('#use');
  await expect(page.locator('#hint')).toHaveText('Tap to stamp it', { timeout: 20000 });
  const before = await page.evaluate(() => [__ring.S.mine, __ring.sum()]);
  await shown(page);
  await key(page).click(); await page.click('#lg button:has-text("Français")');
  await expect(page.locator('#hint')).toHaveText('Touche pour frapper');
  expect(await page.evaluate(() => [__ring.S.mine, __ring.sum()])).toEqual(before);
  expect(await page.evaluate(() => [window.__same, document.title])).toEqual([1, 'Ta marque']);
  expect(errors).toEqual([]);
});

test('對方正在輸入：故事走到一半換語言，看過的句子還算數，畫面上的對話一起換', async ({ page }) => {
  test.setTimeout(120000);
  const errors = await open(page, '/typing/?lang=en');
  await ready(page, 'typing');
  await page.evaluate(() => { document.activeElement?.blur?.(); });
  await page.keyboard.press(' ');
  await page.waitForFunction(() => got.length === 1 && !fly.length, null, { timeout: 40000 });
  await page.evaluate(() => { tt = 99; });
  await expect(page.locator('#say.on button').first()).toBeVisible({ timeout: 20000 });
  const was = await page.evaluate(() => ({ round, got: got.map(q => q.g), log: document.querySelector('#log').innerText }));
  expect(was.log).toContain('im moving away tomorrow'); expect(was.log).toContain('_');
  await shown(page);
  await key(page).click();
  const now = await page.evaluate(() => ({ round, got: got.map(q => q.g), log: document.querySelector('#log').innerText, say: document.querySelector('#say').innerText }));
  expect([now.round, now.got]).toEqual([was.round, was.got]);
  expect(now.log).toContain('我明天要搬走了'); expect(now.log).toContain('＿');
  expect(now.log + now.say).not.toMatch(/[a-z]{3}/);
  await page.locator('#say button').first().click();
  await expect(page.locator('#log')).toContainText('對，早上的車');
  expect(await page.evaluate(() => window.__same)).toBe(1);
  expect(errors).toEqual([]);
});

test.describe('瀏覽器是日文', () => {
  test.use({ locale: 'ja-JP' });
  test('點英文貼文的連結進來：頁面照貼文是英文，鍵旁邊寫著日本語，點一下就換', async ({ page }) => {
    await open(page, '/firework/en/');
    await expect(page.locator('#m')).toContainText('Draw');
    await page.click('#lg button:has-text("日本語")');
    await expect(page.locator('#m')).toContainText('指で');
    await expect(page.locator('#lg button')).toHaveCount(1);
  });
  test('語言本來就對：只有圖示，沒有多的字', async ({ page }) => {
    await open(page, '/firework/');
    await expect(page.locator('#m')).toContainText('指で');
    await expect(page.locator('#lg button')).toHaveCount(1);
    await expect(page.locator('#lg')).toHaveText('');
  });
});

test.describe('手機是英文、人在台灣', () => {
  test.use({ locale: 'en-US', timezoneId: 'Asia/Taipei' });
  test('頁面照手機開英文，鍵旁邊寫著中文，點一下就換', async ({ page }) => {
    await open(page, '/firework/');
    await expect(page.locator('#m')).toContainText('Draw');
    await page.click('#lg button:has-text("中文")');
    await expect(page.locator('#m')).toContainText('用手指畫');
  });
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

test('清單打開時點旁邊會關掉，那一下不會畫到畫面上', async ({ page }) => {
  await open(page, '/firework/?lang=en');
  await key(page).click();
  await expect(page.locator('#lg button:has-text("Español")')).toBeVisible();
  await page.mouse.click(120, 600);
  await expect(page.locator('#lg button:has-text("Español")')).toHaveCount(0);
  expect(await page.evaluate(() => cur.length)).toBe(0);
});

// 鍵和旁邊的字不能疊在一起：每種語言、最窄的手機、鍵旁邊還多寫一個語言的時候最擠
for (const [p, langs] of [['firework', ['zh', 'en', 'ja', 'ko', 'es', 'de', 'fr']], ['typing', ['zh', 'en']]])
  test(`${p}：鍵不會壓到說明文字`, async ({ page }) => {
    test.setTimeout(120000);
    for (const width of [320, 390]) for (const lang of langs) {
      await page.setViewportSize({ width, height: 640 });
      await page.goto(`/${p}/?lang=${lang}`);
      await ready(page, p);
      const hit = await page.evaluate(() => {
        const box = [...document.querySelectorAll('#lg button')].map(b => b.getBoundingClientRect()), out = [];
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) {
          const n = walk.currentNode; if (!n.data.trim() || n.parentElement.closest('#lg,script,style')) continue;
          const r = document.createRange(); r.selectNodeContents(n);
          for (const a of r.getClientRects()) if (a.width && box.some(b => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)) out.push(n.data);
        }
        return out;
      });
      expect(hit, `${lang} @${width}px`).toEqual([]);
    }
  });

test('敲：照提示敲了一下就停手，語言鍵會回來', async ({ page }) => {
  test.setTimeout(120000);
  await open(page, '/ring/?dpr=.5&lang=en');
  test.skip(!await ready(page, 'ring'), '這台機器不能算圖');
  await page.mouse.move(195, 300); await page.mouse.down(); await page.mouse.move(210, 340, { steps: 4 }); await page.mouse.up();
  await page.click('#use');
  await expect(page.locator('#hint.on')).toHaveText('Tap to stamp it', { timeout: 20000 });
  await page.mouse.click(195, 520);
  await page.waitForFunction(() => __ring.S.mine === 2, null, { timeout: 10000 });
  await shown(page);
});

test('對方正在輸入：訊息還在一句一句出來的時候就換語言，後面的也是新語言', async ({ page }) => {
  await open(page, '/typing/?lang=en');
  await expect(page.locator('#log .m')).toHaveCount(1, { timeout: 10000 });
  await key(page).click();
  await expect(page.locator('#log .m')).toHaveCount(2, { timeout: 10000 });
  await expect(page.locator('#log')).toHaveText(/在嗎\s*我明天要搬走了/);
});

test('這頁沒有他選過的語言：在這頁換語言，不會洗掉他在別頁的選擇', async ({ page }) => {
  await open(page, '/firework/?lang=en');
  await key(page).click(); await page.click('#lg button:has-text("日本語")');
  await page.goto('/typing/');
  const was = await page.evaluate(() => document.documentElement.lang);
  await key(page).click();
  await expect(page.locator('html')).not.toHaveAttribute('lang', was);
  const now = await page.evaluate(() => document.documentElement.lang);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', now);
  await page.goto('/firework/');
  await expect(page.locator('#m')).toContainText('指で');
});

test('從貼文連結看十字路口，不算親手選過語言', async ({ page }) => {
  await open(page, '/crossroad/?lang=en');
  expect(await page.evaluate(() => localStorage.getItem('ohl_lang'))).toBe(null);
});

test('用手指點旁邊關掉清單，不會按到底下的按鈕', async ({ page }) => {
  await open(page, '/firework/?lang=en');
  await page.mouse.move(120, 300); await page.mouse.down(); await page.mouse.move(260, 420, { steps: 8 }); await page.mouse.up();
  const b = await page.locator('#re').boundingBox();
  await shown(page); await key(page).click();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page.locator('#lg .l')).toHaveCount(0);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => cur.length)).toBe(1);
});

test.describe('瀏覽器設了兩種語言', () => {
  test('第二個語言是他看得懂的，寫在鍵旁邊；大家都有的英文不算', async ({ page }) => {
    const set = l => page.addInitScript(l => Object.defineProperty(navigator, 'languages', { configurable: true, get: () => l }), l);
    await set(['ja-JP', 'zh-TW']);
    await open(page, '/firework/');
    await expect(page.locator('#lg button:has-text("中文")')).toBeVisible();
    await set(['zh-TW', 'zh', 'en-US', 'en']);
    await page.goto('/firework/');
    await expect(page.locator('#lg button')).toHaveCount(1);
  });
});
