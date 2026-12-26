import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { REQUIRED } from '../scripts/build-dist.mjs';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const readJson = p => JSON.parse(read(p));
const placeholders = s => [...s.matchAll(/\{([A-Za-z][A-Za-z0-9_]*)\}/g)].map(m => m[1]).sort();

test('i18n/vi.json matches en.json and zh-Hant.json keys, placeholders, and privacy rules', () => {
  const path = new URL('../i18n/vi.json', import.meta.url);
  assert.ok(existsSync(path), 'i18n/vi.json missing');
  const en = readJson('i18n/en.json');
  const zh = readJson('i18n/zh-Hant.json');
  const vi = readJson('i18n/vi.json');
  assert.deepEqual(Object.keys(vi).sort(), Object.keys(en).sort());
  assert.deepEqual(Object.keys(vi).sort(), Object.keys(zh).sort());
  for (const [key, value] of Object.entries(vi)) {
    assert.equal(typeof value, 'string', `${key} must be a string`);
    assert.ok(value.trim().length > 0, `${key} must not be empty`);
    assert.deepEqual(placeholders(value), placeholders(en[key]), `${key} placeholders mismatch`);
  }
  assert.match(vi['privacy.feedback.purpose'], /Cloudflare/);
  assert.match(vi['privacy.feedback.purpose'], /Supabase/);
  assert.doesNotMatch(vi['privacy.feedback.purpose'], /2026/);
  assert.equal(vi['home.other'], '中文');
  assert.ok(REQUIRED.includes('i18n/vi.json'), 'scripts/build-dist.mjs REQUIRED must include i18n/vi.json');
});

test('js/locale.js preloads vi alongside en and zh-Hant', () => {
  const locale = read('js/locale.js');
  assert.match(locale, /\['en',\s*'zh-Hant',\s*'vi'\]/, 'locale.js should preload vi.json');
});

test('index.html exposes Vietnamese in menu, T, LO, and AD_TX with all chat quips', () => {
  const html = read('index.html');
  assert.match(html, /\['vi',\s*'Tiếng Việt'\]/, 'LANGS missing vi');
  assert.match(html, /\bvi:localeView\('vi'\)/, 'T missing vi localeView');
  assert.match(html, /\bvi:'Chỉ tiếng Trung'/, 'LO missing vi');

  const pool = html.slice(html.indexOf('const AD_POOL=['), html.indexOf('const AD_TX='));
  const rows = [...pool.matchAll(/\{k:'(\w+)',id:'(\w+)'([^}]*)\}/g)].map(m => ({ k: m[1], id: m[2] }));
  const ids = [...new Set(rows.map(r => r.id))];
  const tx = html.slice(html.indexOf('const AD_TX='), html.indexOf('const adT='));
  const line = tx.split('\n').find(x => x.startsWith(' vi:{'));
  assert.ok(line, 'AD_TX missing vi line');
  for (const id of ['game', 'story', 'play', 'go', 'soon', 'chat', ...ids]) {
    assert.match(line, new RegExp('[{,]' + id + ':'), `vi AD_TX missing ${id}`);
  }
  const chat = line.slice(line.indexOf('chat:['));
  for (const id of ['any', ...ids.filter(x => x !== 'typing')]) {
    assert.match(chat, new RegExp('[{,]' + id + ':'), `vi chat missing ${id}`);
  }
});

test('privacy/index.html includes Vietnamese option, article, metadata, and storage disclosure', () => {
  const html = read('privacy/index.html');
  assert.match(html, /<option value="vi">Tiếng Việt<\/option>/);
  const article = html.match(/<article id="vi" lang="vi" hidden>[\s\S]*?<\/article>/);
  assert.ok(article, 'missing <article id="vi" lang="vi" hidden>');
  const fbLi = article[0].match(/<li>[^<]*Supabase[^<]*<\/li>/);
  assert.ok(fbLi, 'vi privacy article missing Supabase disclosure');
  assert.match(fbLi[0], /Cloudflare/);
  assert.doesNotMatch(fbLi[0], /2026/);
  assert.match(article[0], /href="\.\.\/\?lang=vi"/, 'vi privacy article should link back to ../?lang=vi');
  assert.match(html, /CODES=\[[^\]]*"vi"/);
  assert.match(html, /TITLES=\{[^}]*"vi":/);
  assert.match(html, /METAS=\{[^}]*"vi":/);
});

test('works-i18n.json and works.json include Vietnamese translations for all works', () => {
  const worksI18n = readJson('works-i18n.json');
  const works = readJson('works.json').works;
  assert.ok(works.length > 0);
  for (const work of works) {
    const tr = work.translations?.vi;
    assert.ok(tr && tr.title && tr.blurb, `works.json missing vi for ${work.repo}`);
    const src = worksI18n[work.repo]?.vi;
    assert.ok(src && src.title && src.blurb, `works-i18n.json missing vi for ${work.repo}`);
    assert.deepEqual(tr, src, `works.json vi out of sync with works-i18n.json for ${work.repo}`);
  }
});

test('lang-key.js, more-key.js, firework, ring, and relay-ai-guess include Vietnamese', () => {
  assert.match(read('js/lang-key.js'), /\bvi:\s*'Tiếng Việt'/);
  assert.match(read('js/more-key.js'), /\bvi:\s*'Tác phẩm khác'/);

  const fw = read('firework/index.html');
  assert.match(fw, /OhlLang\(\['zh','en','ja','ko','es','de','fr','vi'\]\)/);
  assert.match(fw, /\nvi:\{/);

  const ring = read('ring/index.html');
  assert.match(ring, /OhlLang\(\['zh','en','ja','ko','es','de','fr','vi'\]\)/);
  assert.match(ring, /\nvi:\{title:'Khắc dấu ấn'/);
  assert.match(ring, /fr:'Épaisseur',vi:'Độ dày'/);
  assert.match(ring, /vi:\{see:'Xem bản in 3D'/);
  assert.match(ring, /vi:\[\['Cơ bản'/);
  assert.match(ring, /fr:'En vrai',vi:'Làm thành thật'/);

  assert.match(read('relay-ai-guess/index.html'), /\['vi','Tiếng Việt'\]/);
  const relay = read('relay-ai-guess/js/i18n.js');
  const getBlock = code => {
    const start = relay.indexOf(`I.${code} = {`);
    assert.ok(start >= 0, `relay missing I.${code}`);
    const end = relay.indexOf('\n  };', start);
    const obj = Function('return ' + relay.slice(start + `I.${code} = `.length, end + 4))();
    return Object.keys(obj).sort();
  };
  assert.deepEqual(getBlock('vi'), getBlock('fr'), 'relay I.vi keys must match I.fr');
  assert.match(relay, /vi:\s*\["Còn chưa chấm: lượt ", ", ", "\."\]/);
});

test('crossroad supports all eight languages with complete tr() coverage', () => {
  const code = read('crossroad/js/i18n.js');
  const jsFiles = ['board.js', 'bump.js', 'engine.js', 'survive.js'];
  const keys = new Set();
  for (const f of jsFiles) {
    const s = read(`crossroad/js/${f}`);
    for (const m of s.matchAll(/\btr\((['"`])((?:\\.|(?!\1).)*)\1\s*,\s*(['"`])((?:\\.|(?!\3).)*)\3\)/g)) {
      keys.add(m[4].replace(/\\'/g, "'"));
    }
  }
  const extra = [
    'Twins total: ', 'Triplets total: ', 'Quadruplets total: ',
    ' New twins record!', ' New triplets record!', ' New quadruplets record!',
    ' (twins)', ' (triplets)', ' (quadruplets)',
    ' win!', ' wins!', ' win', ' wins', ' · 1 game', ' · 3 games'
  ];
  for (const k of extra) keys.add(k);

  for (const lang of ['zh', 'en', 'ja', 'ko', 'es', 'de', 'fr', 'vi']) {
    const ctx = {
      URLSearchParams, URL,
      location: { search: `?lang=${lang}`, href: `https://example.test/crossroad/survive/?lang=${lang}`, replace() {}, reload() {} },
      navigator: { language: 'en-US', languages: ['en-US'] },
      localStorage: { getItem() { return null; }, setItem() {} },
      document: { documentElement: { lang: '' } }
    };
    ctx.window = ctx;
    Function('window', 'document', 'location', 'navigator', 'localStorage', 'URLSearchParams', 'URL', code)(
      ctx.window, ctx.document, ctx.location, ctx.navigator, ctx.localStorage, ctx.URLSearchParams, ctx.URL
    );
    assert.equal(ctx.window.OHL_LANG, lang);
    assert.equal(ctx.window.OHL_LANGS.length, 8);
    if (lang === 'zh' || lang === 'en') continue;
    for (const k of keys) {
      if (k === '' || k === 's' || k === '!' || k === '.' || k === '. ') continue;
      const out = ctx.window.tr('__ZH__', k);
      assert.equal(typeof out, 'string');
      if (!['en', 'zh-Hant', '中文', 'Arrow keys', 'WASD or arrow keys', '2P', '3P', '4P', 'Solo', 'Start', 'Menu'].includes(k)) {
        assert.notEqual(out, k, `crossroad [${lang}] missing translation for: ${k}`);
      }
    }
  }
});
