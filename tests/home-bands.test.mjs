import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat, readdir } from 'node:fs/promises';

// 規格（使用者 2026-12-27 11:16、11:17，13:34 看過預覽說「這個可以 部署」）：
// 首頁清單裡主推的作品，在自己那一條放動態畫面；「作品」這個標籤改成「互動」，每種語言都改。
const root = new URL('../', import.meta.url);
const text = p => readFile(new URL(p, root), 'utf8');
const html = await text('index.html');

test('the 作品 label reads 互動 in every homepage language', async () => {
  for (const [file, word] of [['zh-Hant', '互動'], ['en', 'Interactive'], ['vi', 'Tương tác']])
    assert.equal(JSON.parse(await text(`i18n/${file}.json`))['home.types.work'], word, file);
  const inline = [...html.matchAll(/types:\{[^}]*'作品':'([^']+)'\}/g)].map(m => m[1]);
  assert.deepEqual(inline, ['インタラクティブ', '인터랙티브', 'Interactivo', 'Interaktiv', 'Interactif']);
});

test('works.json keeps its data key, so nothing that reads it changes', async () => {
  const ring = JSON.parse(await text('works.json')).works.find(w => w.url.endsWith('/ring/'));
  assert.equal(ring.type, '作品');
});

test('every promoted row is a listed work with its own light asset', async () => {
  const list = JSON.parse(html.match(/const BANDS=(\{[^}]*\})/)[1].replace(/'/g, '"'));
  const works = JSON.parse(await text('works.json')).works;
  assert.deepEqual(Object.keys(list), ['/ring/']);
  for (const [path, name] of Object.entries(list)) {
    assert.ok(works.some(w => w.url.endsWith(path)), path);
    const m = JSON.parse(await text(`assets/bands/${name}.json`));
    assert.ok(m.seq.every(f => f >= 0 && f < m.n) && m.still >= 0 && m.still < m.n);
    assert.ok((await stat(new URL(`assets/bands/${name}.webp`, root))).size < 400 * 1024, 'keep the picture under 400 KB');
  }
  const files = (await readdir(new URL('assets/bands/', root))).sort();
  assert.deepEqual(files, Object.values(list).flatMap(n => [`${n}.json`, `${n}.webp`]).sort(), 'no unused or unreleased pictures');
});
