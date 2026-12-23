// 規格（2026-12-23，使用者 10:46：「定的那个值，可能是会随着未来更新」）：作品改版後，用同一個定義重拍一次；和存檔的圖差太多就是過時，擋下來並說要跑什麼。
// 「看別的作品」：只在一局結束的畫面出現，連到官網作品列表；被嵌在別人網站裡時不出現。
const { test, expect } = require('@playwright/test');
const { readFileSync, readdirSync, existsSync } = require('node:fs');
const names = ['assets/site', ...readdirSync('.', { withFileTypes: true }).filter(d => d.isDirectory() && existsSync(`${d.name}/cover.mjs`)).map(d => d.name)];

for (const work of names) test(`${work}：封面和現在的遊戲畫面一樣`, async ({ browser, baseURL }) => {
  test.setTimeout(90000);
  const { shoot, difference, load, specs } = await import('../scripts/covers.mjs');
  const c = await load(work);
  test.skip(!c.moments, c.keep);
  const now = await shoot(browser, baseURL, work, specs.card, { lang: c.text ? 'zh' : 'en' });
  const d = await difference(browser, now, readFileSync(`${work}/og.jpg`));
  console.log(`${work} 差 ${d.toFixed(1)}`);
  expect(d, `遊戲畫面變了，封面過時：跑 node scripts/covers.mjs ${work}，看過新圖再送出`).toBeLessThan(specs.stale.limit);
});

test.describe('看別的作品', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const open = async (page, path) => { const errors = []; page.on('pageerror', e => errors.push(e.message)); await page.route(/goatcounter|gc\.zgo|ohl-api|supabase|fonts\.g/, r => r.abort()); await page.goto(path); return errors; };
  const more = page => page.locator('#more');
  const END = {
    receipt: () => { k = 8; stage = 7; busy = 0; done(); }, boba: () => { B = []; up_ = []; tea = .01; mode = 'drink'; }, tape: () => { L = 300; buckle(); },
    usb: () => { drag = null; lv = 4; lvT = 0; st = 'idle'; tries = 11; attempt(); }, snooze: () => { i = E.length - 1; $('#b').onclick(); }, greenman: () => { sec = 1; secT = .99; },
    firework: () => { ui('re', 'snd'); }, 'wish-lamp': () => { $('end').classList.add('on'); },
  };
  for (const [p, end] of Object.entries(END)) test(`${p}：玩的時候沒有，結束才出現，不壓到別的字和按鈕`, async ({ page }) => {
    for (const [width, height] of [[320, 568], [390, 844]]) for (const lang of ['zh', 'en']) {
      await page.setViewportSize({ width, height });
      const errors = await open(page, `/${p}/?lang=${lang}`);
      await page.waitForTimeout(400);
      await expect(more(page)).toHaveClass('off');
      await page.evaluate(end);
      await expect(more(page)).not.toHaveClass(/off/, { timeout: 9000 });
      await expect(more(page)).toHaveText(lang === 'zh' ? '看別的作品' : 'More like this');
      await expect(more(page)).toHaveAttribute('href', `https://onholdlab.com/?lang=${lang}#works`);
      await page.waitForTimeout(500);
      expect(await page.evaluate(() => {
        const t = document.querySelector('#more').getBoundingClientRect(), out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const cross = r => r.width && r.left < t.right && r.right > t.left && r.top < t.bottom && r.bottom > t.top;
        if (t.height < 44 || t.right > innerWidth || t.bottom > innerHeight) out.push('位置或大小不對');
        while (w.nextNode()) { const n = w.currentNode, e = n.parentElement; if (!n.data.trim() || e.closest('#more,#lg,script,style') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; const r = document.createRange(); r.selectNodeContents(n); if ([...r.getClientRects()].some(cross)) out.push(n.data); }
        for (const e of document.querySelectorAll('button,#lg button,a:not(#more)')) if (e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && cross(e.getBoundingClientRect())) out.push('按鈕：' + e.textContent);
        return out;
      }), `${lang} @${width}`).toEqual([]);
      expect(errors).toEqual([]);
    }
  });
  test('dodge-dog：選狗的時候沒有，倒下才出現，再選就收起', async ({ page }) => {
    test.setTimeout(120000);
    await page.clock.install(); await open(page, '/dodge-dog/?lang=en');
    for (let i = 0; i < 30; i++) { await page.waitForTimeout(60); await page.clock.runFor(60); }
    await expect(more(page)).toHaveClass('off');
    await page.mouse.click(115, 420); await page.clock.runFor(1000);
    for (let i = 0; i < 90 && await page.evaluate(() => document.querySelector('#more').className) === 'off'; i++) {
      await page.clock.runFor(2000);
      const card = page.locator('.card:visible').first(); if (await card.count()) await card.click();
    }
    await expect(more(page)).not.toHaveClass(/off/);
    await page.clock.runFor(4000); await page.mouse.click(115, 420); await expect(more(page)).toHaveClass('off');
  });
  test('重來就收起；換語言時一起換字', async ({ page }) => {
    await open(page, '/tape/?lang=en'); await page.evaluate(END.tape);
    await expect(more(page)).not.toHaveClass(/off/, { timeout: 9000 });
    await page.click('#lg button'); await expect(more(page)).toHaveText('看別的作品');
    await page.click('#again'); await expect(more(page)).toHaveClass('off');
  });
  test('嵌在別人網站裡時不出現（遊戲平台不准放外連）', async ({ page }) => {
    await page.goto('/privacy/');
    await page.evaluate(() => { document.body.innerHTML = '<iframe src="/tape/" width="390" height="700"></iframe>'; });
    const f = page.frameLocator('iframe'); await expect(f.locator('#t')).toBeVisible();
    await expect(f.locator('#more')).toHaveCount(0);
  });
  test('從首頁選過的語言，神燈、拍手貓、8棒接力也照用', async ({ page }) => {
    await open(page, '/privacy/');
    await page.evaluate(() => localStorage.setItem('ohl_lang', JSON.stringify('en')));
    for (const p of ['wish-lamp', 'clapping-cat', 'relay-ai-guess']) { await open(page, `/${p}/`); await expect(page.locator('html')).toHaveAttribute('lang', 'en'); }
  });
  test('8棒接力看得懂網址的 ?lang=', async ({ page }) => { await open(page, '/relay-ai-guess/?lang=en'); await expect(page.locator('html')).toHaveAttribute('lang', 'en'); });
});
