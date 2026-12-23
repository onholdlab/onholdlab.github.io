// 規格（2026-12-23，使用者 10:07 同意套用）：差一碼、珍珠、捲尺、USB、再五分鐘是短作品，鍵只在開頭和結束出現；
// 小綠人、講到哪指到哪一直在左下角。換語言不重新載入，畫面上已經出現的字一起換，做到一半的東西留著。
const { test, expect } = require('@playwright/test');
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

async function open(page, path) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
  await page.goto('about:blank'); await page.goto(path);
  await page.evaluate(() => { window.__same = 1; });
  return errors;
}
const key = page => page.locator('#lg button.k');
const shown = (page, timeout = 9000) => expect(page.locator('#lg')).not.toHaveClass(/off/, { timeout });
const gone = page => expect(page.locator('#lg')).toHaveClass('off');
const watch = page => page.evaluate(() => { window.__flips = 0; const e = document.querySelector('#lg'); let was = e.className; new MutationObserver(() => { if (e.className !== was) { was = e.className; window.__flips++; } }).observe(e, { attributes: true, attributeFilter: ['class'] }); });

// touch：第一下碰畫面。finish：直接跳到這一局的最後一步，讓頁面自己走到結束畫面。
const SHORT = {
  receipt: { start: ['#l1', 'Grand prize', '頭獎號碼'], finish: () => { k = 8; stage = 7; busy = 0; done(); }, end: ['#say', 'It expired 3 days ago', '已經過期 3 天'], again: '#again', btn: ['Next receipt', '下一張'] },
  boba: { start: ['#m', 'Hold to drink', '按住就喝'], finish: () => { B = []; up_ = []; tea = .01; mode = 'drink'; }, end: ['#m', 'Tea and pearls, together', '茶和珍珠一起喝完'], again: '#again', btn: ['Another cup', '再一杯'] },
  tape: { start: ['#t', 'Reach Taipei 101', '目標台北 101'], finish: () => { L = 300; buckle(); }, end: ['#say', 'The neighbour is at the door', '樓上來敲門了'], again: '#again', btn: ['Reel it in', '收回來'] },
  usb: { start: ['#say', 'Push it up', '往上推'], finish: () => { drag = null; lv = 4; lvT = 0; st = 'idle'; tries = 11; attempt(); }, end: ['#say', 'Five cables, 12 tries', '五條線，你插了 12 次'], again: '#again', btn: ['Again', '再來'] },
  snooze: { start: ['#n', 'Wake up', '起床'], finish: () => { i = E.length - 1; $('#b').onclick(); }, end: ['#n', 'That was all a dream', '剛剛都是夢'], again: '#b', btn: ['Get up', '起床'] },
};
const touch = async page => { await page.mouse.move(200, 330); await page.mouse.down(); await page.waitForTimeout(60); await page.mouse.up(); };

for (const [p, s] of Object.entries(SHORT)) {
  test(`${p}：開頭一次、結束一次，重來沒點過就不再出現`, async ({ page }) => {
    const errors = await open(page, `/${p}/?lang=en`);
    await expect(page.locator(s.start[0])).toContainText(s.start[1]);
    await shown(page); await watch(page);
    await touch(page); await gone(page);
    await page.waitForTimeout(1500); await gone(page);
    await page.evaluate(s.finish);
    await expect(page.locator(s.end[0])).toContainText(s.end[1], { timeout: 9000 });
    await shown(page);
    if (p === 'snooze') await page.click('#b'); // 「起床」之後才是「再睡一次」
    await page.click(s.again); await gone(page);
    await page.waitForTimeout(p === 'tape' ? 2500 : 300);
    await page.evaluate(s.finish);
    await expect(page.locator(s.end[0])).toContainText(s.end[1], { timeout: 9000 });
    await page.waitForTimeout(1500); await gone(page);
    expect(await page.evaluate(() => window.__flips)).toBe(3);
    expect(errors).toEqual([]);
  });

  test(`${p}：開頭和結束點一下就換語言，字全部換掉、沒有重新載入，下一局結束還會再出現`, async ({ page }) => {
    const errors = await open(page, `/${p}/?lang=en`);
    await key(page).click();
    await expect(page.locator(s.start[0])).toContainText(s.start[2]);
    await key(page).click();
    await expect(page.locator(s.start[0])).toContainText(s.start[1]);
    await touch(page); await page.evaluate(s.finish);
    await expect(page.locator(s.end[0])).toContainText(s.end[1], { timeout: 9000 });
    await shown(page); await page.waitForTimeout(800);
    await expect(page.locator(s.again)).toHaveText(s.btn[0]);
    await key(page).click();
    await expect(page.locator(s.end[0])).toContainText(s.end[2]);
    await expect(page.locator(s.again)).toHaveText(s.btn[1]);
    // 畫面上看得到的字不能還留著英文
    expect(await page.evaluate(() => { const o = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, e = n.parentElement; if (!e.closest('script,style,#lg') && e.checkVisibility({ opacityProperty: true }) && /[a-z]{3}/i.test(n.data)) o.push(n.data); } return o; })).toEqual([]);
    expect(await page.evaluate(() => [window.__same, document.documentElement.lang, JSON.parse(localStorage.getItem('ohl_lang'))])).toEqual([1, 'zh-Hant', 'zh']);
    if (p === 'snooze') await page.click('#b');
    await page.click(s.again); await gone(page).catch(() => {}); await touch(page); await gone(page);
    await page.waitForTimeout(p === 'tape' ? 2500 : 300);
    await page.evaluate(s.finish);
    await expect(page.locator(s.end[0])).toContainText(s.end[2], { timeout: 9000 });
    await shown(page);
    expect(errors).toEqual([]);
  });
}

test('greenman：鍵一直在；他正在做的動作換了語言還是同一個動作', async ({ page }) => {
  const errors = await open(page, '/greenman/?lang=en');
  await watch(page);
  await expect(page.locator('#cap')).toContainText('Tap him');
  await page.mouse.click(195, 450); await page.waitForTimeout(200);
  const [act, en] = await page.evaluate(() => [act, T.acts[act]]);
  await expect(page.locator('#cap')).toHaveText(en);
  await key(page).click();
  expect(await page.evaluate(() => act)).toBe(act);
  await expect(page.locator('#cap')).toHaveText(await page.evaluate(() => T.acts[act]));
  await expect(page.locator('#cap')).not.toHaveText(en);
  await page.evaluate(() => { sec = 1; secT = .99; });
  await expect(page.locator('#cap')).toContainText('紅燈');
  await key(page).click();
  await expect(page.locator('#cap')).toContainText('Red.');
  expect(await page.evaluate(() => [window.__flips, window.__same])).toEqual([0, 1]);
  expect(errors).toEqual([]);
});

test('rehearse：練到一半、練完都能換語言，停的時間和位置留著', async ({ page }) => {
  const errors = await open(page, '/rehearse/?lang=en');
  await watch(page);
  await expect(page.locator('#h')).toHaveText('Point while you talk');
  await page.click('#st');
  await expect(page.locator('#now')).toContainText('Today, a case');
  await page.waitForTimeout(3500); await page.mouse.click(300, 650); // 第一句停最久
  await expect(page.locator('#now')).toContainText('The victim');
  await key(page).click();
  await expect(page.locator('#now')).toHaveText('被害人，杯子。');
  await expect(page.locator('#qt')).toHaveText('結束');
  for (let i = 0; i < 3; i++) { await page.waitForTimeout(400); await page.mouse.click(300, 650); }
  for (let i = 0; i < 40 && await page.locator('#pr.on').count(); i++) { await page.mouse.click(300, 650); await page.waitForTimeout(30); }
  await expect(page.locator('#re')).toContainText('練完了');
  await expect(page.locator('#re')).toContainText('今天要講');
  await key(page).click();
  await expect(page.locator('#re')).toContainText('Where you stayed longest');
  await expect(page.locator('#re')).toContainText('Today, a case');
  await expect(page.locator('#st')).toHaveText('Again');
  expect(await page.evaluate(() => [window.__flips, window.__same])).toEqual([0, 1]);
  expect(errors).toEqual([]);
});

test('rehearse：自己改過的稿、點過的位置，換語言不會被示範蓋掉', async ({ page }) => {
  await open(page, '/rehearse/?lang=en');
  await page.click('#ed'); await page.fill('#tx', 'My own line');
  await key(page).click();
  await expect(page.locator('#tx')).toHaveValue('My own line');
  await expect(page.locator('#ed')).toHaveText('改好了');
  await page.click('#ed');
  await expect(page.locator('#ls')).toContainText('My own line');
  await key(page).click();
  await expect(page.locator('#ls')).toContainText('My own line');
  await open(page, '/rehearse/?lang=en');
  await page.locator('#im').click({ position: { x: 40, y: 40 } });
  const pin = await page.evaluate(() => deck[0].s[0].p);
  await key(page).click();
  expect(await page.evaluate(() => deck[0].s[0].p)).toEqual(pin);
});

// 鍵不能壓到字，也不能搶走按鈕的觸控範圍；按鈕不能超出螢幕
const hit = page => page.evaluate(() => {
  const k = document.querySelector('#lg svg').getBoundingClientRect(), t = document.querySelector('#lg .k').getBoundingClientRect(), out = [];
  const cross = (a, b) => a.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  if (t.width < 44 || t.height < 44 || t.left > 20 || innerHeight - t.bottom > 20 || document.querySelector('#lg').textContent) out.push('鍵的大小、位置或內容不對');
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode, e = n.parentElement; if (!n.data.trim() || e.closest('#lg,script,style,#app') || !e.checkVisibility()) continue; const r = document.createRange(); r.selectNodeContents(n); for (const a of r.getClientRects()) if (cross(a, k)) out.push(n.data); }
  for (const e of document.querySelectorAll('button')) { const r = e.getBoundingClientRect(); if (!e.closest('#lg,#app') && r.width && e.checkVisibility() && (cross(r, t) || r.left < 0 || r.right > innerWidth)) out.push('按鈕：' + e.textContent); }
  return out;
});
for (const p of [...Object.keys(SHORT), 'greenman', 'rehearse']) test(`${p}：鍵在左下角、按得到，不壓字、不搶按鈕`, async ({ page }) => {
  for (const [width, height] of [[320, 568], [390, 844]]) for (const lang of ['zh', 'en']) {
    await page.setViewportSize({ width, height });
    await open(page, `/${p}/?lang=${lang}`);
    const at = `${lang} @${width}`;
    expect(await hit(page), `開頭 ${at}`).toEqual([]);
    if (SHORT[p]) { await page.evaluate(SHORT[p].finish); await shown(page); await expect(page.locator(SHORT[p].end[0])).toContainText(SHORT[p].end[lang === 'zh' ? 2 : 1], { timeout: 9000 }); await page.waitForTimeout(400); expect(await hit(page), `結束 ${at}`).toEqual([]); }
    if (p === 'greenman') for (const a of await page.evaluate(() => [...Object.values(T.acts), ...T.no, ...T.caught, T.red, T.away, T.back, T.sec])) { await page.evaluate(s => cap(() => [s]), a); expect(await hit(page), `${a} ${at}`).toEqual([]); }
    if (p === 'rehearse') { await page.click('#st'); for (const a of await page.evaluate(() => [T.tap, T.nomic, ...T.ev])) { await page.evaluate(s => { $('#au').textContent = s; }, a); expect(await hit(page), `${a} ${at}`).toEqual([]); } }
  }
});

test('從首頁選的語言，每一頁都照用', async ({ page }) => {
  await open(page, '/tape/');
  await page.evaluate(() => localStorage.setItem('ohl_lang', JSON.stringify('en')));
  for (const [p, s] of Object.entries(SHORT)) { await open(page, `/${p}/`); await expect(page.locator(s.start[0])).toContainText(s.start[1]); }
  await open(page, '/greenman/'); await expect(page.locator('#cap')).toContainText('Tap him');
  await open(page, '/rehearse/'); await expect(page.locator('#h')).toHaveText('Point while you talk');
});
