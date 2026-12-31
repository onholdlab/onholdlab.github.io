// 自動部署用：從 git 追蹤的檔案產生發布清單（路徑 + SHA-256），交給 package-site.mjs 打包。
// 只收通過 package-site 公開規則的檔案；線上一定要有的頁面少一個就停止。
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { packageSite, isPublicPath } from './package-site.mjs';
import { renderLabNotes, fetchLabNotes } from './lab-notes.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export const REQUIRED = [
  'index.html', '404.html', 'sitemap.xml', 'works.json', 'works-i18n.json',
  'js/feedback.js', 'js/locale.js', 'js/bands.js', 'assets/bands/ring.json', 'assets/bands/ring.webp', 'assets/bands/goose.json', 'i18n/en.json', 'i18n/zh-Hant.json', 'i18n/vi.json',
  'devlog/index.html', 'devlog/en/index.html', 'privacy/index.html',
  'weekly/index.html', 'weekly/news.css', 'weekly/editorial.css', 'weekly/news.js', 'weekly/feed.xml',
  'weekly/en/index.html', 'weekly/en/feed.xml',
  'weekly/2026-11-03/index.html', 'weekly/2026-11-10/index.html',
  'weekly/en/2026-11-03/index.html', 'weekly/en/2026-11-10/index.html',
  'weekly/en/2026-11-03/medium/index.html', 'weekly/en/2026-11-10/medium/index.html',
  'weekly/2026-11-17/index.html', 'weekly/en/2026-11-17/index.html', 'weekly/en/2026-11-17/medium/index.html',
  ...['cover', 'fig-01', 'fig-02', 'fig-03', 'fig-04'].map(name => `weekly/en/2026-11-17/medium/${name}.png`),
  'weekly/2026-12-01/index.html', 'weekly/en/2026-12-01/index.html', 'weekly/en/2026-12-01/medium/index.html',
  ...['cover', 'fig-01', 'fig-02', 'fig-03', 'fig-04', 'fig-05'].map(name => `weekly/en/2026-12-01/medium/${name}.png`),
  'weekly/2026-12-08/index.html', 'weekly/en/2026-12-08/index.html', 'weekly/en/2026-12-08/medium/index.html',
  ...['cover', 'fig-01', 'fig-02', 'fig-03', 'fig-04', 'fig-05'].map(name => `weekly/en/2026-12-08/medium/${name}.png`),
  'weekly/2026-12-15/index.html', 'weekly/en/2026-12-15/index.html', 'weekly/en/2026-12-15/medium/index.html',
  ...['cover', 'fig-01', 'fig-02', 'fig-03', 'fig-04', 'fig-05'].map(name => `weekly/en/2026-12-15/medium/${name}.png`),
  'weekly/2026-12-22/index.html', 'weekly/en/2026-12-22/index.html', 'weekly/en/2026-12-22/medium/index.html',
  ...['cover', 'fig-01', 'fig-02', 'fig-03'].map(name => `weekly/en/2026-12-22/medium/${name}.png`),
  'weekly/2026-12-29/index.html', 'weekly/en/2026-12-29/index.html', 'weekly/en/2026-12-29/medium/index.html',
  ...['cover', 'fig-01', 'fig-02', 'fig-03'].map(name => `weekly/en/2026-12-29/medium/${name}.png`),
  'midterm-sim/index.html', 'wish-lamp/index.html', 'crossroad/index.html', 'relay-ai-guess/index.html',
  'crossroad/survive/index.html', 'crossroad/bump/index.html',
  'clapping-cat/index.html', 'dodge-dog/index.html', 'tool-twins/index.html',
  'strike/index.html', 'strike/og.jpg',
  'ring/en/og.jpg',
  'chats/index.html', 'chats/og.jpg',
  ...['ring', 'rehearse', 'typing', 'greenman', 'snooze', 'boba', 'firework', 'tape', 'usb', 'receipt'].flatMap(p => [`${p}/index.html`, `${p}/og.jpg`]),
  'favicon.ico', 'apple-touch-icon.png', 'assets/site/og.jpg', 'assets/site/icon.png',
  ...['ring', 'rehearse', 'greenman', 'snooze', 'boba', 'firework', 'tape', 'usb', 'receipt', 'wish-lamp', 'dodge-dog', 'clapping-cat', 'relay-ai-guess'].flatMap(p => [`${p}/en/index.html`, `${p}/og.jpg`, `${p}/icon.png`]),
  'usb/en/og.jpg',
  'lab-notes/index.html', 'lab-notes/en/index.html', 'lab-notes/read/index.html', 'lab-notes/lab-notes.css', 'lab-notes/lab-notes.js',
];
// 公開規則以外，另外不上線的 repo 設定檔。
const EXCLUDE = [/^package(-lock)?\.json$/, /^docs\//, /^test-results\//];

export const latestCover = paths => paths.filter(p => /^weekly\/en\/\d{4}-\d\d-\d\d\/medium\/cover\.png$/.test(p)).sort().at(-1) || '';
export const withCover = (html, cover) => /property="og:image"/.test(html) ? html : html.replace(/<meta property="og:url"[^>]*>\n/, m => `${m}<meta property="og:image" content="https://onholdlab.com/${cover}">\n<meta name="twitter:card" content="summary_large_image">\n`);

const SHELLS = ['lab-notes/index.html', 'lab-notes/en/index.html'];

export async function buildDist(source, output, { required = REQUIRED, labNotesDir = null } = {}) {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: source }).toString('utf8').split('\0').filter(Boolean);
  const paths = tracked.filter(p => isPublicPath(p) && !EXCLUDE.some(r => r.test(p)));
  const missing = required.filter(p => !paths.includes(p));
  if (missing.length) throw new Error('Required page missing, not deploying: ' + missing.join(', '));
  const files = [];
  for (const path of paths) {
    const data = await readFile(join(source, path));
    files.push({ path, sha256: createHash('sha256').update(data).digest('hex') });
  }
  const count = await packageSite(source, { files }, output);
  // 週報列表的封面＝最新一期的封面，部署時才決定，出新一期不用改列表頁。
  const cover = latestCover(paths);
  if (cover) for (const page of ['weekly/index.html', 'weekly/en/index.html']) {
    if (paths.includes(page)) await writeFile(join(output, page), withCover(await readFile(join(source, page), 'utf8'), cover));
  }
  if (!labNotesDir) return count;
  // /lab-notes/：從 onholdlab/lab-notes 產生的頁面。只覆蓋中英文列表的殼，其他一律新檔。
  const shell = await readFile(join(source, 'lab-notes/index.html'), 'utf8');
  const shellEn = await readFile(join(source, 'lab-notes/en/index.html'), 'utf8');
  const generated = await renderLabNotes(labNotesDir, { shell, shellEn });
  for (const [path, data] of generated) {
    if (!path.startsWith('lab-notes/') || !isPublicPath(path)) throw new Error('Unsafe lab-notes path: ' + path);
    const target = join(output, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, data, { flag: SHELLS.includes(path) ? 'w' : 'wx' });
  }
  return count + generated.size - SHELLS.filter(p => generated.has(p)).length;
}

// 部署用：LAB_NOTES_DIR 指定本機 checkout，否則下載 GitHub 上的 main。下載失敗時照樣部署，
// /lab-notes/ 由瀏覽器端向 GitHub 補列表（lab-notes/lab-notes.js），不擋住其他頁面上線。
async function labNotesSource() {
  if (process.env.LAB_NOTES_DIR) return process.env.LAB_NOTES_DIR;
  try { return await fetchLabNotes(); }
  catch (error) { console.log(`::warning::lab-notes 沒有抓到，/lab-notes/ 只有列表殼：${error.message}`); return null; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const output = process.argv[2];
    if (!output) throw new Error('Usage: node scripts/build-dist.mjs NEW_OUTPUT_DIR');
    const count = await buildDist(process.cwd(), output, { labNotesDir: await labNotesSource() });
    console.log(`Built ${count} public files into ${output}.`);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
