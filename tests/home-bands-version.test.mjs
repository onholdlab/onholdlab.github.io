import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';

// 2026-12-27 15:13：素材換新後，之前開過首頁的瀏覽器拿舊的 bands.js（快取 4 小時）配新的圖，戒指變成兩截。
// 所以 index.html 引用時帶版號，版號就是程式和素材內容的指紋；改了任何一個檔，這裡會說新的版號該是什麼。
const root = new URL('../', import.meta.url);
test('the homepage asks for the script and pictures that belong together', async () => {
  const hash = createHash('sha256');
  const names = (await readdir(new URL('assets/bands/', root))).sort().map(n => 'assets/bands/' + n);
  for (const f of ['js/bands.js', ...names]) hash.update(await readFile(new URL(f, root)));
  const version = hash.digest('hex').slice(0, 8), html = await readFile(new URL('index.html', root), 'utf8');
  assert.ok(html.includes(`<script src="js/bands.js?v=${version}"></script>`), `index.html 裡 js/bands.js 的版號要改成 ?v=${version}`);
  const js = await readFile(new URL('js/bands.js', root), 'utf8');
  assert.ok(js.includes('new URL(me).search'), '素材要跟著同一個版號');
});
