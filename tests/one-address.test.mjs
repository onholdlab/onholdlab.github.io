// 規格（2026-12-23）：onholdlab.com 是唯一的線上網址。從 onholdlab.github.io 打開官網上的作品，會轉到 onholdlab.com
// 的同一個路徑，? 和 # 照帶；在 onholdlab.com、本機、itch.io 打開不轉。
// 十字路口的排行榜把 D1 和 2026-11-16～12-23 留在舊 Supabase 的成績合起來，每台裝置取最好的一筆。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const PAGES = ['', 'midterm-sim/', 'clapping-cat/', 'relay-ai-guess/', 'tool-twins/', 'dodge-dog/', 'wish-lamp/',
  'crossroad/', 'crossroad/bump/', 'crossroad/survive/'];

function run(page, hostname) {
  const code = read(page + 'index.html').match(/<script id="own-domain">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(code, page + ' 沒有 own-domain');
  const went = [];
  vm.runInNewContext(code, { location: { hostname, search: '?lang=en', hash: '#x', replace: u => went.push(u) } });
  return went;
}

for (const page of PAGES) test(`/${page}：舊網址轉到官網同一頁`, () => {
  assert.deepEqual(run(page, 'onholdlab.github.io'), [`https://onholdlab.com/${page}?lang=en#x`]);
  const stay = page === 'crossroad/' ? ['survive/index.html?lang=en#x'] : [];
  for (const h of ['onholdlab.com', 'localhost', 'html-classic.itch.zone']) assert.deepEqual(run(page, h), stay, h);
});

test('官網頁面裡沒有會被打開或載入的 github.io 作品網址', () => {
  for (const f of [...PAGES.map(p => p + 'index.html'), 'crossroad/js/bump.js', 'crossroad/js/survive.js', 'js/feedback.js'])
    assert.doesNotMatch(read(f), /https:\/\/onholdlab\.github\.io/, f);
});

function board(replies) {
  const calls = [];
  const window = { CR: {} };
  const context = vm.createContext({
    window, tr: z => z, setTimeout: () => 0, clearTimeout() {}, setInterval() {}, document: { addEventListener() {} },
    localStorage: { getItem: k => (k === 'cr-device' ? 'device-me' : null), setItem() {} },
    fetch(url, options = {}) {
      calls.push([url, options.method || 'GET']);
      const rows = url.includes('supabase') ? replies.old : replies.now;
      return rows ? Promise.resolve({ ok: true, status: options.method ? 201 : 200, json: async () => rows }) : Promise.reject(new Error('offline'));
    }
  });
  vm.runInContext(read('crossroad/js/board.js'), context);
  return { board: window.CR.board, calls };
}
const plain = x => JSON.parse(JSON.stringify(x));

test('排行榜：兩邊合併、每台裝置取最好、照分數排', async () => {
  const { board: b } = board({
    now: [{ name: 'A', score: 50, device: 'device-a' }, { name: '我', score: 30, device: 'device-me' }],
    old: [{ name: '我', score: 80, device: 'device-me' }, { name: 'B', score: 40, device: 'device-b' }]
  });
  assert.deepEqual(plain(await b.load('bump')), { ok: true, rows: [
    { name: '我', score: 80, me: true }, { name: 'A', score: 50, me: false }, { name: 'B', score: 40, me: false }] });
});

test('排行榜：一邊連不上用另一邊，兩邊都連不上才算失敗；最多 11 名', async () => {
  const rows = Array.from({ length: 11 }, (_, i) => ({ name: 'n' + i, score: i, device: 'device-' + i }));
  assert.equal((await board({ now: rows, old: null }).board.load('survive')).rows.length, 11);
  assert.equal((await board({ now: null, old: rows }).board.load('survive')).ok, true);
  assert.equal((await board({ now: null, old: null }).board.load('survive')).ok, false);
  const more = rows.map(r => ({ ...r, device: r.device + '-old' }));
  assert.equal((await board({ now: rows, old: more }).board.load('survive')).rows.length, 11);
});

test('排行榜：新成績只寫進 ohl-api', async () => {
  const { board: b, calls } = board({ now: [], old: [] });
  assert.equal((await b.submit('bump', '我', 9)).ok, true);
  assert.deepEqual(calls, [['https://ohl-api.onholdlab.workers.dev/scores', 'POST']]);
});

test('8棒接力：第一次來的人照瀏覽器語言開（日韓西德法都有翻譯），選過的語言優先', () => {
  const lang = (language, saved = null) => {
    const window = {};
    const context = vm.createContext({
      window, URL, AbortController, setTimeout: () => 0, clearTimeout() {}, navigator: { language },
      document: { currentScript: { src: 'https://x.test/js/locale.js' }, documentElement: {} },
      localStorage: { getItem: () => saved, setItem() {} }, fetch: () => Promise.reject(new Error('offline'))
    });
    vm.runInContext(read('relay-ai-guess/js/i18n.js'), context);
    vm.runInContext(read('relay-ai-guess/js/locale.js'), context);
    return window.OHLi18n.language;
  };
  for (const [n, want] of [['ja-JP', 'ja'], ['ko', 'ko'], ['es-MX', 'es'], ['de-DE', 'de'], ['fr', 'fr'], ['zh-TW', 'zh-Hant'], ['en-US', 'en'], ['th', 'en'], ['', 'en']])
    assert.equal(lang(n), want, n);
  assert.equal(lang('ja-JP', 'en'), 'en');
});
