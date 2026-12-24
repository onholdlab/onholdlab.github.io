// 規格（2026-12-25）：8棒接力交棒時不能卡住、不能說錯話。假後端記得每一棒是誰的，照 relay.sql 的規則回答，不連正式站。
// 1. 8號沒畫成時，開著的網頁每 6 分鐘再提醒一次；每一卷沒畫完的都一樣提醒，看不出哪一棒是 AI。
// 2. 交稿存進去了、只是回應沒收到：當成交出，不能說「讓給別人」。
// 3. 別人開了新卷，重新整理後按鈕仍寫「繼續畫第N棒」，按了回到自己那一卷、那張草稿。
// 7. 交出後看得到「已交出第N棒」，草稿刪乾淨。
// 獨立審查後補的（2026-12-25）：
// A. 換到畫得比較少的那一卷，畫面照樣更新，不會停在「讀取中…」或按了沒反應；畫面更新出錯要留下紀錄。
// B. 閒置超過 24 小時但沒人接手，自己回來領就接著畫，草稿還在；沒人接手前不說讓給別人。
// C. 交稿等待中不能進試畫，交稿失敗後畫布和草稿原封不動。
// D. 同一人開兩個分頁，後畫的那頁先跟上比較新的草稿，不會蓋掉。
// E. 領棒的回應慢，畫布先開了：回應到的時候不能把已經畫的清掉。
// F. 交稿或讀狀態的請求一直沒有回應：交稿等 25 秒、讀狀態等 12 秒，就去查紀錄，不會永遠卡住。
// I. 別的分頁（例如還開著的舊版）把草稿換掉時，按復原回得到自己原本那張。
// J. 桌機捲下去再交出，「已交出第N棒」也要在畫面裡；別頁交出時，這頁正在看畫就不捲動。
// K. 等交稿時要說「交出中…」，復原也不會改到畫布。
// H. 揭曉後的重播要跟畫布上那一棒是同一張，對不上就不顯示重播，其他結果照常。
const { test, expect } = require('@playwright/test');
const PAGE = '/relay-ai-guess/';
const ME = 'device-me-0001', OTHER = 'device-other-01', MIN = 60e3;
const LOST = /超過24小時沒有落筆/, FAIL = /交出失敗/;

// legs：{ 卷: [第1棒, 第2棒…] }，每棒寫 [誰, 畫好了沒]；沒寫到的是空的
function backend(legs) {
  const scrolls = new Map(Object.entries(legs).map(([id, l]) => [+id, Array.from({ length: 8 }, (_, i) => ({ n: i + 1, device: l[i]?.[0] ?? null, px: l[i]?.[1] ? '3'.repeat(3072) : '', at: 1 }))]));
  const b = { scrolls, calls: [], nudges: [], dropSubmit: false, historyDown: false, down: false, hold: {}, hang: {} };
  const done = id => scrolls.get(id).filter(x => x.px).length;
  const take = (id, d) => { const s = scrolls.get(id); if (s.some(x => x.device === d && x.px)) return 0; const x = s.find(y => !y.px); return x && (!x.device || x.idle) ? x.n : 0; };
  const state = a => {
    const ids = [...scrolls.keys()], open = ids.filter(i => done(i) < 8);
    const my = ids.flatMap(id => scrolls.get(id).filter(x => x.device === a.p_device && !x.px && !x.idle).map(x => ({ scroll: id, n: x.n, at: x.at })))[0] || null;
    const free = open.find(i => take(i, a.p_device)) ?? null, sc = scrolls.has(a.p_scroll) ? a.p_scroll : my ? my.scroll : free ?? Math.max(...ids);
    const out = { scroll: sc, scrolls: ids.map(id => ({ id, done: done(id), revealed: false, finished: done(id) === 8 })), drawScroll: free, my, canOpen: false,
      slots: scrolls.get(sc).map(x => ({ n: x.n, px: x.px, mine: x.device === a.p_device, busy: !x.px && !!x.device && !x.idle, mineAt: x.device === a.p_device ? x.at : null })),
      meta: { revealed: false, aiSlot: null, aiOps: null }, votes: [], notes: [], host: null };
    Object.assign(out, b.extra);
    const v = JSON.stringify([sc, [...scrolls]]).replace(/(3{9,}|0{9,})/g, m => m[0] + m.length);
    return a.p_v === v ? { same: true, v } : { v, ...out };
  };
  b.route = async r => {
    if (b.down) return r.abort();
    const u = r.request().url(), a = r.request().postDataJSON() || {}, bad = m => r.fulfill({ status: 400, json: { message: m } });
    if (u.includes('/functions/v1/relay-ai-draw')) { b.nudges.push(a); return r.fulfill({ json: { ok: true } }); }
    const fn = u.split('/rpc/')[1]; b.calls.push([fn, a]);
    if (b.hang[fn] === 'before') return;
    if (fn === 'relay_state') return b.historyDown && a.p_v === undefined ? r.abort() : r.fulfill({ json: state(a) });
    const x = scrolls.get(a.p_scroll)?.[a.p_n - 1];
    if (fn === 'relay_claim') { if (x.device !== a.p_device && take(a.p_scroll, a.p_device) !== a.p_n) return bad('taken'); if (x.device !== a.p_device) { x.device = a.p_device; x.at = 2; } await b.hold[fn]; return r.fulfill({ json: true }); }
    if (fn === 'relay_beat') { if (x && x.device === a.p_device && !x.px) x.idle = false; return r.fulfill({ json: null }); }
    if (fn === 'relay_submit') {
      if (b.hold[fn]) { await b.hold[fn]; return r.abort('connectionreset'); }
      if (!x || x.device !== a.p_device || x.px) return bad('lost');
      x.px = a.p_px; if (b.dropSubmit) { b.down = b.dropSubmit === 'offline'; return r.abort('connectionreset'); } if (b.hang[fn]) return; return r.fulfill({ json: true });
    }
    return r.fulfill({ json: null });
  };
  b.count = fn => b.calls.filter(c => c[0] === fn).length;
  return b;
}
async function open(page, b, clock) {
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) (b.errors ||= []).push(m.text()); });
  await page.addInitScript(d => localStorage.setItem('relay-device', d), ME);
  await page.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
  await page.route(/supabase\.co/, b.route);
  if (clock) await page.clock.install({ time: new Date('2026-12-25T00:00:00Z') });
  await page.goto(PAGE);
  await expect(page.locator('#goB')).toBeVisible();
}
const drafts = page => page.evaluate(() => Object.keys(localStorage).filter(k => /^rl\d/.test(k)));
const dot = async (page, x = .5, y = .5) => { const cv = page.locator('#cv'); await expect(cv).toBeVisible(); const r = await cv.boundingBox(); await cv.click({ position: { x: r.width * x, y: r.height * y }, force: true }); };
const inked = px => [...px].filter(c => c !== '0').length;
const draftOf = (page, sc, n) => page.evaluate(k => localStorage.getItem(k) || '', 'rl' + sc + '_' + n + ME);
const polled = async (page, b) => { const n = b.count('relay_state'); await expect.poll(() => b.count('relay_state'), { timeout: 15000 }).toBeGreaterThan(n); await page.waitForTimeout(150); };

test('1 沒畫完就每 6 分鐘再提醒一次，資料沒變也一樣', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1], ['ORG', 0]] });
  await open(page, b, true);
  await expect.poll(() => b.nudges.length, { timeout: 15000 }).toBe(1);
  for (let i = 0; i < 5; i++) { await page.clock.fastForward(MIN); await polled(page, b); }
  expect(b.nudges.length, '鎖還沒過期前不重複提醒').toBe(1);
  await page.clock.fastForward(MIN + 6e3); await expect.poll(() => b.nudges.length, { timeout: 15000 }).toBe(2);
  await page.clock.fastForward(6 * MIN + 6e3); await expect.poll(() => b.nudges.length, { timeout: 15000 }).toBe(3);
  for (const x of b.nudges) expect(x, '提醒只帶卷號').toEqual({ scroll: 1 });
});
test('1 每一卷沒畫完的都提醒；畫完的、還沒開始的不用', async ({ page }) => {
  const b = backend({ 1: Array(8).fill([OTHER, 1]), 2: [[OTHER, 1], [OTHER, 1], ['ORG', 0]], 3: [[OTHER, 1], [OTHER, 0]], 4: [] });
  await open(page, b, true);
  await expect.poll(() => b.nudges.map(x => x.scroll).sort(), { timeout: 15000 }).toEqual([2, 3]);
  await page.clock.fastForward(6 * MIN + 6e3);
  await expect.poll(() => b.nudges.map(x => x.scroll).sort(), { timeout: 15000 }).toEqual([2, 2, 3, 3]);
});

test('2 交稿存進去了但回應斷掉：顯示已交出，只寫一次', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] }); b.dropSubmit = true;
  await open(page, b);
  await page.locator('#goB').click(); await dot(page);
  await page.locator('#send').click();
  await expect(page.locator('#msg')).toHaveText('已交出第2棒。');
  await polled(page, b); await polled(page, b);
  await expect(page.locator('#msg')).toHaveText('已交出第2棒。');
  expect(b.count('relay_submit')).toBe(1); expect(await drafts(page)).toEqual([]);
  expect(b.nudges.length, '交出後照樣提醒下一棒').toBeGreaterThan(1);
});
test('2 存進去後整個斷線：草稿先留著，連上再查，不說讓給別人', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] }); b.dropSubmit = 'offline'; b.historyDown = true;
  const seen = []; await page.exposeFunction('seen', t => seen.push(t));
  await open(page, b);
  await page.evaluate(() => new MutationObserver(() => window.seen(document.querySelector('#msg').textContent)).observe(document.querySelector('#msg'), { childList: true, characterData: true, subtree: true }));
  await page.locator('#goB').click(); await dot(page);
  await page.locator('#send').click();
  await expect(page.locator('#msg')).toHaveText(FAIL);
  await page.waitForTimeout(6000);
  expect(await drafts(page), '還沒確定前草稿留著').toHaveLength(1);
  b.down = false; await polled(page, b); await polled(page, b);
  b.historyDown = false;
  await expect(page.locator('#msg')).toHaveText('已交出第2棒。', { timeout: 15000 });
  expect(seen.filter(t => LOST.test(t))).toEqual([]); expect(await drafts(page)).toEqual([]);
  expect(b.count('relay_submit')).toBe(1);
});
test('2 真的被別人接手：照樣說讓給別人', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] });
  await open(page, b);
  await page.locator('#goB').click(); await dot(page);
  b.scrolls.get(1)[1].device = OTHER;
  await expect(page.locator('#msg')).toHaveText(LOST, { timeout: 15000 });
  await expect(page.locator('#send')).toBeHidden();
});

test('3 別人開了新卷，重新整理後還是回得到自己那一棒', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] });
  await open(page, b);
  await page.locator('#goB').click(); await dot(page);
  const [key] = await drafts(page), draft = await page.evaluate(k => localStorage.getItem(k), key);
  expect(draft).toMatch(/[^0]/);
  b.scrolls.set(2, Array.from({ length: 8 }, (_, i) => ({ n: i + 1, device: null, px: '', at: 1 })));
  await page.reload();
  await expect(page.locator('#sNo')).toHaveText('第2卷');
  await expect(page.locator('#goB')).toHaveText('繼續畫第2棒');
  await page.locator('#goB').click();
  await expect(page.locator('#send')).toBeVisible();
  await expect(page.locator('#dHead .tm')).toHaveText('第2棒');
  await page.locator('#send').click();
  await expect(page.locator('#msg')).toHaveText('已交出第2棒。');
  expect(b.scrolls.get(1)[1].px, '草稿原封不動交到第1卷').toBe(draft);
  expect(b.count('relay_claim'), '不能去領新卷的棒').toBe(0);
  expect(await drafts(page)).toEqual([]);
});
test('3 沒有畫到一半的棒：按鈕還是「去接棒」', async ({ page }) => {
  await open(page, backend({ 1: [[OTHER, 1], [OTHER, 0]], 2: [] }));
  await expect(page.locator('#goB')).toHaveText('去接棒');
});

for (const width of [390, 1280]) test(`7 交出後看得到「已交出第N棒」，草稿刪乾淨 @${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  const b = backend({ 1: [[OTHER, 1]], 2: [[OTHER, 1], [OTHER, 0]] });
  await open(page, b);
  await page.locator('#goB').click();
  await page.locator('#drawScroll1').getByRole('button', { name: '接第2棒' }).click();
  await page.getByRole('button', { name: '領取第2棒' }).click();
  await dot(page); expect(await drafts(page)).toHaveLength(1);
  await page.locator('#send, #dHead .hb.on').filter({ visible: true }).first().click();
  await expect(page.locator('#msg')).toHaveText('已交出第2棒。');
  await polled(page, b); await polled(page, b);
  await expect(page.locator('#msg')).toHaveText('已交出第2棒。');
  await expect(page.locator('#msg')).toBeInViewport();
  expect(await drafts(page)).toEqual([]);
  expect(b.scrolls.get(1)[1].px).toHaveLength(3072); expect(b.count('relay_submit')).toBe(1);
});

test('A 從畫了 3 棒的新卷回到畫了 1 棒的舊卷：接得回去，不會停在讀取中', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]], 2: [[OTHER, 1], [OTHER, 1], [OTHER, 1]] });
  await open(page, b);
  await expect(page.locator('#sNo')).toHaveText('第2卷'); await expect(page.locator('#fin button')).toBeVisible();
  await page.locator('#goB').click();
  await expect(page.locator('#send')).toBeVisible(); await expect(page.locator('#dHead .tm')).toHaveText('第2棒');
  await dot(page); await page.locator('#send').click();
  await expect(page.locator('#msg')).toHaveText('已交出第2棒。'); expect(inked(b.scrolls.get(1)[1].px)).toBe(1);
  expect(b.errors || []).toEqual([]);
});
test('A 「接第N棒」選畫得比較少的那一卷也有反應；評分區還在', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1]], 2: [[OTHER, 1], [OTHER, 1], [OTHER, 1], [OTHER, 0]] });
  await open(page, b);
  await expect(page.locator('#fin button')).toBeVisible();
  await page.locator('#goB').click();
  await page.locator('#drawScroll1').getByRole('button', { name: '接第2棒' }).click();
  await expect(page.getByRole('button', { name: '領取第2棒' })).toBeVisible();
  await page.evaluate(() => document.querySelector('#tG').click());
  await expect(page.locator('#sNo')).toHaveText('第2卷'); await expect(page.locator('#fin button')).toBeVisible();
  expect(b.errors || []).toEqual([]);
});
test('A 畫面更新出錯：留下錯誤紀錄，不再默默吞掉', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1]] });
  await open(page, b);
  await page.evaluate(() => { document.querySelector('#segs').remove(); });
  b.scrolls.get(1)[1].device = OTHER;
  await expect.poll(() => (b.errors || []).length, { timeout: 15000 }).toBeGreaterThan(0);
});

test('B 閒置超過 24 小時、沒人接手：自己領回來，草稿還在', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] }); Object.assign(b.scrolls.get(1)[1], { idle: true, at: Date.now() - 30 * 60 * MIN });
  const old = '0'.repeat(1000) + '7'.repeat(40) + '0'.repeat(3072 - 1040);
  await page.addInitScript(([k, v]) => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem(k, v); } }, ['rl1_2' + ME, old]);
  await open(page, b);
  await page.locator('#goB').click(); await page.getByRole('button', { name: '領取第2棒' }).click();
  await expect(page.locator('#send')).toBeVisible(); await expect(page.locator('#msg')).toBeEmpty();
  await page.locator('#send').click(); await expect(page.locator('#msg')).toHaveText('已交出第2棒。');
  expect(b.scrolls.get(1)[1].px).toBe(old);
});
test('B 頁面開著閒置超過 24 小時：沒人接手就不說讓給別人，再畫一筆就續上', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] });
  await open(page, b); await page.locator('#goB').click(); await dot(page);
  Object.assign(b.scrolls.get(1)[1], { idle: true, at: Date.now() - 30 * 60 * MIN });
  await polled(page, b); await polled(page, b);
  await expect(page.locator('#msg')).toBeEmpty(); await expect(page.locator('#send')).toBeVisible();
  expect(b.scrolls.get(1)[1].idle, '沒落筆不能自動續').toBe(true);
  await dot(page, .7); await expect.poll(() => b.scrolls.get(1)[1].idle).toBe(false);
  expect(inked(await draftOf(page, 1, 2))).toBe(2);
});

test('C 交稿等待中按「試畫」再失敗：畫布和草稿原封不動，再交一次還是那張', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] }); let fail; b.hold.relay_submit = new Promise(ok => { fail = ok; });
  await open(page, b); await page.locator('#goB').click(); await dot(page); await dot(page, .7); await dot(page, .8);
  await page.locator('#send').click(); await expect.poll(() => b.count('relay_submit')).toBe(1);
  await page.locator('#tG').click();
  await page.locator('.cta').getByRole('button', { name: '試畫' }).click();
  fail(); b.hold = {};
  await expect(page.locator('#msg')).toHaveText(FAIL); await expect(page.locator('#send')).toBeVisible();
  if (await page.locator('#send').textContent() === '結束試畫') await page.locator('#send').click();
  await dot(page, .3); expect(inked(await draftOf(page, 1, 2))).toBe(4);
  await page.locator('#send').click(); await expect(page.locator('#msg')).toHaveText('已交出第2棒。');
  expect(inked(b.scrolls.get(1)[1].px)).toBe(4);
});

for (const quiet of [false, true]) test('D 兩個分頁：後畫的那頁不會蓋掉比較新的草稿' + (quiet ? '（分頁被凍結、沒收到通知）' : ''), async ({ page, context }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] }), two = await context.newPage();
  if (quiet) await two.addInitScript(() => { for (const t of ['storage', 'visibilitychange']) window.addEventListener(t, e => e.stopImmediatePropagation(), true); });
  await open(page, b); await page.locator('#goB').click(); await expect(page.locator('#send')).toBeVisible();
  await open(two, b); await two.locator('#goB').click(); await expect(two.locator('#send')).toBeVisible();
  await page.bringToFront(); for (const x of [.3, .4, .5]) await dot(page, x);
  expect(inked(await draftOf(page, 1, 2))).toBe(3);
  await two.bringToFront(); await dot(two, .8);
  expect(inked(await draftOf(two, 1, 2)), '三筆加一筆').toBe(4);
  await page.bringToFront(); await page.locator('#send').click();
  await expect(page.locator('#msg')).toHaveText('已交出第2棒。'); expect(inked(b.scrolls.get(1)[1].px)).toBe(4);
});
test('D 在空白的那頁直接按交出：交的是比較新的草稿', async ({ page, context }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] }), two = await context.newPage();
  await open(page, b); await page.locator('#goB').click(); await expect(page.locator('#send')).toBeVisible();
  await open(two, b); await two.locator('#goB').click(); await expect(two.locator('#send')).toBeVisible();
  await page.bringToFront(); await dot(page); await dot(page, .7);
  await two.bringToFront(); await two.locator('#send').click();
  await expect(two.locator('#msg')).toHaveText('已交出第2棒。'); expect(inked(b.scrolls.get(1)[1].px)).toBe(2);
});

test('E 瀏覽器不讓存草稿、領棒回應又慢：回應到了也不清掉已經畫的', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1]] }); let answer; b.hold.relay_claim = new Promise(ok => { answer = ok; });
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }));
  await open(page, b); await page.locator('#goB').click(); await page.getByRole('button', { name: '領取第2棒' }).click();
  await expect(page.locator('#send')).toBeVisible({ timeout: 15000 });
  for (const x of [.3, .5, .7]) await dot(page, x);
  answer(); await polled(page, b);
  await expect(page.locator('#msg')).toBeEmpty();
  await page.locator('#send').click(); await expect(page.locator('#msg')).toHaveText('已交出第2棒。');
  expect(inked(b.scrolls.get(1)[1].px)).toBe(3);
});

test('F 交稿存進去了但一直沒有回應：約 25 秒後顯示已交出', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] }); b.hang.relay_submit = 'after';
  await open(page, b); await page.locator('#goB').click(); await dot(page); await page.locator('#send').click();
  await expect(page.locator('#msg')).toHaveText('已交出第2棒。', { timeout: 30000 });
  expect(b.count('relay_submit')).toBe(1); expect(await drafts(page)).toEqual([]);
});
test('F 沒存進去也沒有回應：說交出失敗，再按一次就好', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] }); b.hang.relay_submit = 'before';
  await open(page, b); await page.locator('#goB').click(); await dot(page); await page.locator('#send').click();
  await expect(page.locator('#msg')).toHaveText(FAIL, { timeout: 30000 });
  b.hang = {}; await page.locator('#send').click(); await expect(page.locator('#msg')).toHaveText('已交出第2棒。');
  expect(inked(b.scrolls.get(1)[1].px)).toBe(1);
});
test('F 交稿成功、接著讀狀態卡住：照樣顯示已交出', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] });
  await open(page, b); await page.locator('#goB').click(); await dot(page);
  b.hang.relay_state = 'before'; await page.locator('#send').click();
  await expect(page.locator('#msg')).toHaveText('已交出第2棒。', { timeout: 14000 });
});

test('I 別的分頁把草稿換成比較空的，按復原回得到自己那張', async ({ page, context }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] }), old = await context.newPage();
  await open(page, b); await page.locator('#goB').click(); await dot(page, .3); await dot(page, .7);
  const mine = await draftOf(page, 1, 2); expect(inked(mine)).toBe(2);
  await old.route(/supabase\.co|goatcounter|gc\.zgo/, r => r.abort()); await old.goto(PAGE + 'js/strokes.js');
  await old.evaluate(k => localStorage.setItem(k, '7' + '0'.repeat(3071)), 'rl1_2' + ME);
  await page.bringToFront(); await expect.poll(() => page.evaluate(() => document.querySelector('#cv').getContext('2d') && localStorage.length)).toBeGreaterThan(0);
  await page.waitForTimeout(300); await page.keyboard.press('Control+z');
  await expect.poll(async () => await draftOf(page, 1, 2)).toBe(mine);
});
test('J 桌機捲下去再交出：訊息在畫面裡', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] });
  await open(page, b); await page.locator('#goB').click(); await dot(page); await page.evaluate(() => scrollTo(0, 9999));
  await page.locator('#send').click(); await expect(page.locator('#msg')).toHaveText('已交出第2棒。'); await expect(page.locator('#msg')).toBeInViewport();
});

test('J 別頁交出時，正在看畫的這頁不會被捲回頂端', async ({ page, context }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] }), two = await context.newPage();
  await open(page, b); await page.locator('#goB').click(); await dot(page);
  await two.setViewportSize({ width: 390, height: 500 }); await open(two, b); await expect.poll(() => two.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeGreaterThan(100);
  await two.evaluate(() => scrollTo(0, 100));
  await page.bringToFront(); await page.locator('#send').click(); await expect(page.locator('#msg')).toHaveText('已交出第2棒。');
  await two.bringToFront(); await polled(two, b); await polled(two, b);
  expect(await two.evaluate(() => scrollY)).toBeGreaterThan(50);
});
test('K 等交稿時說「交出中…」，按復原不會改到畫布', async ({ page }) => {
  const b = backend({ 1: [[OTHER, 1], [ME, 0]] }); let answer; b.hold.relay_submit = new Promise(ok => { answer = ok; });
  await open(page, b); await page.locator('#goB').click(); await dot(page, .3); await dot(page, .7);
  await page.locator('#send').click(); await expect(page.locator('#msg')).toHaveText('交出中…');
  await page.keyboard.press('Control+z'); expect(inked(await draftOf(page, 1, 2))).toBe(2);
  answer(); await expect(page.locator('#msg')).toHaveText(FAIL, { timeout: 15000 });
  expect(inked(await draftOf(page, 1, 2))).toBe(2); await page.keyboard.press('Control+z');
  await expect.poll(async () => inked(await draftOf(page, 1, 2))).toBe(1);
});

for (const [name, change] of [['同一張：可以重播', null], ['畫布上是主辦方傳的圖：不顯示重播', px => 'a'.repeat(3072)], ['只差一格也不顯示', px => (px[0] === '1' ? '2' : '1') + px.slice(1)]]) test('H 揭曉後重播，' + name, async ({ page }) => {
  const S = require(require('node:path').join(__dirname, '..', PAGE, 'js/strokes.js'));
  const ops = [{ tool: 'rect', color: 5, from: [0, 0], to: [47, 30], solid: true }, { tool: 'line', color: 12, size: 2, from: [3, 40], to: [40, 50] }, { tool: 'pen', color: 7, points: [[1, 1], [9, 60]] }];
  const b = backend({ 1: Array(8).fill([OTHER, 1]) }), px = S.render(S.clean(ops)); b.scrolls.get(1)[2].px = change ? change(px) : px;
  b.extra = { scrolls: [{ id: 1, done: 8, revealed: true, finished: true }], meta: { revealed: true, aiSlot: 3, aiOps: ops },
    votes: [{ r: Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map(n => [n, 3])), g: 3, c: 2, pre: 3, ar: false, rr: 4, post: 4, me: true }] };
  await open(page, b);
  await expect(page.locator('#fin')).toContainText('揭曉：第3棒是AI畫手「8號」畫的'); await expect(page.locator('#fin')).toContainText('AI那棒平均3.0分');
  await expect(page.getByRole('button', { name: /看8號怎麼畫/ })).toHaveCount(change ? 0 : 1); await expect(page.locator('#fin canvas')).toHaveCount(change ? 0 : 1);
});
