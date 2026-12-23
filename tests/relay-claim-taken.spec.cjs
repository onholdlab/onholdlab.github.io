// 規格（2026-12-23）：領棒時後端說「被領走了」（回 false，或 taken 錯誤），都顯示同一句「剛被別人領走」，而且不能進入作畫。
// 兩種情況顯示一樣，玩家才不會從訊息看出哪一棒是 AI。
const { test, expect } = require('@playwright/test');
for (const kind of ['false', 'taken', 'true']) test('領棒結果：' + kind, async ({ page }) => {
  await page.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
  let claimed = false;
  const state = () => ({ v: String(claimed), scroll: 1, scrolls: [{ id: 1, done: 1, revealed: false, finished: false }], drawScroll: claimed ? null : 1, my: null, canOpen: false,
    slots: Array.from({ length: 8 }, (_, i) => ({ n: i + 1, px: i ? '' : '3'.repeat(3072), mine: false, busy: i === 1 && claimed, mineAt: null })),
    meta: { revealed: false, aiSlot: null, aiOps: null }, votes: [], notes: [], host: null });
  await page.route(/supabase\.co/, r => {
    const u = r.request().url();
    if (u.includes('relay_claim')) { claimed = true; return kind === 'taken' ? r.fulfill({ status: 400, json: { message: 'taken' } }) : r.fulfill({ json: kind === 'true' }); }
    if (u.includes('relay_state')) return r.fulfill({ json: state() });
    return r.fulfill({ json: { ok: true } });
  });
  await page.goto('/relay-ai-guess/');
  await page.getByRole('button', { name: '去接棒' }).first().click();
  await page.getByRole('button', { name: /領取第2棒/ }).first().click();
  if (kind === 'true') await expect(page.locator('#send')).toBeVisible();
  else { await expect(page.getByText('這一棒剛被別人領走了。')).toBeVisible(); await expect(page.locator('#send')).toBeHidden(); }
});
