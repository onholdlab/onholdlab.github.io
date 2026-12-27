import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat, readdir } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';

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
  // 鵝的故事還沒上線，本人 2026-12-27 13:37 決定先放在 /chats/ 那一條當預告
  assert.deepEqual(list, { '/chats/': ['cells', 'goose'], '/ring/': ['sheet', 'ring'] });
  const expected = [];
  for (const [path, [kind, name]] of Object.entries(list)) {
    assert.ok(works.some(w => w.url.endsWith(path)), path);
    const m = JSON.parse(await text(`assets/bands/${name}.json`)), files = [`${name}.json`];
    if (kind === 'sheet') { files.push(`${name}.webp`); assert.ok(m.seq.every(f => f >= 0 && f < m.n)); }
    else assert.equal(inflateRawSync(Buffer.from(m.z, 'base64')).length, m.w * m.h * m.n * 2);
    assert.ok(m.still >= 0 && m.still < m.n);
    for (const f of files) assert.ok((await stat(new URL(`assets/bands/${f}`, root))).size < 400 * 1024, `${f} stays under 400 KB`);
    expected.push(...files);
  }
  assert.deepEqual((await readdir(new URL('assets/bands/', root))).sort(), expected.sort(), 'no unused pictures');
});
