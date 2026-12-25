// 規格（2026-12-26，使用者 07:29）：聊天軟體一定退得回去。左上角一直有一個淡淡的返回鍵，故事演到哪都能按，回到聊天列表，語言照帶。
const { test, expect } = require('@playwright/test');
const block = page => page.route(/goatcounter|zgo\.at/, r => r.abort());

for (const [name, q] of [['中文', '?lang=zh'], ['英文', '?lang=en']])
  test(`演到一半按返回，回到聊天列表（${name}）`, async ({ page }) => {
    const errors = []; page.on('pageerror', e => errors.push(e.message)); await block(page);
    await page.goto('/typing/' + q); await page.waitForTimeout(2500);
    await page.locator('#bk').click();
    await page.waitForURL(u => u.pathname === '/chats/');
    expect(new URL(page.url()).search).toBe(q);
    await expect(page.locator('#list button').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

test('他打字的大畫面出現時也按得到；看刪掉的話那張清單時不擋路', async ({ page }) => {
  await block(page); await page.goto('/typing/?lang=zh');
  for (const c of ['film', 'hush', 'solo', 'slam']) {
    const hit = await page.evaluate(c => { document.documentElement.classList.add(c); document.body.classList.add(c); const r = document.querySelector('#bk').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e.closest('#bk'); }, c);
    expect(hit, c).toBe(true);
  }
});

for (const [w, h] of [[320, 568], [390, 844], [820, 1180], [1180, 820], [1440, 900]])
  test(`返回鍵 ${w}×${h}：在左上角、好按、淡淡的，不疊到時間和他的名字`, async ({ page }) => {
    await block(page); await page.setViewportSize({ width: w, height: h }); await page.goto('/typing/?lang=zh'); await page.waitForTimeout(1200);
    const r = await page.evaluate(() => { const b = s => { const q = document.querySelector(s).getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }; return { k: b('#bk'), ck: b('#ck'), who: b('#who'), o: +getComputedStyle(document.querySelector('#bk svg')).opacity, label: document.querySelector('#bk').getAttribute('aria-label') }; });
    expect(r.k[2] - r.k[0]).toBeGreaterThanOrEqual(44); expect(r.k[3] - r.k[1]).toBeGreaterThanOrEqual(44);
    expect(r.k[0]).toBeLessThan(12); expect(r.k[1]).toBeLessThan(20);
    expect(r.ck[0]).toBeGreaterThanOrEqual(r.k[2] - 12); expect(r.who[0]).toBeGreaterThan(r.k[2]);
    expect(r.o).toBeGreaterThan(.4); expect(r.o).toBeLessThan(.8);
    expect(r.label).toBe('回聊天列表');
  });
