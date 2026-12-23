// 規格（onholdlab 本人 2026-12-24 03:38）：煙火作品的中文名改成「畫煙火：綻放城市」。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
test('煙火作品：首頁、作品清單、分享卡片都用新名字', () => {
  for (const f of ['index.html', 'works.json', 'firework/index.html', 'firework/motion/index.html']) {
    assert.ok(read(f).includes('畫煙火：綻放城市'), f + ' 沒有新名字');
    assert.ok(!read(f).includes('畫什麼，炸什麼'), f + ' 還有舊名字');
  }
});
