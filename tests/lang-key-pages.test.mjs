// 規格（2026-12-23，使用者 10:07 同意套用）：其他網頁作品也用同一個語言鍵。
// 短作品（一局大約一分鐘內）：開頭、結束出現。長作品和工具：一直在左下角。閃身犬全螢幕都是狗，不放鍵，語言跟著首頁選的走。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL(`../${p}/index.html`, import.meta.url), 'utf8');
const SHORT = ['ring', 'firework', 'receipt', 'boba', 'tape', 'usb', 'snooze'], STAY = ['greenman', 'rehearse'];

for (const p of [...SHORT, ...STAY]) test(`${p}：放共用的語言鍵，${STAY.includes(p) ? '一直在' : '開頭和結束出現'}`, () => {
  const h = read(p);
  assert.match(h, /<script id="lang-key">/);
  assert.equal(/const LK\s*=\s*OhlLang\([^)]*stay:\s*true/.test(h), STAY.includes(p));
  assert.doesNotMatch(h, /lgEl|langShow|PAGE_LANGS/, '舊的語言列要拿掉');
});
test('dodge-dog：不放語言鍵，但會用首頁選過的語言', () => {
  const h = read('dodge-dog');
  assert.doesNotMatch(h, /id="lang-key"/); assert.match(h, /localStorage\.getItem\('ohl_lang'\)/);
});
