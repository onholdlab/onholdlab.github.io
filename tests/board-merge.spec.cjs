// 規格（OHL1224-R1 Q2）：排行榜兩邊合讀——同分先到先排；有一邊讀不到時照樣顯示另一邊，並說明。
const { test, expect } = require('@playwright/test');
const run = async (page, newDown) => {
  await page.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
  await page.goto('/crossroad/survive/'); await page.waitForFunction(() => window.CR && CR.board);
  await page.route(/supabase\.co/, r => r.fulfill({ json: [{ name: '早', score: 5, device: 'a', created_at: '2026-01-01T00:00:00Z' }] }));
  await page.route(/ohl-api/, r => newDown ? r.abort() : r.fulfill({ json: [{ name: '晚', score: 5, device: 'b' }] }));
  return page.evaluate(async () => { const res = await CR.board.load('survive'), ol = document.createElement('ol'); CR.board.render(ol, res, String); return { names: res.rows.map(x => x.name), text: ol.textContent }; });
};
test('同分：先到的排前面', async ({ page }) => { expect((await run(page, false)).names).toEqual(['早', '晚']); });
test('一邊讀不到：另一邊照樣顯示，畫面有說', async ({ page }) => { const r = await run(page, true); expect(r.names).toEqual(['早']); expect(r.text).toMatch(/有一部分成績暫時讀不到/); });
