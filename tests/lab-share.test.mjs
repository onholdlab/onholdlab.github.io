import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { renderLabNotes } from '../scripts/lab-notes.mjs';

const slug = 'same-prompt-same-picture-2026-12';
const base = 'lab-notes/' + slug + '/';
for (const images of [[], ['share.jpg'], ['share-en.jpg'], ['share.jpg', 'share-en.jpg']]) {
  test('article and tour use only their own language image: ' + (images.join(', ') || 'none'), async t => {
    const dir = await mkdtemp(join(tmpdir(), 'share-note-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const note = join(dir, slug);
    await mkdir(join(note, 'site'), { recursive: true });
    await writeFile(join(note, 'README.md'), '# Picture');
    await writeFile(join(note, 'README.zh-Hant.md'), '# 圖片');
    for (const name of images) await writeFile(join(note, 'site', name), name);
    const files = await renderLabNotes(dir, { shell: '' });
    for (const [lang, name] of [['', 'share.jpg'], ['en/', 'share-en.jpg']]) {
      const path = images.includes(name) ? base + 'site/' + name : 'assets/site/og.jpg';
      if (images.includes(name)) assert.equal(files.get(path).toString(), name);
      for (const section of ['', 'tour/']) {
        const page = base + section + lang + 'index.html';
        const tags = [...files.get(page).matchAll(/<meta property="og:image" content="([^"]+)"/g)];
        assert.deepEqual(tags.map(m => m[1]), ['https://onholdlab.com/' + path], page);
      }
    }
  });
}
