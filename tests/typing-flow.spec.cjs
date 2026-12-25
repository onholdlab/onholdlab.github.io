// 規格（onholdlab 本人 2026-12-25 18:21）：從頭到尾畫面要連貫，不能一張一張跳出來再切回全黑；整個螢幕的亮度和顏色一直在流。
// 分支：中間接過他哪幾句會改變他最後說的話；結局看得到全部刪掉的句子，能從任何一段重來；聊天列表記得這次的最後一句。
const { test, expect } = require('@playwright/test');
// 走結局的幾條不畫圖（沒有 WebGL 的手機也要走得到），省時間；連貫那條才真的畫
const open = async (page, q = '?lang=zh', flat) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message)); await page.route(/goatcounter|zgo\.at/, r => r.abort());
  if (flat) await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return k === 'webgl2' ? null : g.call(this, k, ...a); }; });
  await page.addInitScript(() => { let now = 0, q = [], id = 0, tm = []; performance.now = () => now; window.requestAnimationFrame = f => { q.push(f); return ++id; }; window.setTimeout = (f, ms = 0, ...a) => { tm.push({ t: now + ms, f, a, id: ++id }); return id; }; window.clearTimeout = i => { tm = tm.filter(x => x.id !== i); };
    window.__step = (ms, h = 50) => { const e = now + ms; while (now < e) { now += h; tm.sort((a, b) => a.t - b.t); while (tm.length && tm[0].t <= now) { const x = tm.shift(); x.f(...x.a); } const r = q; q = []; r.forEach(f => f(now)); } }; });
  await page.goto('/typing/' + q); return errors;
};
const play = async (page, want, talk) => { for (let i = 0; i < 900; i++) {
  if (await page.evaluate(([want, talk]) => { __step(500); const s = $('#say'), b = s.querySelector('button'); if (phase === 'end') return $('#fin').classList.contains('on') && s.classList.contains('on');
    if (!me && b && (s.classList.contains('now') ? ct_ && want.includes(ct_.g) : s.classList.contains('on') && (phase === 'said' || wt && talk))) begin(b, b._s, 0, 0); return false; }, [want, talk])) return;
} throw new Error('沒有走到結局'); };

for (const [name, want, talk, title, last] of [['接到「那天我話講太重」和「不要搬」', [13, 21], true, '那三個字，他傳出去了', '不要搬'], ['說了還有兩箱', [4], true, '他現在要過來', '還有兩箱對不對，我現在過去'], ['只聊到幾點的車', [3], true, '他說出來了', '八點對不對，我去送你'], ['從頭到尾沒接', [], false, '他還是沒傳出去', '你是不是都看到了'], ['接過但最後沒開口', [0], false, '最後那句，誰都沒講', '一路順風']])
  test(`${name}：結局是「${title}」，聊天列表記得「${last}」`, async ({ page }) => {
    test.setTimeout(240000); const errors = await open(page, '?lang=zh', true); await play(page, want, talk);
    await expect(page.locator('#fin h1')).toHaveText(title);
    expect(JSON.parse(await page.evaluate(() => localStorage.ohl_typing_last)).zh).toBe(last);
    if (want[0] === 13) {
      await page.evaluate(() => { [...$('#say').children].find(b => b.textContent === '他刪掉的話').click(); });
      await expect(page.locator('#map .d')).toHaveCount(23); await expect(page.locator('#map .d.c')).toHaveText(['那天我話講太重', '不要搬']);
      await page.evaluate(() => { document.querySelector('#map [data-r="2"]').click(); __step(2500); });
      expect(await page.evaluate(() => [round, phase, said.join()])).toEqual([2, 'type', '']); await expect(page.locator('#fin')).not.toHaveClass(/on/);
      await expect(page.locator('#old')).toContainText('去啊，又不關我的事');
    }
    expect(errors).toEqual([]);
  });

test('連貫：光一直在動、不會整個螢幕突然跳亮或全黑（「算了」他按掉手機那一下除外）', async ({ page }) => {
  test.setTimeout(240000); await open(page); await page.evaluate(() => __step(6000));
  test.skip(!await page.evaluate(() => ok), '這台機器沒有 WebGL2');
  const v = await page.evaluate(async () => {
    const S = [], px = new Uint8Array(LT.w * LT.h * 4), read = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, LT.out[0].f); gl.readPixels(0, 0, LT.w, LT.h, gl.RGBA, gl.UNSIGNED_BYTE, px); const g = new Float32Array(26 * 40), n = new Float32Array(26 * 40); for (let y = 0; y < LT.h; y += 2) for (let x = 0; x < LT.w; x += 2) { const k = (y * 40 / LT.h | 0) * 26 + (x * 26 / LT.w | 0); g[k] += px[(y * LT.w + x) * 4]; n[k]++; } return g.map((q, i) => q / n[i]); };
    let p = read(); for (let i = 0; i < 420 && round < 2; i++) { __step(200, 33.4); const b = $('#say.on button'); if (phase === 'said' && b && !me) begin(b, b._s, 0, 0); const c = read(); let d = 0, m = 0; for (let k = 0; k < c.length; k++) { d += Math.abs(c[k] - p[k]); m += c[k]; } S.push([d / c.length, m / c.length]); p = c; if (i % 20 === 0) await new Promise(r => Promise.resolve().then(r)); }
    return { still: S.filter(s => s[0] < .15).length / S.length, dark: S.filter(s => s[1] < 1.2).length / S.length, jump: S.filter(s => s[0] > 26).length };
  });
  expect(v.still).toBeLessThan(.05); expect(v.dark).toBeLessThan(.05); expect(v.jump).toBeLessThanOrEqual(2);
});

test('開場先看得到 9/14 那幾句；他開始打字，舊的往上捲走，今晚從最上面開始', async ({ page }) => {
  await open(page, '?lang=zh', true);
  await expect(page.locator('#old .py').first()).toBeInViewport();
  await page.evaluate(() => { for (let i = 0; i < 40 && phase !== 'type'; i++) __step(500); });
  await expect(page.locator('#old .py').first()).not.toBeInViewport();
  await expect.poll(() => page.evaluate(() => document.querySelector('#log .m').getBoundingClientRect().top)).toBeLessThan(120);
});
