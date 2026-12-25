import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 規格（2026-12-25 20:16，onholdlab 本人）：這一區叫「開發資訊」；每則標題寫成「作品名 V1 公開」；不要每則都用紅字開頭、全部混在一起。
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const { updates } = JSON.parse(read('devlog/updates.json'));
// 敲的 V1～V5 在 /strike/，貼文也這樣講過，所以這裡從 V6 開始
const FROM = { 'ring-page': 6 };

test('每個作品的版本號照日期往上加一，不跳號', () => {
  for (const w of new Set(updates.map(u => u.work))) {
    const vs = updates.filter(u => u.work === w).sort((a, b) => a.date.localeCompare(b.date)).map(u => u.v);
    assert.deepEqual(vs, vs.map((_, i) => (FROM[w] || 1) + i), w);
  }
});

test('標題是「作品名 V 幾 公開／更新」，自成一行，說明另起一段', () => {
  const zh = read('devlog/index.html'), en = read('devlog/en/index.html');
  assert.match(zh, /<h4><a href="\/wish-lamp\/">許願神燈 V1 公開<\/a><\/h4>/);
  assert.match(zh, /<h4><a href="\/wish-lamp\/">許願神燈 V2 更新<\/a><\/h4>/);
  assert.match(en, /<h4><a href="\/wish-lamp\/\?lang=en">Wish Lamp V1 released<\/a><\/h4>/);
  for (const h of [zh, en]) assert.equal((h.match(/class="up"/g)).length, updates.length);
});

test('區名是開發資訊；標題和篩選不用紅字', () => {
  const zh = read('devlog/index.html');
  assert.match(zh, /<h2 class="part">開發資訊<\/h2>/);
  assert.match(read('index.html'), /開發資訊/);
  for (const p of ['devlog/index.html', 'devlog/en/index.html'])
    for (const r of read(p).match(/<style>[\s\S]*<\/style>/)[0].split('\n').filter(l => /\.up|\.pick|\.jump/.test(l) && !/hover|focus/.test(l)))
      assert.doesNotMatch(r, /--accent/, `${p}: ${r}`);
});
