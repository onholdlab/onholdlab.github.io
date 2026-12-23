/* 語言鍵：所有網頁作品共用。正本 js/lang-key.js，頁面整段照抄（規格：tests/lang-key.*）。
   用法：const LK = OhlLang(['zh','en',…]); LK.lang 是現在的語言；LK.onchange = () => 把畫面上的字換掉；LK.quiet = () => 作品是不是正在自己演、不想被打擾；LK.open 清單是不是開著。
   頁面語言：網址 ?lang= → 親手選過的（ohl_lang；這頁沒有那個語言時看 ohl_lang_alt）→ 瀏覽器 → 英文。時區只拿來決定鍵旁邊寫什麼，不拿來決定頁面語言。
   圖示：Google Material Symbols「translate」（Apache 2.0）。 */
function OhlLang(list) {
  var NAME = { zh: '中文', en: 'English', ja: '日本語', ko: '한국어', es: 'Español', de: 'Deutsch', fr: 'Français' };
  var ZONE = [['zh', /^Asia\/(Taipei|Hong_Kong|Macau|Shanghai|Urumqi)$/], ['ja', /^Asia\/Tokyo$/], ['ko', /^Asia\/Seoul$/],
    ['de', /^Europe\/(Berlin|Vienna|Busingen)$/], ['fr', /^Europe\/(Paris|Monaco)$/],
    ['es', /^(Europe\/Madrid|Atlantic\/Canary|America\/(Mexico_City|Monterrey|Tijuana|Cancun|Bogota|Lima|Santiago|Caracas|Guayaquil|La_Paz|Montevideo|Asuncion|Panama|Costa_Rica|Guatemala|El_Salvador|Tegucigalpa|Managua|Havana|Santo_Domingo|Buenos_Aires|Argentina\/.+))$/]];
  var TAP = 700, DRAG = 1500; // 手離開多久，鍵才回來：點一下很快，畫線、拖曳慢一點，免得一筆一筆之間閃
  function ok(v) { v = String(v || '').toLowerCase().slice(0, 2); return list.indexOf(v) < 0 ? '' : v; }
  function first(a) { for (var i = 0; i < a.length; i++) if (ok(a[i])) return ok(a[i]); return ''; }
  function read(k) { try { var v = localStorage.getItem(k); try { v = JSON.parse(v); } catch (e) {} v = String(v || '').toLowerCase().slice(0, 2); return NAME[v] ? v : ''; } catch (e) { return ''; } }
  function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var asked = ok(new URLSearchParams(location.search).get('lang')), saved = first(['ohl_lang', 'ohl_lang_alt', 'ohl_play_lang'].map(read));
  var speaks = [].concat(navigator.languages || navigator.language || []), browser = first(speaks), local = first(ZONE.map(function (z) { return z[1].test(zone) ? z[0] : ''; }));
  var api = { lang: asked || saved || browser || 'en', open: false, onchange: null, quiet: function () { return false; } };
  // 線索對不起來才把另一個語言寫出來；親手選過就不用再猜。順序是瀏覽器的第一語言、其他語言（英文不算，幾乎每台都有）、時區。時區只在頁面是英文時看：很多手機和瀏覽器出廠就是英文，不代表那個人讀英文
  var other = saved ? (saved === api.lang ? '' : saved) : first([browser].concat(speaks.filter(function (v) { return ok(v) !== 'en'; }), api.lang === 'en' ? local : '').filter(function (v) { return ok(v) && ok(v) !== api.lang; }));
  if (list.length < 2) return api;

  var css = document.createElement('style');
  css.textContent = '#lg{position:fixed;z-index:9;top:calc(4px + env(safe-area-inset-top));right:calc(6px + env(safe-area-inset-right));display:flex;flex-direction:row-reverse;align-items:center;font:600 15px/1 system-ui,"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;letter-spacing:0;transition:opacity .35s}'
    + '#lg.off{opacity:0;pointer-events:none}#lg.off:has(:focus-visible){opacity:1;pointer-events:auto}'
    + '#lg button{all:unset;box-sizing:border-box;min-width:48px;height:48px;display:flex;align-items:center;justify-content:center;color:var(--lang-ink,inherit);filter:var(--lang-lift,none);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;white-space:nowrap}'
    + '#lg button:focus-visible{color:#ffb84d}#lg svg{width:24px;height:24px;fill:currentColor;opacity:.85}#lg .o{padding-left:14px;margin-right:-6px}'
    + '#lg .l{position:fixed;inset:0;display:flex;flex-direction:column;align-items:flex-end;box-sizing:border-box;padding:calc(56px + env(safe-area-inset-top)) calc(20px + env(safe-area-inset-right)) 20px;overflow:auto;background:rgba(8,9,12,.8);touch-action:manipulation}'
    + '#lg .l button{flex:none;font-size:20px;min-width:120px;justify-content:flex-end;color:#fff;filter:none}#lg .l button[aria-current]{color:#ffb84d}#lg .l+.k{color:#fff;filter:none;z-index:1}'
    + '@media(max-height:430px){#lg .l{flex-direction:row;flex-wrap:wrap;justify-content:flex-end;align-content:flex-start}}@media(prefers-reduced-motion:reduce){#lg{transition:none}}';
  document.head.append(css);
  var box = document.createElement('div'); box.id = 'lg';
  var ICON = '<svg viewBox="0 -960 960 960" aria-hidden="true"><path d="m468.3-74.02 185.48-488.13h91.44L930.46-74.02h-74.09l-42.13-109.35H583.28L541.15-74.02H468.3ZM159.13-193.35l-47.98-47.98 200.05-199.8q-52.68-54.91-87.66-109.65-34.98-54.74-52.26-107.07h75.29q14.56 40.13 41.94 81.18 27.38 41.04 71.66 86.56 45.53-48 83.81-116.18 38.28-68.19 54.56-131.56H32.83v-68.37h290v-80h68.37v80h290v68.37H570.59q-17.24 77.05-62.1 158.43-44.86 81.38-100.82 139.05l93.4 95.15-27.11 72.33L358.7-392.15l-199.57 198.8Zm447.78-53.39h183.7l-91.85-243.22-91.85 243.22Z"/></svg>';
  function button(cls, l, click) { var b = document.createElement('button'); b.type = 'button'; b.className = cls; if (l) { b.textContent = NAME[l]; b.lang = l === 'zh' ? 'zh-Hant' : l; } b.onclick = click; return b; }
  function draw(focus) {
    box.textContent = '';
    var two = list.length === 2, next = list[list[0] === api.lang ? 1 : 0];
    var k = button('k', '', function () { if (two) set(next); else { api.open = !api.open; draw(true); } });
    k.innerHTML = ICON; k.setAttribute('aria-label', 'Language: ' + (two ? NAME[next] : NAME[api.lang]));
    if (!two) k.setAttribute('aria-expanded', String(api.open));
    if (api.open) {
      var l = document.createElement('div'); l.className = 'l';
      list.forEach(function (v) { var b = button('', v, function () { set(v); }); if (v === api.lang) b.setAttribute('aria-current', 'true'); l.append(b); });
      l.addEventListener('pointerup', function (e) { if (e.target === l) { api.open = false; draw(); } });
      box.append(l);
    }
    box.append(k);
    if (!api.open && other) box.append(button('o', other, function () { set(other); }));
    document.documentElement.style.setProperty('--lang-w', box.offsetWidth + 'px');
    if (focus) k.focus({ preventScroll: true });
  }
  function html() { document.documentElement.lang = api.lang === 'zh' ? 'zh-Hant' : api.lang; }
  function set(v) {
    api.open = false; other = ''; until = 0;
    var all = read('ohl_lang');
    if (all && !ok(all)) write('ohl_lang_alt', JSON.stringify(v)); // 他要的語言這頁沒有：另外記，不洗掉他在別頁的選擇
    else { write('ohl_lang', JSON.stringify(v)); write('ohl_play_lang', v); } // ohl_play_lang：還沒換成這一段的作品在讀
    var u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); try { history.replaceState(null, '', u); } catch (e) {} }
    var was = api.lang; api.lang = v; html(); if (v !== was && api.onchange) api.onchange(was); draw();
  }
  // 手碰到畫面就讓開；手一停就回來。只有作品自己在演的時候才一直讓著
  var down = new Map(), until = 0;
  function look() { box.classList.toggle('off', !api.open && (down.size > 0 || Date.now() < until || api.quiet())); }
  addEventListener('pointerdown', function (e) { if (box.contains(e.target)) return; down.set(e.pointerId, [e.clientX, e.clientY, Date.now()]); look(); }, true);
  ['pointerup', 'pointercancel'].forEach(function (n) { addEventListener(n, function (e) {
    var d = down.get(e.pointerId); if (!d) return; down.delete(e.pointerId);
    until = Date.now() + (Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 10 && Date.now() - d[2] < 400 ? TAP : DRAG);
  }, true); });
  addEventListener('blur', function () { down.clear(); });
  ['pointerdown', 'pointerup', 'click'].forEach(function (n) { box.addEventListener(n, function (e) { e.stopPropagation(); }); });
  box.addEventListener('keydown', function (e) { if (e.key === 'Tab') return; e.stopPropagation(); if (e.key === 'Escape' && api.open) { api.open = false; draw(true); } });
  html(); document.body.append(box); draw(); setInterval(look, 150);
  return api;
}
