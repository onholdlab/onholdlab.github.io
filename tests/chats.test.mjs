// 規格（2026-12-23）：聊天列表還沒發，不收錄、不列首頁；部署時少了就停。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REQUIRED } from '../scripts/build-dist.mjs';
const h = () => readFileSync(new URL('../chats/index.html', import.meta.url), 'utf8');
test('chats：部署必備、不收錄、有計數、沒有底線和 100vh、語言鍵和正本一樣', () => {
  for (const f of ['chats/index.html', 'chats/og.jpg']) assert.ok(REQUIRED.includes(f), f);
  assert.match(h(), /name="robots" content="noindex"/); assert.match(h(), /data-goatcounter=/);
  assert.doesNotMatch(h(), /100vh|text-decoration:\s*underline/);
  assert.ok(h().includes(readFileSync(new URL('../js/lang-key.js', import.meta.url), 'utf8').trim()));
});
