import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 規格（2026-12-25 20:16，onholdlab 本人）：這一區叫「開發資訊」；每則標題寫成「作品名 V1 公開」；不要每則都用紅字開頭、全部混在一起。
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const { updates } = JSON.parse(read('devlog/updates.json'));
// 規格（2026-12-26 01:19，onholdlab 本人）：版本寫 V1.0、V1.1；大改直接跳下一個整數（V2.0），不用等到 1.9。
// 敲的 V1～V5 在 /strike/，貼文也這樣講過，所以這裡從 V6.0 開始
const FROM = { 'ring-page': '6.0' };

test('版本號從 V1.0 開始，照日期每則加 0.1，或跳到下一個整數', () => {
  for (const w of new Set(updates.filter(u => u.work !== "site").map(u => u.work))) {
    const vs = updates.filter(u => u.work === w).sort((a, b) => a.date.localeCompare(b.date)).map(u => u.v);
    assert.equal(vs[0], FROM[w] || '1.0', w);
    for (let i = 1; i < vs.length; i++) {
      const [big, small] = vs[i - 1].split('.').map(Number);
      assert.ok([`${big}.${small + 1}`, `${big + 1}.0`].includes(vs[i]), `${w}: ${vs[i - 1]} → ${vs[i]}`);
    }
  }
});

test('標題分開呈現名稱、版本和動作，沒有作品連結或箭頭', () => {
  for (const [path, release, update, fix] of [
    ['devlog/index.html', '公開', '更新', '修正'],
    ['devlog/en/index.html', 'released', 'updated', 'fixed']
  ]) {
    const html = read(path);
    const rows = [...html.matchAll(/<div class="up" data-w="([^"]+)"><h4>(.*?)<\/h4><p>/g)];
    assert.equal(rows.length, updates.length);
    for (const [, work, heading] of rows) {
      assert.doesNotMatch(heading, /<a\b|→/);
      assert.match(heading, /^<span class="subject">[^<]+<\/span> /);
      if (work === 'site') assert.doesNotMatch(heading, /class="version"/);
      else assert.match(heading, /<span class="version">V\d+\.\d+<\/span> /);
      assert.match(heading, new RegExp('class="action">(' + [release,update,fix].join('|') + ')</span>$'));
    }
    for (const [work, version, action] of [['wish-lamp','1.0',release],['wish-lamp','1.1',update],['ring-page','7.1',fix]]) {
      assert.ok(rows.some(([,w,h]) => w===work && h.includes('>V'+version+'</span>') && h.endsWith('>'+action+'</span>')));
    }
  }
});

test('區名是開發資訊；標題和篩選不用紅字', () => {
  const zh = read('devlog/index.html');
  assert.match(zh, /<h2 class="part">開發資訊<\/h2>/);
  assert.match(read('index.html'), /開發資訊/);
  for (const p of ['devlog/index.html', 'devlog/en/index.html'])
    for (const r of read(p).match(/<style>[\s\S]*<\/style>/)[0].split('\n').filter(l => /\.up|\.pick|\.jump/.test(l) && !/hover|focus/.test(l)))
      assert.doesNotMatch(r, /--accent/, `${p}: ${r}`);
});
