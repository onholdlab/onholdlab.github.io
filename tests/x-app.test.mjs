// 規格（使用者 2026-12-26 20:15：「我們的每一個專案，如果傳連結到 X，都要有這樣的保證」）：
// 每個作品的 <head> 都有同一段 js/x-app.js，底部的安全區只能寫 var(--safe-b,env(…))。這裡自己找作品，新作品忘了放就不會過。
import test from 'node:test'; import assert from 'node:assert/strict'; import { execSync } from 'node:child_process'; import { readFileSync } from 'node:fs';
const root = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8').replace(/\r\n/g, '\n');
const git = execSync('git ls-files -co --exclude-standard "*.html" "*.css" "*.js"', { cwd: root, encoding: 'utf8' }).trim().split('\n').filter(f => !/^(tests|node_modules|scripts|\.)/.test(f));
// 作品＝不是官網自己的文章頁，也不是只轉址的 /en/ 頁
const works = git.filter(f => /index\.html$/.test(f) && !/^(index\.html|devlog|privacy|weekly|lab-notes|tour)/.test(f) && !/\/en\/index\.html$/.test(f) && !/^<body[^>]*>[^]{0,200}<\/body>/.test(read(f).slice(read(f).indexOf('<body'))));
const BLOCK = `<script id="x-app">\n${read('js/x-app.js')}</script>`;
test('works.json 列的作品都有被檢查到', () => {
  for (const w of JSON.parse(read('works.json')).works) { const p = new URL(w.url).pathname.slice(1); assert.ok(works.some(f => f.startsWith(p)), p); }
});
for (const f of works) test(`${f}：有 X 的那一段，跟正本一樣，放在 <body> 前面`, () => {
  const s = read(f); assert.ok(s.includes(BLOCK), '把 js/x-app.js 整段放進 <head>'); assert.ok(s.indexOf('id="x-app"') < s.indexOf('<body'));
});
test('底部安全區不直接寫 env()', () => {
  for (const f of git.filter(f => !/^(tour|weekly|lab-notes)\//.test(f) && f !== 'js/x-app.js')) {
    const s = read(f).replace(BLOCK, '').replace(/var\(--safe-b, ?env\(safe-area-inset-bottom, ?0px\)\)|--safe-b: ?env\(safe-area-inset-bottom, ?0px\)/g, '');
    assert.doesNotMatch(s, /env\(safe-area-inset-bottom/, f);
  }
});
