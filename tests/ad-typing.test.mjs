// 規格（onholdlab 本人 2026-12-26 01:25、01:28）：對話那張廣告要跟旁邊的廣告放在一起也突出，不能放大家看過的畫面。
// 做法：它會反悔。先打一句老實話（講隔壁那張廣告），刪掉，傳「不是」。不用圖、不用影片，七種語言都有。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
test('對話廣告：每種語言都有一句老實話，而且旁邊放誰都接得上', () => {
  const pool = html.slice(html.indexOf('const AD_POOL=['), html.indexOf('const AD_TX='));
  const ids = [...new Set([...pool.matchAll(/id:'(\w+)'/g)].map(m => m[1]))].filter(x => x !== 'typing');
  const tx = html.slice(html.indexOf('const AD_TX='), html.indexOf('const adT='));
  for (const l of ['zh', 'en', 'ja', 'ko', 'es', 'de', 'fr']) {
    const line = tx.split('\n').find(x => x.startsWith(` ${l}:{`)), chat = line.slice(line.indexOf('chat:['));
    for (const id of ['any', ...ids]) assert.match(chat, new RegExp('[{,]' + id + ':'), l + ' 旁邊是 ' + id + ' 時沒話講');
  }
});
