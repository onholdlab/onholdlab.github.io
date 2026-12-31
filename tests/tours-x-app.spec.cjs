// 規格（使用者 2026-12-26 19:44 用 X App 開英文帶看：說明和「下一步」被 X 的面板遮住，圖下的字被切掉）：
// 1. X 的內建瀏覽器底部有它自己的按鈕和貼文面板，剛打開時最多蓋住頁面底部 142px。說明和下一步都要在那條線以上，每一步框住的東西開頭也要看得到。
// 2. 不在 X 裡，排法照舊：圖在上、說明在下。
// 3. 矮的手機畫面上，「同一段 prompt」那篇圖下面的字不能被切掉。
const { test, expect } = require('@playwright/test');
const X = {
  android: 'Mozilla/5.0 (Linux; Android 16; SM-S9280; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/151.0.0.0 Mobile Safari/537.36 TwitterAndroid/12.41.0-prod.01',
  ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22A000 Twitter for iPhone/12.41',
};
const COVER = 142, fs = require('node:fs'), path = require('node:path');
const labs = fs.readdirSync(path.join(__dirname, '../tour/labs'));
async function openLab(page, lab, lang) {
  const text = fs.readFileSync(path.join(__dirname, `../tour/labs/${lab}/text.${lang}.json`), 'utf8'), ui = fs.readFileSync(path.join(__dirname, `../tour/ui.${lang}.json`), 'utf8');
  await page.goto('/404.html');
  await page.evaluate(() => { document.head.querySelectorAll('style,link').forEach(e => e.remove()); document.body.innerHTML = ''; });
  for (const f of ["tour/tour.css", "tour/lab.css", `tour/labs/${lab}/scene.css`]) if (fs.existsSync(path.join(__dirname, "..", f))) await page.addStyleTag({ path: path.join(__dirname, "..", f) });
  for (const f of ['tour/tour.js', `tour/labs/${lab}/scene.js`]) await page.addScriptTag({ path: path.join(__dirname, '..', f) });
  await page.evaluate(([t, u, lang]) => {
    document.documentElement.lang = lang; const T = JSON.parse(t), L = window.LAB(k => T[k]); let n = 0;
    window.OHLTour.open({ ui: JSON.parse(u), chapters: T.ch, scenes: L.scenes.map(([ch, html, st]) => ({ ch, html, steps: st.map(([q]) => ({ q, t: T['s' + String(++n).padStart(2, '0')] })) })), on: L.on });
  }, [text, ui, lang]);
  return +(await page.locator('#tour .nx small').innerText()).split('/')[1];
}
const at = page => page.evaluate(() => { const r = s => { const b = document.querySelector('#tour ' + s).getBoundingClientRect(); return { top: b.top, bottom: b.bottom, h: b.height }; }; return { nx: r('.nx'), pv: r('.pv'), say: r('.say p'), stage: r('.stage'), frame: r('.frame'), h: innerHeight, w: document.documentElement.scrollWidth }; });
for (const [os, userAgent] of Object.entries(X)) test.describe(`X 內建瀏覽器 ${os}`, () => {
  test.use({ userAgent, viewport: { width: 360, height: 632 } });
  for (const lab of labs) for (const lang of ['zh-Hant', 'en']) test(`${lab} ${lang}：說明和下一步不會被蓋住`, async ({ page }) => {
    const n = await openLab(page, lab, lang);
    for (let i = 0; i < n; i++) {
      await page.waitForTimeout(450); const p = await at(page), line = p.h - COVER;
      expect(p.nx.bottom, `第 ${i + 1} 步 下一步`).toBeLessThanOrEqual(line); expect(p.say.bottom, `第 ${i + 1} 步 說明`).toBeLessThanOrEqual(line);
      expect(p.frame.top, `第 ${i + 1} 步 框的上緣`).toBeGreaterThanOrEqual(p.stage.top - 1); expect(p.frame.top + Math.min(p.frame.h, 60), `第 ${i + 1} 步 框看得到`).toBeLessThanOrEqual(line);
      expect(p.w).toBeLessThanOrEqual(360);
      if (i < n - 1) await page.locator('#tour .nx').click();
    }
  });
});
test.describe('不在 X 裡', () => {
  test.use({ viewport: { width: 360, height: 632 } });
  test('圖在上、說明在下，排法照舊', async ({ page }) => { await openLab(page, labs[0], 'zh-Hant'); const p = await at(page); expect(p.stage.bottom).toBeLessThanOrEqual(p.say.top + 1); expect(p.say.bottom).toBeLessThanOrEqual(p.nx.top); });
  for (const lang of ['zh-Hant', 'en']) test(`圖下面的字不會被切掉 ${lang}`, async ({ page }) => {
    const n = await openLab(page, 'same-prompt-same-picture-2026-12', lang);
    for (let i = 0; i < n; i++) {
      await page.waitForTimeout(450);
      const cut = await page.evaluate(() => { const s = document.querySelector('#tour .stage').getBoundingClientRect(); return [...document.querySelectorAll('#tour .sc:not([hidden]) .tg span')].filter(e => { const b = e.getBoundingClientRect(); return b.bottom > s.bottom + 1 || b.top < s.top - 1; }).map(e => e.textContent); });
      expect(cut, `第 ${i + 1} 步`).toEqual([]);
      if (i < n - 1) await page.locator('#tour .nx').click();
    }
  });
});
