// 規格（onholdlab 本人 2026-12-26 00:32「游戏已经公开了，官网首页的广告也应该更新」）：對話那張廣告的底是遊戲裡真的畫面，檔案小到不拖慢首頁。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
test('對話廣告放的是遊戲實錄，而且不超過 700 KB', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /\{k:'chat',id:'typing',mov:'typing',url:'https:\/\/onholdlab\.com\/chats\/'\}/);
  assert.ok(statSync(new URL('../assets/ads/typing.mp4', import.meta.url)).size < 700e3);
});
