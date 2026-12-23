// 規格（2026-12-23，使用者 06:27：點他的點等於兩邊都是玩家在操控，不像跟另一個人對話）：
// 他自己打、自己停、自己刪；你只管你自己的話——按住才打得出來，放開就刪掉；對話從上往下排，之前的訊息都留著。
const { test, expect } = require('@playwright/test');

async function open(page, q = '?lang=zh') {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/goatcounter|zgo\.at/, r => r.abort());
  await page.addInitScript(() => {
    let now = 1000, q = [], raf = [], id = 1;
    performance.now = () => now;
    window.setTimeout = (f, ms = 0) => { q.push([now + ms, f, id]); return id++; };
    window.clearTimeout = i => { q = q.filter(e => e[2] !== i); };
    window.requestAnimationFrame = f => { raf.push(f); return 1; };
    window.__step = sec => {
      for (let i = 0; i < Math.round(sec * 30); i++) {
        now += 1000 / 30;
        const due = q.filter(e => e[0] <= now); q = q.filter(e => e[0] > now);
        for (const e of due) e[1]();
        const r = raf; raf = []; for (const f of r) f(now);
      }
    };
  });
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/typing/' + q);
  await page.evaluate(() => { __step(4.5); });
  return errors;
}
const step = (page, s) => page.evaluate(s => { __step(s); }, s);
const log = page => page.evaluate(() => [...document.querySelectorAll('#log p')].map(p => p.className.split(' ')[0] + ' ' + p.textContent));
const until = (page, cond, max = 60) => page.evaluate(([c, m]) => { const f = new Function('return ' + c); for (let i = 0; i < m * 5 && !f(); i++) __step(.2); return f(); }, [cond, max]);
const mid = page => page.evaluate(() => { const r = document.querySelector('#say button').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });

test('他自己打字：什麼都不按，他也會一句一句打出來、刪掉，最後傳一句別的', async ({ page }) => {
  test.setTimeout(90000);
  const errors = await open(page);
  expect(await until(page, 'got.length===1&&document.querySelector("#log .d")')).toBeTruthy();
  expect(await until(page, 'got.length===3&&!fly.length')).toBeTruthy();
  expect(await until(page, 'phase==="said"')).toBeTruthy();
  const l = await log(page);
  expect(l).toEqual(['m 在嗎', 'm 我明天要搬走了', 'y 喔，這麼突然']);
  expect(errors).toEqual([]);
});

test('點他的三顆點沒有用：他還沒打，點了也不會開始', async ({ page }) => {
  await open(page);
  const [x, y] = await page.evaluate(() => IND());
  await page.mouse.click(x + 15, y);
  await step(page, .6);
  expect(await page.evaluate(() => [got.length, fly.length])).toEqual([0, 0]);
});

test('按住才打得出自己的話；沒打完就放開會刪掉，而且他看得到，會問一句', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { tt = 99; }); await step(page, 1.7);
  const n = (await log(page)).length, [x, y] = await mid(page);
  await page.mouse.move(x, y); await page.mouse.down(); await step(page, .4);
  const typed = await page.evaluate(() => document.querySelector('#say .cur b').textContent);
  expect(typed.length).toBeGreaterThan(0);
  expect('對，早上的車'.startsWith(typed)).toBe(true);
  await page.mouse.up(); await step(page, .6);
  expect(await page.evaluate(() => [me, document.querySelectorAll('#say.on button').length])).toEqual([null, 2]);
  expect((await log(page)).length).toBe(n);
  await step(page, 1.4);
  expect((await log(page)).at(-1)).toBe('y ？');
  await page.mouse.down(); await step(page, 1.2); await page.mouse.up();
  expect((await log(page)).at(-1)).toBe('m 對，早上的車');
});

test('催他：他馬上停手，剩下的不打了，傳出來的話缺字', async ({ page }) => {
  test.setTimeout(60000);
  await open(page);
  expect(await until(page, 'document.querySelector("#ask.on")')).toBeTruthy();
  await page.click('#ask');
  expect((await log(page)).filter(s => s.startsWith('m '))).toEqual(['m 在嗎', 'm 我明天要搬走了', 'm ？']);
  expect(await until(page, 'phase==="said"', 6)).toBeTruthy();
  expect(await page.evaluate(() => got.length)).toBe(1);
  expect((await log(page)).at(-1)).toMatch(/^y .*＿/);
});

test('你選哪一句，他先打的就是在回那一句，傳回來的話也不同', async ({ page }) => {
  test.setTimeout(120000);
  const go = async i => {
    await open(page);
    for (const k of [0, i]) { await page.evaluate(() => { tt = 99; }); await step(page, 1.7); await page.evaluate(k => document.querySelectorAll('#say button')[k].click(), k); await step(page, 3.4); }
    const first = await page.evaluate(() => dots[0].s);
    await page.evaluate(() => { tt = 99; }); await step(page, .3);
    return [first, (await log(page)).at(-1)];
  };
  expect(await go(0)).toEqual(['不好', 'y 還好，老樣子']);
  expect(await go(1)).toEqual(['書你留著', 'y 喔，先放你那邊吧']);
});

test('對話從上往下排，之前的都留著；滿了往上捲，手指可以拉回去看', async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 390, height: 780 });
  await open(page);
  for (let i = 0; i < 3; i++) { await page.evaluate(() => { tt = 99; }); await step(page, 1.7); await page.evaluate(() => document.querySelector('#say button').click()); await step(page, 3.4); }
  await page.evaluate(() => Promise.all(document.querySelector('#log').getAnimations({ subtree: true }).map(a => a.finished))); // 送出時的飛入動畫走真實時間
  const y = await page.evaluate(() => [...document.querySelectorAll('#log p:not(.d)')].map(p => p.getBoundingClientRect().top));
  expect(y.length).toBeGreaterThan(8);
  expect(y[0]).toBeLessThan(120);
  expect([...y].sort((a, b) => a - b)).toEqual(y);
  await page.setViewportSize({ width: 390, height: 420 }); await step(page, 1.5);
  const top = () => page.evaluate(() => document.querySelector('#log').scrollTop);
  const a = await top(); expect(a).toBeGreaterThan(40);
  await page.mouse.move(200, 150); await page.mouse.down(); await page.mouse.move(200, 300, { steps: 6 }); await step(page, .2); await page.mouse.up();
  expect(await top()).toBeLessThan(a - 30);
});

test('你先講，他打出來的字第一次沒有刪掉', async ({ page }) => {
  test.setTimeout(90000);
  await open(page);
  for (let i = 0; i < 4; i++) { await page.evaluate(() => { tt = 99; }); await step(page, 1.7); await page.evaluate(() => document.querySelector('#say button').click()); if (i < 3) await step(page, 4); }
  await page.evaluate(() => { got = [12, 13, 14, 15, 17, 8, 9].map(g => ({ g, r: 3, s: S.R.flatMap(r => r.d)[g] })); });
  expect(await until(page, 'document.querySelector("#say.on button")&&!me', 12)).toBeTruthy();
  const own = await page.evaluate(() => [...document.querySelectorAll('#say button')].map(b => b.textContent));
  for (const s of own) expect(['我也有錯', '那天我話講太重', '我有去過你家樓下', '你先講，我就會講', '你上次那句話我想了很久', '我也有東西沒還你']).toContain(s);
  await page.evaluate(() => document.querySelector('#say button').click());
  expect(await until(page, 'document.querySelector("#log").textContent.includes("我去送你")&&!document.querySelector("#log .d")', 15)).toBeTruthy();
  expect((await log(page)).slice(-2)).toEqual(['y 你怎麼知道', 'y 幾點的車，我去送你']);
});
