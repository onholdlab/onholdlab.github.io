/* 語言鍵：所有網頁作品共用。正本 js/lang-key.js，頁面整段照抄（規格：tests/lang-key.*）。
   用法：const LK = OhlLang(['zh','en',…]); LK.lang 是現在的語言；LK.onchange = () => 把畫面上的字換掉；LK.open 清單是不是開著。
   短作品（一局大約一分鐘內）：開頭出現，沒點、去碰畫面就消失；一局結束、有分享的那個畫面再出現；重來而且沒點過，之後就不再出現。
     頁面要說兩件事：LK.end(true／false) 結束畫面出現／收起；LK.again() 重來，LK.again(true) 接著朋友的作品做（不算重來）。
   長作品（像視覺小說）：OhlLang([…], { stay: true })，一直在左下角，不會自己消失。
   頁面語言：網址 ?lang= → 親手選過的（ohl_lang；這頁沒有那個語言時看 ohl_lang_alt）→ 瀏覽器 → 英文。
   圖示：Google Material Symbols「translate」（Apache 2.0）。 */
function OhlLang(list, opt) {
  var NAME = { zh: '中文', en: 'English', ja: '日本語', ko: '한국어', es: 'Español', de: 'Deutsch', fr: 'Français', vi: 'Tiếng Việt' };
  function ok(v) { v = String(v || '').toLowerCase().slice(0, 2); return list.indexOf(v) < 0 ? '' : v; }
  function first(a) { for (var i = 0; i < a.length; i++) if (ok(a[i])) return ok(a[i]); return ''; }
  function read(k) { try { var v = localStorage.getItem(k); try { v = JSON.parse(v); } catch (e) {} v = String(v || '').toLowerCase().slice(0, 2); return NAME[v] ? v : ''; } catch (e) { return ''; } }
  function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var asked = ok(new URLSearchParams(location.search).get('lang')), saved = first(['ohl_lang', 'ohl_lang_alt', 'ohl_play_lang'].map(read));
  var api = { lang: asked || saved || first([].concat(navigator.languages || navigator.language || [])) || 'en', open: false, onchange: null, end: end, again: again };
  if (list.length < 2) return api;

  var css = document.createElement('style');
  css.textContent = '#lg{position:fixed;z-index:9;left:calc(4px + env(safe-area-inset-left));bottom:var(--safe-b,env(safe-area-inset-bottom,0px));font:600 20px/1 system-ui,"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;letter-spacing:0;transition:opacity .4s}'
    + '#lg.off{opacity:0;pointer-events:none}'
    + '#lg button{all:unset;box-sizing:border-box;width:44px;height:44px;display:flex;align-items:center;justify-content:center;color:var(--lang-ink,inherit);filter:var(--lang-lift,none);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;white-space:nowrap}'
    + '#lg svg{width:20px;height:20px;fill:currentColor;opacity:.62}#lg button:focus-visible{color:#ffb84d}'
    + '#lg .l{position:fixed;inset:0;display:flex;flex-direction:column;align-items:flex-start;box-sizing:border-box;padding:16px 16px calc(52px + var(--safe-b,env(safe-area-inset-bottom,0px))) calc(16px + env(safe-area-inset-left));overflow:auto;background:rgba(8,9,12,.8);touch-action:manipulation}'
    + '#lg .l button{flex:none;width:auto;height:48px;min-width:120px;justify-content:flex-start;color:#fff;filter:none}#lg .l button:first-child{margin-top:auto}#lg .l button[aria-current]{color:#ffb84d}#lg .l+.k{position:relative;color:#fff;filter:none}#lg .l+.k svg{opacity:1}'
    + '@media(max-height:430px){#lg .l button{height:44px;min-width:0}#lg .l{flex-wrap:wrap;align-content:flex-start;gap:0 28px}#lg .l button:first-child{margin-top:0}}@media(prefers-reduced-motion:reduce){#lg{transition:none}}';
  document.head.append(css);
  var box = document.createElement('div'); box.id = 'lg';
  var ICON = '<svg viewBox="0 -960 960 960" aria-hidden="true"><path d="m468.3-74.02 185.48-488.13h91.44L930.46-74.02h-74.09l-42.13-109.35H583.28L541.15-74.02H468.3ZM159.13-193.35l-47.98-47.98 200.05-199.8q-52.68-54.91-87.66-109.65-34.98-54.74-52.26-107.07h75.29q14.56 40.13 41.94 81.18 27.38 41.04 71.66 86.56 45.53-48 83.81-116.18 38.28-68.19 54.56-131.56H32.83v-68.37h290v-80h68.37v80h290v68.37H570.59q-17.24 77.05-62.1 158.43-44.86 81.38-100.82 139.05l93.4 95.15-27.11 72.33L358.7-392.15l-199.57 198.8Zm447.78-53.39h183.7l-91.85-243.22-91.85 243.22Z"/></svg>';
  function button(cls, l, click) { var b = document.createElement('button'); b.type = 'button'; b.className = cls; if (l) { b.textContent = NAME[l]; b.lang = l === 'zh' ? 'zh-Hant' : l; } b.onclick = click; return b; }
  function draw(focus) {
    box.textContent = '';
    var two = list.length === 2, next = list[list[0] === api.lang ? 1 : 0];
    var k = button('k', '', function () { if (two) set(next); else { tapped = true; api.open = !api.open; draw(true); } });
    k.innerHTML = ICON; k.setAttribute('aria-label', 'Language: ' + (two ? NAME[next] : NAME[api.lang]));
    if (!two) k.setAttribute('aria-expanded', String(api.open));
    if (api.open) {
      var l = document.createElement('div'); l.className = 'l';
      list.forEach(function (v) { var b = button('', v, function () { set(v); }); if (v === api.lang) b.setAttribute('aria-current', 'true'); l.append(b); });
      l.addEventListener('pointerup', function (e) { if (e.target === l) { api.open = false; draw(); } });
      box.append(l);
    }
    box.append(k);
    if (focus) k.focus({ preventScroll: true });
  }
  function html() { document.documentElement.lang = api.lang === 'zh' ? 'zh-Hant' : api.lang; }
  function set(v) {
    api.open = false; tapped = true; if (at !== 'end') at = 'start';
    var all = read('ohl_lang');
    if (all && !ok(all)) write('ohl_lang_alt', JSON.stringify(v)); // 他要的語言這頁沒有：另外記，不洗掉他在別頁的選擇
    else { write('ohl_lang', JSON.stringify(v)); write('ohl_play_lang', v); } // ohl_play_lang：還沒換成這一段的作品在讀
    var u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); try { history.replaceState(null, '', u); } catch (e) {} }
    var was = api.lang; api.lang = v; html(); if (v !== was && api.onchange) api.onchange(was); draw(); look();
  }
  // start 開頭 → 沒點、碰了畫面 → play 玩的時候 → 結束畫面 → end → 重來 → 點過就再輪一次，沒點過就 done
  var at = 'start', over = false, tapped = false;
  function look() { box.classList.toggle('off', !api.open && !(opt && opt.stay) && at !== 'start' && !(at === 'end' && over)); }
  function end(v) { over = v !== false; if (over && (at === 'start' || at === 'play')) { at = 'end'; tapped = false; } look(); }
  function again(on) { over = false; if (at === 'end') at = tapped || on ? 'play' : 'done'; look(); }
  addEventListener('pointerdown', function (e) { if (at === 'start' && !box.contains(e.target)) { at = 'play'; look(); } }, true);
  ['pointerdown', 'pointerup', 'click'].forEach(function (n) { box.addEventListener(n, function (e) { e.stopPropagation(); }); });
  box.addEventListener('keydown', function (e) { if (e.key === 'Tab') return; e.stopPropagation(); if (e.key === 'Escape' && api.open) { api.open = false; draw(true); } });
  html(); document.body.append(box); draw();
  return api;
}
