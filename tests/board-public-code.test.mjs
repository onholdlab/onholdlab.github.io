// 規格（2026-12-25）：排行榜不公開裝置代碼，只公開由它單向算出的代碼（p_ 加 24 個 16 進位字）。
// 拿公開代碼不能冒名送分（ohl-api 會擋）；自己的那一列照樣標成「你」；新舊兩個資料庫的同一台裝置仍算同一人。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = id => 'p_' + createHash('sha256').update('ohl-board:' + id).digest('hex').slice(0, 24);
function board(now, old) {
  const sent = [], window = { CR: {}, crypto: webcrypto, TextEncoder };
  const context = vm.createContext({
    window, crypto: webcrypto, TextEncoder, Uint8Array, tr: z => z, setTimeout: () => 0, clearTimeout() {}, setInterval() {},
    document: { addEventListener() {} },
    localStorage: { getItem: k => (k === 'cr-device' ? 'device-me' : null), setItem() {} },
    fetch(url, o = {}) {
      if (o.method) sent.push(JSON.parse(o.body));
      return Promise.resolve({ ok: true, status: o.method ? 201 : 200, json: async () => (url.includes('supabase') ? old : now) });
    }
  });
  vm.runInContext(readFileSync(new URL('../crossroad/js/board.js', import.meta.url), 'utf8'), context);
  return { b: window.CR.board, sent };
}
const plain = x => JSON.parse(JSON.stringify(x));

test('後端只回公開代碼時，自己的那一列仍標成「你」', async () => {
  const { b } = board([{ name: '別人', score: 9, device: code('device-x') }, { name: '我', score: 5, device: code('device-me') }], []);
  assert.deepEqual(plain((await b.load('bump')).rows), [{ name: '別人', score: 9, me: false }, { name: '我', score: 5, me: true }]);
});

test('新資料庫回公開代碼、舊資料庫回原本代碼，同一台裝置只算一人', async () => {
  const { b } = board([{ name: '我', score: 5, device: code('device-me') }], [{ name: '我', score: 8, device: 'device-me', created_at: '2026-12-01T00:00:00Z' }]);
  assert.deepEqual(plain((await b.load('bump')).rows), [{ name: '我', score: 8, me: true }]);
});

test('後端還沒更新、仍回原本代碼時，畫面照常', async () => {
  const { b } = board([{ name: '我', score: 5, device: 'device-me' }], []);
  assert.deepEqual(plain((await b.load('bump')).rows), [{ name: '我', score: 5, me: true }]);
});

test('送分仍用自己的裝置代碼，不送公開代碼', async () => {
  const { b, sent } = board([], []);
  await b.submit('bump', '我', 3);
  assert.equal(sent[0].device, 'device-me');
});
