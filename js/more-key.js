/* 「看別的作品」：玩完之後的去處，所有網頁作品共用。正本 js/more-key.js，頁面整段照抄（規格：tests/covers.*）。
   用法：OhlMore(LK) 跟語言鍵同一個時機，LK.end() 出現、LK.again() 收起；沒有語言鍵的頁面用 const M = OhlMore(); M.show(true／false)。
   放右下角（語言鍵在左下角）；被嵌在別人網站裡時不出現，那些平台不准放外連。 */
function OhlMore(LK) {
  var WORD = { zh: '看別的作品', en: 'More like this', ja: 'ほかの作品', ko: '다른 작품', es: 'Más así', de: 'Mehr davon', fr: 'D’autres', vi: 'Tác phẩm khác' };
  var a = document.createElement('a'), css = document.createElement('style'), api = { show: show };
  if (window.top !== window) return api;
  css.textContent = '#more{position:fixed;z-index:9;right:calc(14px + env(safe-area-inset-right));bottom:var(--safe-b,env(safe-area-inset-bottom,0px));height:44px;display:flex;align-items:center;font:600 15px/1 system-ui,"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;letter-spacing:0;color:var(--lang-ink,inherit);filter:var(--lang-lift,none);opacity:.72;text-decoration:none;white-space:nowrap;transition:opacity .4s;-webkit-tap-highlight-color:transparent}'
    + '#more.off{opacity:0;pointer-events:none;visibility:hidden}#more:focus-visible{outline:none;color:#ffb84d;opacity:1}@media(prefers-reduced-motion:reduce){#more{transition:none}}';
  document.head.append(css);
  a.id = 'more'; a.className = 'off';
  function word() { var l = document.documentElement.lang.slice(0, 2); if (!WORD[l]) l = 'en'; a.textContent = WORD[l]; a.href = 'https://onholdlab.com/?lang=' + l + '#works'; }
  function show(v) { a.classList.toggle('off', v === false); }
  ['pointerdown', 'pointerup', 'click'].forEach(function (n) { a.addEventListener(n, function (e) { e.stopPropagation(); }); });
  new MutationObserver(word).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  word(); document.body.append(a);
  if (LK) { var end = LK.end, again = LK.again; LK.end = function (v) { end(v); show(v !== false); }; LK.again = function (on) { again(on); show(false); }; }
  return api;
}
