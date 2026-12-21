// onholdlab.com/lab-notes/：把 onholdlab/lab-notes 的 Markdown 轉成網頁。
// 同一份程式在部署時（scripts/lab-notes.mjs 用 require 載入）和瀏覽器裡（列表補新資料夾、/lab-notes/read/）共用。
(function (root) {
  'use strict';
  var REPO = 'onholdlab/lab-notes';
  var BRANCH = 'main';
  var GITHUB = 'https://github.com/' + REPO;
  var RAW = 'https://raw.githubusercontent.com/' + REPO + '/' + BRANCH + '/';
  var API = 'https://api.github.com/repos/' + REPO + '/contents/';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function unesc(s) {
    return String(s).replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
  }
  function isSlug(s) { return typeof s === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(s) && s.indexOf('..') < 0; }

  // repo 內路徑：from 是 Markdown 檔的路徑，href 是相對連結。回傳正規化後的 repo 路徑（目錄保留結尾 /）。
  function resolvePath(from, href) {
    var base = from.split('/').slice(0, -1);
    var parts = href.charAt(0) === '/' ? [] : base.slice();
    var segs = href.replace(/^\//, '').split('/');
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      if (s === '' || s === '.') { if (i === segs.length - 1 && s === '') parts.push(''); continue; }
      if (s === '..') { if (parts.length) parts.pop(); continue; }
      parts.push(s);
    }
    return parts.join('/');
  }

  // 連結對應表：ctx.pages 把 repo 路徑對到網址；site/ 交給 ctx.site；其他指向 GitHub。
  function makeLinker(ctx) {
    return function (href) {
      href = href.trim();
      if (/^#/.test(href)) return href;
      if (/^(https?:|mailto:)/i.test(href)) return href;
      if (/^[a-z][a-z0-9+.-]*:/i.test(href) || /^\/\//.test(href)) return null;
      var hash = '';
      var h = href.indexOf('#');
      if (h >= 0) { hash = href.slice(h); href = href.slice(0, h); }
      href = href.split('?')[0];
      var p = resolvePath(ctx.from, href);
      var bare = p.replace(/\/$/, '');
      if (ctx.pages && Object.prototype.hasOwnProperty.call(ctx.pages, bare)) return ctx.pages[bare] + hash;
      if (ctx.site && (bare === ctx.slug + '/site' || bare.indexOf(ctx.slug + '/site/') === 0)) {
        var url = ctx.site(bare.slice((ctx.slug + '/site').length).replace(/^\//, '').replace(/(^|\/)index\.html$/, '$1'));
        if (url) return url + hash;
      }
      // 沒有對應網頁的 README.md：GitHub 的資料夾頁會直接顯示它，連到資料夾。
      if (/(^|\/)README\.md$/.test(bare)) bare = bare.replace(/\/?README\.md$/, '');
      if (bare === '' || /\/$/.test(p) || !/\.[A-Za-z0-9]+$/.test(bare)) return GITHUB + '/tree/' + BRANCH + (bare ? '/' + bare : '') + hash;
      return GITHUB + '/blob/' + BRANCH + '/' + bare + hash;
    };
  }

  function inline(text, link) {
    var codes = [];
    var s = esc(text).replace(/`([^`]+)`/g, function (_, c) { codes.push('<code>' + c + '</code>'); return '\u0000' + (codes.length - 1) + '\u0000'; });
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (_, alt, src) {
      var url = link ? link(unesc(src)) : unesc(src);
      if (url && /^\/lab-notes\/|^https:\/\/github\.com\//.test(url) && !/^https?:/.test(unesc(src))) {
        url = url.replace(GITHUB + '/blob/' + BRANCH + '/', RAW);
      }
      return url ? '<img src="' + esc(url) + '" alt="' + alt + '" loading="lazy">' : alt;
    });
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, function (_, label, href) {
      var url = link ? link(unesc(href)) : unesc(href);
      if (!url) return label;
      return '<a href="' + esc(url) + '">' + label + '</a>';
    });
    s = s.replace(/&lt;(https?:\/\/[^\s&]+)&gt;/g, function (_, u) { return '<a href="' + u + '">' + u + '</a>'; });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>');
    s = s.replace(/ {2,}\n/g, '<br>\n');
    return s.replace(/\u0000(\d+)\u0000/g, function (_, i) { return codes[+i]; });
  }

  function plain(md) {
    return String(md).replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[*`_]+/g, '').replace(/\s+/g, ' ').trim();
  }

  var LIST_RE = /^(\s*)([-*+]|\d+[.)])\s+/;
  var BLOCK_START = /^(#{1,6}\s|```|>|\s*([-*+]|\d+[.)])\s+|(-{3,}|\*{3,}|_{3,})\s*$)/;
  function splitRow(line) {
    return line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map(function (c) { return c.trim().replace(/\\\|/g, '|'); });
  }

  function blocks(lines, link) {
    var out = [];
    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      if (!line.trim()) { i++; continue; }
      var m;
      if (/^```/.test(line)) {
        var code = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]);
        i++;
        out.push('<pre><code>' + esc(code.join('\n')) + '\n</code></pre>');
        continue;
      }
      if ((m = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/))) {
        var lv = Math.max(2, m[1].length);
        out.push('<h' + lv + '>' + inline(m[2], link) + '</h' + lv + '>');
        i++;
        continue;
      }
      if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { out.push('<hr>'); i++; continue; }
      if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1]) && lines[i + 1].indexOf('-') >= 0) {
        var head = splitRow(line);
        var rows = [];
        i += 2;
        while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(splitRow(lines[i++]));
        out.push('<div class="table-wrap"><table>\n<thead><tr>' + head.map(function (c) { return '<th>' + inline(c, link) + '</th>'; }).join('') + '</tr></thead>\n<tbody>\n' +
          rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + inline(c, link) + '</td>'; }).join('') + '</tr>'; }).join('\n') + '\n</tbody>\n</table></div>');
        continue;
      }
      if (/^>/.test(line)) {
        var q = [];
        while (i < lines.length && /^>/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''));
        out.push('<blockquote>\n' + blocks(q, link) + '\n</blockquote>');
        continue;
      }
      if ((m = line.match(LIST_RE))) {
        var ordered = /\d/.test(m[2]);
        var indent = m[1].length;
        var items = [];
        while (i < lines.length) {
          var lm = lines[i].match(LIST_RE);
          if (lm && lm[1].length === indent && /\d/.test(lm[2]) === ordered) {
            var width = lm[0].length;
            var body = [lines[i].slice(width)];
            i++;
            while (i < lines.length) {
              var l = lines[i];
              if (!l.trim()) {
                if (i + 1 < lines.length && /^\s+/.test(lines[i + 1]) && (lines[i + 1].match(/^\s*/)[0].length > indent)) { body.push(''); i++; continue; }
                break;
              }
              var ind = l.match(/^\s*/)[0].length;
              if (ind > indent) { body.push(l.slice(Math.min(ind, width))); i++; continue; }
              if (LIST_RE.test(l) || BLOCK_START.test(l)) break;
              body.push(l); i++;
            }
            var inner = blocks(body, link);
            if (!/\n/.test(inner)) inner = inner.replace(/^<p>([\s\S]*)<\/p>$/, '$1');
            else inner = inner.replace(/^<p>([\s\S]*?)<\/p>\n/, '$1\n');
            items.push('<li>' + inner + '</li>');
          } else break;
        }
        var tag = ordered ? 'ol' : 'ul';
        out.push('<' + tag + '>\n' + items.join('\n') + '\n</' + tag + '>');
        continue;
      }
      var para = [];
      while (i < lines.length && lines[i].trim() && !(para.length && BLOCK_START.test(lines[i])) && !(/^\s*\|/.test(lines[i]) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1]))) para.push(lines[i++]);
      if (!para.length) para.push(lines[i++]);
      out.push('<p>' + inline(para.join('\n'), link) + '</p>');
    }
    return out.join('\n');
  }

  function render(md, link) { return blocks(String(md).replace(/\r\n?/g, '\n').split('\n'), link); }

  // 拆出標題、署名行（ONHOLDLAB　日期）、本文。
  function parse(md) {
    var lines = String(md).replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '').split('\n');
    var title = '';
    var byline = '';
    var i = 0;
    // 標題前給 GitHub 讀者的官網連結行（官網版：https://onholdlab.com/lab-notes/...）在官網上不顯示。
    while (i < lines.length && (!lines[i].trim() || (/onholdlab\.com\/lab-notes\//.test(lines[i]) && !/^#/.test(lines[i])))) i++;
    var m = (lines[i] || '').match(/^#\s+(.*?)\s*#*\s*$/);
    if (m) { title = m[1]; i++; }
    while (i < lines.length && !lines[i].trim()) i++;
    if (/^ONHOLDLAB\b/.test(lines[i] || '')) {
      var by = [];
      while (i < lines.length && lines[i].trim()) by.push(lines[i++]);
      byline = by.join(' ');
    }
    var body = lines.slice(i).join('\n');
    var date = (byline.match(/\d{4}-\d{2}(?:-\d{2})?/) || [''])[0];
    var first = '';
    var paras = body.split(/\n\s*\n/);
    for (var k = 0; k < paras.length; k++) {
      var p = paras[k].trim();
      if (!p || BLOCK_START.test(p) || /^\s*\|/.test(p) || /^\[[^\]]+\]\([^)]*\)\s*([｜|]|$)/.test(p)) continue;
      first = plain(p);
      break;
    }
    return { title: title, byline: byline, date: date, body: body, summary: first };
  }

  // 署名行去掉語言連結（切換放在頁首），其他照常轉換。
  function bylineHtml(byline, link) {
    var b = byline.replace(/\[(English|中文|繁體中文|Chinese)\]\([^)]*\)/g, '').replace(/[　\s]*[｜|][　\s]*(?=[｜|]|$)/g, '').replace(/^[　\s｜|]+|[　\s｜|]+$/g, '');
    return inline(b, link);
  }

  function shorten(s, n) { s = plain(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  // 每篇的中英文來源（依序取第一個存在的）。有 README.zh-Hant.md：它是中文、README.md 是英文（GitHub 以英文為準）；沒有：舊版 README.md 中文、README.en.md 英文。
  function sources(slug, hasZhHant) {
    var p = function (f) { return slug + '/' + f; };
    return hasZhHant
      ? { zh: [p('article/article.zh.md'), p('README.zh-Hant.md')], en: [p('article/article.en.md'), p('README.en.md'), p('README.md')] }
      : { zh: [p('article/article.zh.md'), p('README.md')], en: [p('article/article.en.md'), p('README.en.md')] };
  }

  function summaryFromIndex(indexMd, slug) {
    var lines = String(indexMd || '').split('\n');
    for (var i = 0; i < lines.length; i++) {
      if (!/^\s*\|/.test(lines[i])) continue;
      var cells = splitRow(lines[i]);
      if (cells.length < 2) continue;
      var m = cells[0].match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      var name = m ? m[2].replace(/\/$/, '') : cells[0];
      if (name === slug || (m && m[1] === slug)) return plain(cells.slice(1).join(' ').replace(/\s*文章[:：].*$/, '').replace(/\s*\[Read the article\]\([^)]*\)/g, ''));
    }
    return '';
  }

  // 一篇的資料 → 列表的一列（新到舊排序靠 data-date）。語言切換只放在頁首，不在每一列另放連結；
  // 英文列表裡沒有英文版的那篇標 zhOnly（首頁對中文限定遊戲也用「Chinese only」）。
  function listItem(n) {
    return '<li data-slug="' + esc(n.slug) + '" data-date="' + esc(n.date || '') + '"><small>' +
      (n.date ? '<time datetime="' + esc(n.date) + '">' + esc(n.date) + '</time>' : '') + '</small>' +
      '<a href="' + esc(n.href) + '">' + esc(plain(n.title) || n.slug) + '</a>' +
      (n.summary ? '<span class="names">' + esc(shorten(n.summary, 140)) + '</span>' : '') +
      (n.zhOnly ? '<span class="names zh-only" lang="en">' + T.en.zhOnly + '</span>' : '') + '</li>';
  }

  var T = {
    zh: { home: '/lab-notes/', all: '← 所有實驗', data: '資料與程式（GitHub）', site: '互動頁', other: 'English', otherLang: 'en', note: '這一頁由 GitHub 上的 onholdlab/lab-notes 自動產生。資料、程式和完整紀錄都在', series: 'ONHOLDLAB LAB NOTES' },
    en: { home: '/lab-notes/en/', zhOnly: 'Chinese only', all: '← All experiments', data: 'Data and code (GitHub)', site: 'Interactive page', other: '中文', otherLang: 'zh-Hant', note: 'This page is generated from onholdlab/lab-notes on GitHub. Data, code and the full record are in', series: 'ONHOLDLAB LAB NOTES' },
  };

  // 文章頁的 <main> 內容。o: {lang, slug, parsed, date, link, otherHref, siteHref}
  function articleMain(o) {
    var t = T[o.lang];
    var folder = GITHUB + '/tree/' + BRANCH + '/' + o.slug;
    var meta = [];
    var byline = o.parsed.byline;
    // 署名行的日期比較粗（例如只有年月）時，換成較完整的日期。
    if (byline && o.date && o.parsed.date && o.date.length > o.parsed.date.length && o.date.indexOf(o.parsed.date) === 0) byline = byline.replace(o.parsed.date, o.date);
    if (byline) meta.push(bylineHtml(byline, o.link));
    if (o.date && (!byline || byline.indexOf(o.date) < 0)) meta.push('<time datetime="' + esc(o.date) + '">' + esc(o.date) + '</time>');
    meta.push('<a href="' + esc(folder) + '" rel="noopener">' + t.data + '</a>');
    if (o.siteHref) meta.push('<a href="' + esc(o.siteHref) + '">' + t.site + '</a>');
    return '<nav class="top"><a href="' + t.home + '">' + t.all + '</a>' +
      (o.otherHref ? '<span><a class="lang" href="' + esc(o.otherHref) + '" hreflang="' + t.otherLang + '" lang="' + t.otherLang + '">' + t.other + '</a></span>' : '<span></span>') + '</nav>\n' +
      '<header class="issue-heading"><p class="series">' + t.series + '</p>\n<h1>' + inline(o.parsed.title || o.slug, o.link) + '</h1>\n' +
      '<p class="meta">' + meta.join(' · ') + '</p></header>\n' +
      '<article class="article-prose note-body">\n' + render(o.parsed.body, o.link) + '\n</article>\n' +
      '<p class="note">' + t.note + ' <a href="' + esc(folder) + '" rel="noopener">github.com/' + REPO + '/' + esc(o.slug) + '</a>.</p>';
  }

  var api = {
    REPO: REPO, BRANCH: BRANCH, GITHUB: GITHUB, RAW: RAW, API: API,
    esc: esc, isSlug: isSlug, resolvePath: resolvePath, makeLinker: makeLinker, render: render, inline: inline,
    parse: parse, plain: plain, summaryFromIndex: summaryFromIndex, sources: sources, listItem: listItem, articleMain: articleMain, T: T,
  };

  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.LabNotes = api;

  // ---- 瀏覽器 ----
  function get(url, json) {
    return fetch(url, { headers: json ? { Accept: 'application/vnd.github+json' } : {} }).then(function (r) {
      if (!r.ok) throw new Error(r.status + ' ' + url);
      return json ? r.json() : r.text();
    });
  }
  function firstOk(urls) {
    var i = 0;
    function next() {
      if (i >= urls.length) return Promise.resolve(null);
      var u = urls[i++];
      return get(u).then(function (text) { return { url: u, text: text }; }, next);
    }
    return next();
  }
  function sortList(list) {
    var items = [].slice.call(list.children);
    items.sort(function (a, b) {
      var d = (b.getAttribute('data-date') || '').localeCompare(a.getAttribute('data-date') || '');
      return d || (a.getAttribute('data-slug') || '').localeCompare(b.getAttribute('data-slug') || '');
    });
    items.forEach(function (li) { list.appendChild(li); });
  }

  // 列表頁：部署版沒有的資料夾，從 GitHub 補上。
  function augmentList(list) {
    var en = list.getAttribute('data-lang') === 'en';
    get(API, true).then(function (entries) {
      if (!Array.isArray(entries)) return;
      var have = {};
      [].forEach.call(list.querySelectorAll('[data-slug]'), function (li) { have[li.getAttribute('data-slug')] = 1; });
      var todo = entries.filter(function (e) { return e && e.type === 'dir' && isSlug(e.name) && !have[e.name]; });
      return Promise.all(todo.map(function (e) {
        // 中文列表讀中文 README；英文列表讀英文（README.zh-Hant.md 存在時 README.md 是英文，否則 README.en.md），沒有英文就用中文並標 Chinese only。
        var zhHant = get(RAW + e.name + '/README.zh-Hant.md').then(function (t) { return t; }, function () { return null; });
        return zhHant.then(function (zhText) {
          var zh = zhText != null ? Promise.resolve(zhText) : get(RAW + e.name + '/README.md');
          if (!en) return zh.then(function (md) { return { md: md }; });
          var enMd = zhText != null ? get(RAW + e.name + '/README.md') : get(RAW + e.name + '/README.en.md');
          return enMd.then(function (md) { return { md: md, en: true }; }, function () { return zh.then(function (md) { return { md: md, zhOnly: true }; }); });
        }).then(function (r) {
          var p = parse(r.md);
          var href = '/lab-notes/read/?n=' + encodeURIComponent(e.name) + (r.en ? '&lang=en' : '');
          var tmp = document.createElement('ul');
          tmp.innerHTML = listItem({ slug: e.name, date: p.date || (e.name.match(/\d{4}-\d{2}$/) || [''])[0], title: p.title, summary: p.summary, href: href, zhOnly: !!r.zhOnly });
          list.appendChild(tmp.firstChild);
          var empty = document.querySelector('[data-lab-notes-empty]');
          if (empty) empty.hidden = true;
        }, function () {});
      })).then(function () { sortList(list); });
    }).catch(function () {});
  }

  // /lab-notes/read/?n=<資料夾>[&lang=en]：直接從 GitHub 讀 Markdown。
  function reader(main) {
    var q = new URLSearchParams(location.search);
    var slug = q.get('n');
    var lang = q.get('lang') === 'en' ? 'en' : 'zh';
    var notFound = function () {
      document.title = '找不到這篇實驗｜ONHOLDLAB LAB NOTES';
      main.innerHTML = '<nav class="top"><a href="/lab-notes/">← 所有實驗</a><span></span></nav><header class="issue-heading"><p class="series">ONHOLDLAB LAB NOTES</p><h1>找不到這篇實驗</h1><p class="lede">它可能改了名字，或 GitHub 暫時連不上。<a href="/lab-notes/">回到列表</a>。</p></header>';
    };
    if (!isSlug(slug)) return notFound();
    var here = '/lab-notes/read/?n=' + encodeURIComponent(slug);
    get(RAW + slug + '/README.zh-Hant.md').then(function (t) { return t; }, function () { return null; }).then(function (zhHant) {
      var src = sources(slug, zhHant != null);
      return Promise.all([firstOk(src.zh.map(function (p) { return RAW + p; })), firstOk(src.en.map(function (p) { return RAW + p; })), zhHant != null ? zhHant : get(RAW + slug + '/README.md').catch(function () { return ''; })]);
    }).then(function (r) {
      var zh = r[0], en = r[1];
      var cur = lang === 'en' && en ? en : zh;
      if (!cur) return notFound();
      if (lang === 'en' && !en) lang = 'zh';
      var curPath = cur.url.slice(RAW.length);
      var pages = {};
      pages[zh ? zh.url.slice(RAW.length) : slug + '/README.md'] = here;
      if (en) pages[en.url.slice(RAW.length)] = here + '&lang=en';
      pages[''] = '/lab-notes/';
      pages['README.md'] = '/lab-notes/';
      pages['README.zh-Hant.md'] = '/lab-notes/';
      var parsed = parse(cur.text);
      var dateFrom = parse(r[2] || '').date;
      var date = dateFrom.length > parsed.date.length ? dateFrom : parsed.date;
      document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';
      document.title = plain(parsed.title || slug) + '｜ONHOLDLAB LAB NOTES';
      main.innerHTML = articleMain({
        lang: lang, slug: slug, parsed: parsed, date: date,
        link: makeLinker({ from: curPath, slug: slug, pages: pages }),
        otherHref: lang === 'zh' ? (en ? here + '&lang=en' : '') : here,
      });
    }, notFound);
  }

  function boot() {
    var list = document.querySelector('[data-lab-notes-list]');
    if (list && typeof fetch === 'function') augmentList(list);
    var main = document.querySelector('[data-lab-notes-reader]');
    if (main) reader(main);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(this);
