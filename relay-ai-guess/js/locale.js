/* Text catalogs only; existing language menus own their UI. */
(function () {
  'use strict';
  var base = new URL('../i18n/', document.currentScript.src);
  var catalogs = Object.create(null), language = 'en';
  var legacy = null;
  function normalize(code) { return code === 'zh' ? 'zh-Hant' : code; }
  function valid(code) { return typeof code === 'string' && /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(code); }
  function selected() {
    var saved;
    try { var asked = new URLSearchParams(location.search).get('lang'); if (valid(asked)) return normalize(asked); } catch (_) {}
    try { saved = localStorage.getItem('lang') || String(localStorage.getItem('ohl_lang') || '').replace(/"/g, ''); } catch (_) {}
    if (valid(saved)) return normalize(saved);
    var browser = String(navigator.language || '').toLowerCase();
    if (/^zh/.test(browser)) return 'zh-Hant';
    // js/i18n.js 有翻譯的語言（日韓西德法）照瀏覽器語言開。
    var short = browser.split('-')[0];
    return window.I18N && Object.prototype.hasOwnProperty.call(window.I18N, short) ? short : 'en';
  }
  function load(code) {
    if (!valid(code)) return Promise.resolve();
    var controller = new AbortController(), timer;
    var timeout = new Promise(function (_, reject) {
      timer = setTimeout(function () {
        controller.abort();
        reject(new Error('catalog timeout'));
      }, 8000);
    });
    var request = fetch(new URL(code + '.json', base), { signal: controller.signal }).then(function (r) {
      if (!r.ok) throw new Error('catalog');
      return r.json();
    });
    // Bound the response body as well as the initial request so ready always settles.
    return Promise.race([request, timeout]).then(function (data) {
      catalogs[code] = data;
    }).catch(function () {}).finally(function () { clearTimeout(timer); });
  }
  function t(key, params, locale) {
    var code = normalize(locale || language), data = catalogs[code] || {};
    var value = Object.prototype.hasOwnProperty.call(data, key) ? data[key] : undefined;
    if (value == null && legacy) value = legacy(key, code, params);
    if (value == null) value = Object.prototype.hasOwnProperty.call(catalogs.en || {}, key) ? catalogs.en[key] : key;
    if (typeof value !== 'string') return value;
    return value.replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g, function (match, name) {
      return params && Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match;
    });
  }
  function setLanguage(code, persist) {
    language = normalize(code);
    if (persist === false) return;
    try { localStorage.setItem('lang', code); } catch (_) {}
  }
  language = selected();
  window.OHLi18n = { t: t, setLanguage: setLanguage, get language() { return language; },
    legacy: function (lookup) { legacy = lookup; },
    load: load, ready: Promise.all(['en', 'zh-Hant'].concat(language === 'en' || language === 'zh-Hant' ? [] : [language]).map(load)) };
})();
