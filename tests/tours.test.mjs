// 規格：「用圖帶我看」。字和程式分開、中英文齊全、每一期週報每一款都有帶看；
// 除了藍框沒有別的框；實驗部署時產生帶看頁，文章頁有連結；示意圖的箭頭編號有效。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkTours, tourSlugs, LANGS } from '../scripts/tours.mjs';
import { renderLabNotes } from '../scripts/lab-notes.mjs';

const root = new URL('../', import.meta.url).pathname;
const read = p => readFileSync(join(root, p), 'utf8');
const issues = readdirSync(join(root, 'weekly')).filter(d => /^\d{4}-\d\d-\d\d$/.test(d));

test('tour data is complete: every language has every line, every frame fits', async () => {
  assert.deepEqual(await checkTours(), []);
});

test('every weekly issue has a tour and loads it in both languages', () => {
  for (const d of issues) {
    assert.ok(existsSync(join(root, 'tour/news', d, 'layout.json')), `${d} has no tour`);
    for (const { weekly } of Object.values(LANGS)) assert.match(read(`${weekly}/${d}/index.html`), /<script src="\/tour\/tour\.js[^"]*" defer>/, `${weekly}/${d}`);
  }
});

test('arrow markers have usable, unique ids', () => {
  for (const d of issues) for (const { weekly } of Object.values(LANGS)) {
    const html = read(`${weekly}/${d}/index.html`), ids = [...html.matchAll(/<marker id="([^"]*)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${weekly}/${d} duplicate marker id`);
    for (const id of ids) assert.match(id, /^[\w-]+$/, `${weekly}/${d}`);
    for (const m of html.matchAll(/url\(#([^)]*)\)/g)) assert.ok(ids.includes(m[1]), `${weekly}/${d} ${m[1]}`);
  }
});

test('the blue frame is the only frame, and nothing is underlined', () => {
  const files = ['tour/tour.css', 'tour/lab.css', ...readdirSync(join(root, 'tour/labs')).map(s => `tour/labs/${s}/scene.css`).filter(f => existsSync(join(root, f)))];
  for (const f of files) for (const [, sel, body] of read(f).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const b = body.replace(/\s+/g, '');
    assert.doesNotMatch(b, /text-decoration:underline|box-shadow:(?!none)|outline:(?!0|none)/, `${f} ${sel}`);
    if (sel.trim() !== '#tour .frame') assert.doesNotMatch(b, /border(-(top|bottom|left|right))?:(?!0|none)/, `${f} ${sel}`);
  }
});

test('experiments get a tour page per language, linked from the article', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'tours-')), slugs = await tourSlugs();
  assert.ok(slugs.length >= 3);
  for (const s of slugs) {
    mkdirSync(join(dir, s));
    writeFileSync(join(dir, s, 'README.zh-Hant.md'), '# 標題\n\nONHOLDLAB　2026-12-03　[English](README.md)\n\n## 段落\n\n內文甲。\n');
    writeFileSync(join(dir, s, 'README.md'), '# Title\n\nONHOLDLAB, 2026-12-03, [繁體中文](README.zh-Hant.md)\n\n## Part\n\nBody one.\n');
  }
  const files = await renderLabNotes(dir, { shell: read('lab-notes/index.html'), shellEn: read('lab-notes/en/index.html') });
  for (const s of slugs) for (const [lang, { path }] of Object.entries(LANGS)) {
    const page = files.get(`lab-notes/${s}/tour/${path}index.html`);
    assert.ok(page, `${s} ${lang}`);
    assert.match(page, new RegExp(`<html lang="${lang}">`));
    assert.doesNotMatch(page, /\{\{\w+\}\}|<!--ARTICLE-->/);
    assert.match(files.get(`lab-notes/${s}/${path}index.html`), new RegExp(`href="/lab-notes/${s}/tour/${path}#go"`));
  }
});
