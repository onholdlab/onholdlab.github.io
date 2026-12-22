// 規格（2026-12-23）：
// 1. 排行榜會公開裝置代碼，所以 8 棒接力認人用的代碼不能跟排行榜共用；已經公開過的舊代碼，接力不能再用。
// 2. 沒上過排行榜的接力玩家沿用舊代碼，畫到一半的棒不會掉；上過排行榜的人，排行榜仍認得自己的舊成績。
// 3. 排練頁開 PDF 時關掉 isEvalSupported（CVE-2024-4367）。
const { test, expect } = require('@playwright/test');
const OLD = 'old-shared-device-0001';
const seed = (page, o) => page.addInitScript(o => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; for (const k in o) localStorage.setItem(k, o[k]); } }, o);
const quiet = page => page.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
async function relayId(page) {
  let id = null;
  await page.route(/supabase\.co/, r => {
    const b = r.request().postDataJSON() || {};
    if (b.p_device) id = b.p_device;
    return r.fulfill({ json: { same: true } });
  });
  await page.goto('/relay-ai-guess/');
  await expect.poll(() => id).toBeTruthy();
  return id;
}
async function boardId(page) {
  await page.goto('/crossroad/survive/');
  await page.waitForFunction(() => window.CR && CR.board);
  let id = null;
  await page.route(/supabase\.co|ohl-api/, r => {
    if (r.request().method() === 'POST') id = (r.request().postDataJSON() || {}).device;
    return r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, json: [] });
  });
  // 跟真的一局一樣：先記個人最佳，再送成績
  await page.evaluate(() => { localStorage.setItem('scramble-best', '12'); return CR.board.submit('survive', 'A', 12); });
  await expect.poll(() => id).toBeTruthy();
  return id;
}

test('新玩家：排行榜和接力的代碼不同，重開後各自不變', async ({ page }) => {
  await quiet(page);
  const b = await boardId(page), r = await relayId(page);
  expect(r).not.toBe(b);
  expect(await relayId(page)).toBe(r);
  expect(await boardId(page)).toBe(b);
});
test('只玩過接力：接力沿用舊代碼，之後玩十字路口也不會把它公開', async ({ page }) => {
  await quiet(page); await seed(page, { 'ohl-device': OLD });
  expect(await boardId(page)).not.toBe(OLD);
  expect(await relayId(page)).toBe(OLD);
});
test('上過排行榜：排行榜沿用舊代碼，接力換新的（先開接力）', async ({ page }) => {
  await quiet(page); await seed(page, { 'ohl-device': OLD, 'scramble-best': '9' });
  expect(await relayId(page)).not.toBe(OLD);
  expect(await boardId(page)).toBe(OLD);
});
test('上過排行榜：排行榜沿用舊代碼，接力換新的（先開十字路口）', async ({ page }) => {
  await quiet(page); await seed(page, { 'ohl-device': OLD, 'bump-best': '9' });
  expect(await boardId(page)).toBe(OLD);
  expect(await relayId(page)).not.toBe(OLD);
});
test('排練頁：開 PDF 時關掉 isEvalSupported', async ({ page }) => {
  await quiet(page);
  await page.route(/pdf\.min\.js/, r => r.fulfill({ contentType: 'text/javascript', body: 'window.pdfjsLib={GlobalWorkerOptions:{},getDocument:o=>{window.__opt=o.isEvalSupported;return{promise:Promise.reject(new Error("stub"))}}}' }));
  await page.goto('/rehearse/');
  await page.setInputFiles('#fi', { name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
  await expect.poll(() => page.evaluate(() => '__opt' in window)).toBe(true);
  expect(await page.evaluate(() => window.__opt)).toBe(false);
});
